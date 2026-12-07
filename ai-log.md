# AI 辅助开发记录表

> **项目名称**：大明纪年 · 金墨山河与兴趣典藏志（任务书 1 基础实现 + 任务书 2 组件化与生命周期升级）  
> **记录成员**：马炜翔（整理与文档核验）、陈子龙（组长 / 组件架构与生命周期复核）、赵政（界面拆分、模块化 CSS 与动效复核）  
> **说明**：本记录表完整留痕从第一次单页版到第二次模块化组件拆分与本地生命周期日志升级的 AI 协作过程及团队人工改造细节。

---

## 记录 1：离线环境下零打包拆解 Vue 3 组件方案设计（任务书 2）

- **使用工具**：Antigravity / Gemini 辅助编程助手
- **我的提问 (Prompt)**：我们要在任务书 1 的单文件代码基础上做任务书 2 的组件化拆分，要求不能继续把所有模板、样式和方法堆在 `index.html` 和 `main.js` 里，但又希望能保持不装 Node 打包工具、直接在 VS Code Live Server 离线运行。请问应该怎样组织组件目录和 `main.js`？
- **AI 输出摘要**：AI 建议使用浏览器原生 ES Modules（`<script type="module" src="./main.js"></script>`），把每个组件写成独立的 `.js` 模块（`export default { name, props, emits, template }`），将公共史料抽离至 `data/`，让 `main.js` 仅保留 `createApp(App)` 与 `mount('#app')`。
- **人工修改与验证**：
  1. **组件粒度结合本项目实际重新划分（陈子龙、赵政）**：AI 示例给的是通用轮播和照片墙，我们结合《大明纪年》实际页面拆解为 `App`、`NavBar`、`OpeningView`、`EmperorStage`、`DynastyTimeline`、`AddItemForm`、`FilterBar`、`CollectionList`、`CollectionCard`、`BentoDetailModal`、`LogPanel` 共 11 个组件，把 `main.js` 从 1509 行精简至 25 行。
  2. **样式按组件彻底拆分（赵政）**：把原先 2311 行的 `css/style.css` 手工拆成 `css/base.css`（公共变量与按钮）和 6 个组件专用 CSS 文件，同时顺手修复了窄屏手机端舞台按钮与底栏重叠的问题。
  3. **验证结果**：在 VS Code Live Server 中测试原生 `import / export` 模块加载顺畅，零 CORS 报错、零外部依赖。

---

## 记录 2：父子组件 `props` 与 `$emit` 单向数据流改造（任务书 2）

- **使用工具**：Antigravity / Gemini 辅助编程助手
- **我的提问 (Prompt)**：把原来的新增表单、分类筛选栏和藏卷卡片拆成子组件 `AddItemForm`、`FilterBar`、`CollectionCard` 后，子组件不能直接改父组件的 `items` 和 `selectedCategory`，应该怎么规范编写 `props` 和 `$emit`？
- **AI 输出摘要**：AI 给出了在子组件声明 `props` 和 `emits` 选项，表单内部用局部 `draft` 对象承接 `v-model`，提交时 `this.$emit('add-item', payload)`；筛选控件使用 `:checked` + `@change="$emit('update:...', val)"` 回传根组件的代码示例。
- **人工修改与验证**：
  1. **修复多选复选框冒泡与数组同步（陈子龙）**：在 `CollectionCard.js` 中，我们把原先直接 `v-model="selectedIds"` 改造成 `:checked="isChecked"` + `@change="$emit('toggle-check', { id: item.id, checked })"`，并保留 `<label class="card-checkbox" @click.stop>`，严格遵守 Vue 单向数据流规范。
  2. **新增弹窗内连续切帝通信（赵政、陈子龙）**：在 `BentoDetailModal.js` 顶部增加了「← 上一帝 / 下一帝 →」按钮，通过 `$emit('step-modal-emperor', delta)` 通知 `App.js` 同步切换弹窗条目与底层长卷帝王。
  3. **验证结果**：由马炜翔在 Live Server 回归测试新增、单选、复选、全选批量操作与跨视图收藏同步，全部通过且无任何 Vue 单向数据流警告。

---

## 记录 3：全生命周期日志持久化与防止 `updated` 递归死循环（任务书 2）

