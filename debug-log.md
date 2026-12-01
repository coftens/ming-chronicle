# 项目故障排查与调试复盘日志（debug-log.md）

> **维护人**：陈子龙（组长）  
> **协作排查**：赵政、马炜翔  
> **目的**：记录开发「大明纪年 · Vue 兴趣展示页」过程中真实遇到的典型报错与交互 Bug，完整复盘「现象 → F12 控制台/元素面板定位 → 根因分析 → 解决方案 → 回归验证」全流程。

---

## 故障记录 1：Vue 3 控制台出现 `<figcaption>` 语义嵌套警告

- **问题现象**：  
  在为「金墨长卷」舞台加入 3D 鼠标视差与帝王入场淡入动画分离结构后，页面视觉看似正常，但打开浏览器 F12 控制台（Console）发现出现 1 条黄色 Vue 运行时警告：
  ```text
  [Vue warn]: <figcaption> cannot be child of <div>, according to HTML specifications.
  This can cause hydration errors or potentially disrupt future functionality.
  ```
- **排查与定位过程**：
  1. 点击 F12 控制台警告展开模板定位片段，直接指向 `index.html` 中帝王御容右侧的 `<figcaption class="stage-signature">`。
  2. 对比 HTML5 DOM 规范发现：我们为了防止外层视差 `transform` 和内层入场动画 `@keyframes` 冲突，在 `<figure class="stage-portrait-box">` 里面包了一层 `<div class="stage-portrait-inner">`，无意间让 `<figcaption>` 变成了 `<div>` 的直接子元素。
- **最终解决方案**：  
  将内外两层标签语义互换——外层视差盒子改为 `<div class="stage-portrait-box">`，内层带 `:key="currentEmperor.id"` 的入场容器改为 `<figure class="stage-portrait-inner">`。
- **验证结果**：  
  刷新页面并切换全部 16 位皇帝，F12 控制台警告彻底清零（0 Errors / 0 Warnings），3D 视差与切换入场动画均保持零抖动。

---

## 故障记录 2：金色粒子遮挡帝王正文阅读区，且拆分画布前转场被底栏压住

- **问题现象**：  
  初版粒子系统只用了一张全屏 `<canvas>`：若将其 `z-index` 调高，常温粒子会直接压盖左侧帝王姓名、简介文字与操作按钮（尤其是万历朝片状金箔较密时影响清晰度）；若将其 `z-index` 调低，切章时的金墨扫屏转场又会被底栏和人物御容遮挡，失去全屏转场的仪式感。
- **排查与定位过程**：
  1. 在 F12 的 Elements → Computed 面板中检查各图层 `z-index` 堆叠关系，确认单个 Canvas 无法同时处于「低于文字层」和「高于全屏所有舞台元素」两个层级。
  2. 尝试仅靠转场瞬间动态改 `z-index` 时，发现转场中点切换视图的瞬间容易出现单帧闪烁。
- **最终解决方案**：
  1. 在 `index.html` 与 `js/gold-fx.js` 中采用**双画布严格分层**：底层常态粒子画布 `#gold-fx-canvas` 固定 `z-index: 3`（低于 `.stage-copy` 的 `10` 与 `.stage-rail` 的 `18`），顶层转场专用画布 `#gold-fx-transition` 固定 `z-index: 42`（常态清空全透明，仅切章时置顶绘制 4 种转场）。
  2. 在 `gold-fx.js` 中新增 `softBoxFactor()` 光学软避让函数，动态读取 `.stage-copy` 和人物面部核心区边界，让飘经阅读区与面部的粒子平滑衰减 84%–92%，并把万历金箔尺寸与高光下调 18%。
- **验证结果**：  
  通过 F12 与自动化脚本检测层级顺序满足 `3 < 10 < 18 < 42`，左侧文案 100% 通透清晰，4 种切章转场全程置顶流畅。

---

## 故障记录 3：快速连按方向键 `← / →` 切章丢失步骤与旧缓存缺字段

- **问题现象**：  
  1. 在「金墨长卷」连续快速按 3 次右方向键时，只能切到下一位皇帝而非向后跳 3 位，偶尔出现两个转场叠加发白。
  2. 后期为 16 位皇帝补齐 Bento Grid 史料字段（`reignKpi`、`achievements`、`figures`、`worldEvents`、`metrics`）后，此前已访问过页面的浏览器在点击「Bento 考据详览」时未展示 5 模块 Bento 布局。
