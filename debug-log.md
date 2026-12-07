# 项目故障排查与调试复盘日志（debug-log.md）

> **维护人**：陈子龙（组长）  
> **协作排查**：赵政、马炜翔  
> **目的**：优先复盘《任务书 2：Vue 组件化拆分与生命周期日志实践》重构过程中遇到的典型组件通信、生命周期死循环与定时器清理难题，并保留前期经典 F12 排错记录。

---

## 故障记录 1（任务书 2 核心排查）：在 `updated` 生命周期钩子中写日志引发无限重渲染与刷屏风险

- **问题现象**：  
  刚接入生命周期日志时，最初把 `lifecycleLogs` 数组直接放在根组件 `App` 的响应式 `data()` 里并通过 `props` 传给子组件；结果一旦在子组件 `updated()` 钩子里调用写日志方法修改根组件数组，立刻触发父子组件再次重渲染并再次进入 `updated()`，且在「金墨长卷」切换皇帝年份数字滚动（`requestAnimationFrame` 每帧更新 `displayStartYear`）时，1 秒内刷出了三十多条重复的 `updated` 日志。
- **排查与定位过程**：
  1. 打开浏览器 F12 Console 观察日志打印频率，定位到两处根因：一是日志状态与业务视图耦合在同一棵响应式依赖树上；二是 `EmperorStage` 数值过渡动画的每一帧都会触发 Vue 的 DOM 更新钩子 `updated()`。
- **最终解决方案**：
  1. **解耦日志存储（`utils/logger.js`）**：将日志队列与 `localStorage` 持久化抽离到独立模块，仅让 `LogPanel` 组件通过 `subscribeLogs()` 订阅日志更新，且 `LogPanel` 自身绝不在 `updated()` 中写日志，从架构上根绝递归更新死循环。
  2. **增加语义快照守卫（Diff Guard）**：在 `CollectionCard`（比对 `_lastCollected`）、`CollectionList`（比对 `_lastLen`）、`FilterBar`（比对 `_lastCategory`）、`EmperorStage`（比对 `_lastEmperorId`）中仅当业务状态真正改变时才记录 `updated` 日志。
- **验证结果**：  
  F12 Console 零递归警告，每条 `updated` 日志都精准对应一次真实的用户状态变更（如某张卡片由"未典藏"变为"已典藏"）。

---

## 故障记录 2（任务书 2 核心排查）：切换视图后旧组件的 `setInterval` 定时器仍在后台运行叠加

- **问题现象**：  
  在 `EmperorStage` 组件中开发完「▶ 自动巡礼」（每 4.5s 自动切下一位皇帝）并在 `OpeningView` 加入箴言定时轮播后，测试发现：开启自动巡礼后点击导航切换到「典藏志」，几秒后页面居然在后台自动跳回了「金墨长卷」！反复进出几次后切章速度越来越快。
- **排查与定位过程**：
  1. 在 F12 Console 追踪事件来源，发现 `App.js` 用 `v-if / v-else-if` 切换视图销毁 `EmperorStage` 组件实例时，原先创建的 `window.setInterval` 并不会随组件销毁而自动停止，仍在后台不断 `$emit('select-emperor')`；再次进入长卷又新建了一个定时器，造成多个定时器叠加。
- **最终解决方案**：  
  严格落实任务书 2 生命周期清理规范：在 `OpeningView.js` 和 `EmperorStage.js` 中补齐 `beforeUnmount()` 钩子，组件卸载前显式调用 `clearInterval(this.autoPlayTimer)` / `clearInterval(this.quoteTimer)`、`cancelAnimationFrame(this.yearRafId)` 及移除 `wheel` 事件监听，同时调用 `this.$writeLog('beforeUnmount', ...)` 将清理动作记入本地日志。
- **验证结果**：  
  开启自动巡礼后切至「典藏志」，`LogPanel` 立即出现 `[beforeUnmount] EmperorStage —— 离开金墨长卷，组件即将卸载，已清除自动巡礼 setInterval 定时器与滚轮监听`，后台不再发生任何异常跳转或计时器叠加。

---

## 故障记录 3（任务书 2 核心排查）：拆分 `CollectionCard` 与 `FilterBar` 后子组件直接绑 `v-model` 修改 `props` 告警

- **问题现象**：  
  将单文件拆分为 `FilterBar.js` 与 `CollectionCard.js` 时，最初习惯性地保留了 `<input type="radio" v-model="selectedCategory">` 和 `<input type="checkbox" v-model="selectedIds">`，由于这两个变量已变成父组件传入的 `props`，点击筛选框时 F12 控制台立即报出只读属性修改异常。
- **排查与定位过程**：
  1. 查看 F12 Console 堆栈定位到 `FilterBar.js` 模板绑定，确认 Vue 3 严格遵循单向数据流（`props` 向下只读，子组件不得直接改写父级 `props`）。
- **最终解决方案**：  
  全面改为标准 `props + $emit` 通信模式：子组件输入框改用 `:checked="selectedCategory === cat"` 配合 `@change="$emit('update:selected-category', cat)"`，多选框改为 `@change="$emit('toggle-check', { id: item.id, checked: $event.target.checked })"` 并保留 `@click.stop` 防冒泡，统一由根组件 `App.js` 更新状态。
- **验证结果**：  
  全部分类单选、仅看已典藏、全选与批量删除回归测试 100% 正常，F12 控制台零警告。

---

## 故障记录 4（多视口与 DOM 规范排查）：手机端底栏遮挡舞台按钮 & `<figcaption>` 语义警告 & `favicon.ico` 404

- **问题现象**：  
  1. 在 F12 切换手机模拟器（`390×844`）时，金墨长卷下方的「收入典藏志 / Bento 考据详览」按钮被底部固定 `.stage-rail` 压住约 97px，且粒子开关被 `display: none` 隐藏导致移动端无法关闭粒子；
  2. 早期分离 3D 视差层时将 `<figcaption>` 误套在 `<div>` 内引发 `[Vue warn]`，且真实桌面 Chrome 默认请求 `/favicon.ico` 报 404。
- **最终解决方案**：  
  1. 在拆分后的 `css/stage.css` 与 `css/navbar.css` 移动端媒体查询中收紧画像高度、增加舞台底部安全内边距 `116px`，并将顶部工具按钮改为紧凑图标胶囊保留显示；
  2. 外层视差容器用 `<div>`、内层用 `<figure>` 包裹 `<figcaption>`；在 `index.html` 声明 `<link rel="icon" type="image/svg+xml" href="./assets/seal.svg" />`。
- **验证结果**：  
  实测 `1440×900`、`1280×720`、`390×844` 三种视口均无横向溢出与按钮遮挡，真实 Chrome 打开 F12 Console 达到 **0 Errors、0 Warnings**。