- **使用工具**：Antigravity / Gemini 辅助编程助手
- **我的提问 (Prompt)**：任务书 2 要求监听组件的 `created`、`mounted`、`updated`、`beforeUnmount` 并写入 `localStorage` 和页面 `LogPanel` 日志面板，同时能导出 `lifecycle-log.md`。如果我在组件的 `updated()` 里写日志更新数组，会不会引发无限重渲染死循环？该怎么设计？
- **AI 输出摘要**：AI 提醒如果把日志数组放在根组件 `App.data` 里并传给各处，子组件 `updated()` 写日志确实可能触发父组件重渲染进而引发递归更新；建议把日志引擎独立到 `utils/logger.js`，仅让 `LogPanel` 订阅日志变化，业务组件只调用全局 `$writeLog`。
- **人工修改与验证**：
  1. **增加业务语义快照比对防刷屏（陈子龙）**：直接写 `updated()` 会在年份数字 `requestAnimationFrame` 滚动期间一秒刷出几十条日志。我们在 `CollectionCard`、`CollectionList`、`FilterBar`、`EmperorStage`、`BentoDetailModal` 中分别增加了 `_lastCollected`、`_lastLen`、`_lastEmperorId` 快照对比，只在状态真正发生业务变化时才写入语义清晰的 `updated` 日志，且不在 `LogPanel` 自身的 `updated` 中写日志。
  2. **对齐附录导出格式（马炜翔）**：编写 `exportLogsMarkdown()` 按时间正序输出 `## 记录 1`、`时间戳`、`事件类型`、`触发组件`、`事件说明`，完全匹配任务书 2 附录（一）模板，并在 `LogPanel` 中提供一键下载 `.md` 文件按钮。
  3. **验证结果**：连续点击收藏、切章、筛选与开关弹窗，`localStorage` 持久化正常，日志语义清晰，F12 控制台 0 递归警告。

---

## 记录 4：`beforeUnmount` 卸载钩子清理 `setInterval` 定时器实践（任务书 2）

- **使用工具**：Antigravity / Gemini 辅助编程助手
- **我的提问 (Prompt)**：我们想在「序章」加一个明史箴言自动轮播，在「金墨长卷」加一个「自动巡礼」定时轮播皇帝功能，并在切换视图组件卸载时规范清理 `setInterval` 定时器、记录 `beforeUnmount` 日志，代码该怎么写最稳妥？
- **AI 输出摘要**：AI 给出了在 `mounted` 或点击开启时把 `window.setInterval` 返回的句柄存入 `this.autoPlayTimer`，在 `beforeUnmount()` 中判断非空后调用 `clearInterval` 置空并调用 `this.$writeLog('beforeUnmount', ...)` 的写法。
- **人工修改与验证**：
  1. **多重资源联合清理（赵政、陈子龙）**：我们在 `EmperorStage.js` 的 `beforeUnmount()` 中不仅清理了 `autoPlayTimer`（`setInterval`），还一并清理了年份滚动的 `cancelAnimationFrame(this.yearRafId)` 和 `window.removeEventListener('wheel', ...)`；在 `BentoDetailModal.js` 的 `beforeUnmount()` 中补充了 `document.body.style.overflow = ''` 恢复滚动锁。
  2. **验证结果**：开启「▶ 自动巡礼」后切往「典藏志」，日志面板立即记录 `[beforeUnmount] EmperorStage —— 离开金墨长卷，组件即将卸载，已清除自动巡礼 setInterval 定时器与滚轮监听`，后台无任何残留计时器触发。

---

## 记录 5：前期核心基础与视觉引擎留痕（沿承任务书 1）

- **使用工具**：Antigravity / Gemini 辅助编程助手 + Chrome DevTools（F12）
- **我的提问 (Prompt)**：构建十六帝「一帝一气象」双画布粒子引擎、4 种防重复明史转场、建文/崇祯缺像专属纯 SVG 剪影以及全部 16 帝 Bento Grid 史料结构，并排查 F12 控制台零报错。
- **AI 输出摘要**：AI 提供了 `EMPEROR_FX_PROFILES` 预设、7 组离屏 Canvas 精灵缓存、`softBoxFactor` 阅读区软避让与崇祯倾冠煤山 SVG 路径草稿。
- **人工修改与验证**：
  1. **史料与视觉精调（马炜翔、赵政）**：人工核校全部 16 帝起止年份（明英宗双任期、朱载坖字形、泰昌 29 天国祚占比 `0.03%`）、名臣与世界同期历史坐标；拆解底层氛围画布（`z-index: 3`）与顶层转场画布（`z-index: 42`）彻底消除粒子遮字；补充 `<link rel="icon" href="./assets/seal.svg" />` 消除 `/favicon.ico` 404。
  2. **验证结果**：桌面端与移动端多视口实测无溢出、无遮挡，F12 控制台保持 **0 Errors、0 Warnings**，满帧流畅运行。