- **排查与定位过程**：
  1. 在 F12 Console 中打印 `activeEmperorIndex`，发现转场中点（约 `350ms` 后）才更新 `activeEmperorIndex`，因此前 `350ms` 内的连按都是基于旧下标 `+1`，导致重复覆盖目标。
  2. 在 F12 → Application → Local Storage 中查看 `ming-vue-gold-chronicle-v2` 键，发现浏览器读取的是升级前存入的旧 JSON 数组，缺少新增的 Bento 字段。
- **最终解决方案**：
  1. 在 `main.js` 中新增独立的目标指针 `pendingEmperorIndex`，`stepEmperor(delta)` 始终基于 `pendingEmperorIndex` 累加；同时在 `gold-fx.js` 的 `triggerTransition()` 中实行单实例无缝接管中点回调，彻底消灭鬼影叠加。
  2. 在 `loadInitialItems()` 中编写**按 `id` 字段无损合并迁移逻辑**：读取旧缓存时保留用户的 `isCollected` 收藏状态及自定义新增条目，同时自动把新版本 `DEFAULT_ITEMS` 中的 Bento 结构化字段合并补全。
- **验证结果**：  
  120ms 内连发多次切章可准确落定目标帝王（如从泰昌连按 2 次直达崇祯）；清理或保留旧版 `localStorage` 均可完整打开 16 帝 Bento Grid 考据面板。

---

## 故障记录 4：筛选状态下删除条目误删 & 勾选复选框误触卡片收藏

- **问题现象**：  
  开发「典藏志」初期测试时遇到两个交互 Bug：
  1. 在 `radio` 切换到「传世典藏」分类后点击某张卡片的「移除」按钮，结果删掉了总列表里的洪武帝而非当前卡片；
  2. 点击卡片左上角的批量选择复选框 `checkbox` 时，整张卡片跟着切换成了「已典藏」。
- **排查与定位过程**：
  1. 在 `removeItem` 内通过 F12 Sources 面板打断点观察参数，发现初版传入的是 `filteredList` 的循环序号 `index`，直接对原始 `this.items.splice(index, 1)` 必然错位。
  2. 检查卡片外层 `<article @click="toggleCollect(item.id)">` 的事件流，确认点击内部 `<input type="checkbox">` 后点击事件向上冒泡触发了父级 `@click`。
- **最终解决方案**：
  1. 将 `removeItem(id)` 改为接收条目唯一 `id`，使用 `this.items = this.items.filter(item => item.id !== id)` 精准移除，并同步清理 `selectedIds` 与弹窗状态。
  2. 在 `<label class="card-checkbox" @click.stop>` 及卡片底部操作按钮上添加 Vue 事件修饰符 `.stop`，精准阻断事件冒泡。
- **验证结果**：  
  在任意分类单选、仅看已典藏、搜索关键词组合筛选下，勾选批量框与单条删除均 100% 精准无副作用。

---

## 故障记录 5：真实 Chrome 打开 F12 控制台出现 `favicon.ico` 404 红叉报错

- **问题现象**：  
  无头自动化测试显示 0 报错，但最终用真实 Chrome 浏览器打开 `http://127.0.0.1:5500/` 并按 F12 截验收图时，右上角突然出现 1 个红色报错角标：
  ```text
  Failed to load resource: the server responded with a status of 404 (File not found)  /favicon.ico
  ```
- **排查与定位过程**：
  1. 在 F12 → Network 面板筛选红色请求，确认报错来源并非业务代码，而是真实桌面浏览器加载页面时默认自动向根目录请求 `/favicon.ico`，而纯静态目录未放置该文件。
- **最终解决方案**：  
  在 `index.html` 的 `<head>` 中显式声明 `<link rel="icon" type="image/svg+xml" href="./assets/seal.svg" />`，直接复用本地大明朱印 SVG 作为站点标签页图标。
- **验证结果**：  
  重新打开真实 Chrome 与 F12 控制台验收，标签页显示大明朱印图标且 Console 彻底恢复 **0 Errors、0 Warnings**（见最终提交的 `screenshot.png`）。
