# 大明纪年 · 金墨山河与兴趣典藏志（任务书 2：Vue 组件化拆分与生命周期日志实践）

> **课程实践**：任务书 2 — Vue 组件化拆分与生命周期日志实践（在任务书 1 基础上重构升级）  
> **小组成员**：陈子龙（组长）、赵政、马炜翔（共 3 人）  
> **运行方式**：纯原生 HTML5 + 模块化 CSS3 + 本地离线 Vue 3.5.13（`js/vue.js`）+ 原生 ES Modules（`type="module"`）+ 原生 Canvas 2D，**零打包工具依赖、零外部 CDN、支持 VS Code Live Server / HBuilderX 一键离线运行**。

---

## 一、网页用处与设计理念

本作品以**「明朝二百七十六年（1368–1644）十六帝纪年与传世典藏」**为主题。在第二次项目实践中，我们在完整保留第一次项目全部视觉特效（一帝一气象双画布粒子、4 种防重复切章转场、3D 视差景深、276 年真实比例时间轴、5 模块 Bento Grid 考据详览）与 **4 项 Vue 基础交互功能**的前提下，完成了两大核心工程化升级：

1. **彻底告别大文件，落地模块化组件与单向数据流**：
   - 将原本千余行的 `index.html` 与 `main.js` 拆解为 **11 个职责单一的 Vue 组件（`components/`）**、**1 个独立史料数据模块（`data/ming-items.js`）** 与 **1 个生命周期日志引擎（`utils/logger.js`）**；
   - 将原本两千余行的单一大样式表拆解为 **`css/base.css` 公共基础样式 + 6 个组件专用 CSS 文件**；
   - `main.js` 精简至 25 行纯应用入口（仅负责创建实例、注册全局 `$writeLog` 与挂载根组件 `App`）。
2. **全生命周期监听、定时器清理与 `localStorage` 本地日志持久化**：
   - 覆盖 `created`、`mounted`、`open`、`updated`、`beforeUnmount` 全链路钩子，实时写入 `localStorage["ming-vue-lifecycle-logs-v2"]`；
   - 在 `OpeningView`（箴言轮播）与 `EmperorStage`（十六帝自动巡礼）的 `beforeUnmount` 钩子中严格清除 `setInterval` 定时器并记录卸载日志，杜绝页面反复切换造成计时器叠加泄漏；
   - 通过独立 `LogPanel` 组件可视化查阅、按钩子筛选并支持一键导出标准格式 `lifecycle-log.md`。

---

## 二、组件拆分结构与通信说明（`props` 向下 / `$emit` 向上）

公共数据 `items` 统一由根组件 `App` 持有（初始数据源于 `data/ming-items.js`），子组件绝不直接修改 `props` 或通过全局变量互相读写：

| 组件文件 | 对应专用样式 | 核心职责 | 接收的 `props` | 向上触发的 `$emit` 事件 |
| :--- | :--- | :--- | :--- | :--- |
| **`components/App.js`**（根组件） | `css/base.css` | 页面骨架编排、持有单一数据源 `items` 与全局视图/筛选状态、持久化同步 | — | — |
| **`components/NavBar.js`** | `css/navbar.css` | 顶部玻璃导航栏、三视图滑动胶囊、收藏徽章、日志浮层按钮、粒子开关 | `siteTitle`、`currentView`、`collectedCount`、`fxEnabled`、`logDrawerOpen` | `switch-view`、`toggle-fx`、`toggle-log-drawer` |
| **`components/OpeningView.js`** | `css/opening.css` | 序章「大明」粒子凝字首屏、明史纪年箴言 `setInterval` 自动轮播 | `siteSubtitle` | `enter-stage`、`enter-collection` |
| **`components/EmperorStage.js`** | `css/stage.css` | 金墨长卷十六帝主舞台、滚动年份、崇祯专属 SVG、滚轮切章、自动巡礼 `setInterval` | `emperors`、`activeIndex`、`modalOpen` | `select-emperor`、`step-emperor`、`toggle-collect`、`open-detail`、`enter-collection` |
| **`components/DynastyTimeline.js`** | `css/stage.css` | 底部 276 年真实比例国运时间轴（1368–1644）与 16 帝滑动胶囊切换栏 | `emperors`、`activeIndex` | `select-emperor`、`step-emperor` |
| **`components/AddItemForm.js`** | `css/collection.css` | 必做功能 1：`v-model` 双向绑定新增藏卷表单与必填项校验 | `categories` | `add-item`（回传表单草稿对象） |
| **`components/FilterBar.js`** | `css/collection.css` | 必做功能 3 & 4：`radio` 分类单选、`checkbox` 筛选与全选、关键词搜索、`v-show` 批量栏 | `categories`、`categoryCounts`、`totalCount`、`filteredCount`、`selectedCategory`、`onlyCollected`、`searchKeyword`、`isAllSelected`、`selectedCount` | `update:selected-category`、`update:only-collected`、`update:search-keyword`、`toggle-select-all`、`batch-set-collected`、`batch-delete`、`clear-selection`、`reset-default`、`clear-all` |
| **`components/CollectionList.js`** | `css/collection.css` | 必做功能 2 & 3：`v-for` 渲染藏卷卡片网格与 `v-else` 空状态提示 | `items`、`totalCount`、`selectedIds` | `toggle-collect`、`toggle-check`、`jump-stage`、`open-detail`、`remove-item`、`reset-default`、`reset-filters` |
| **`components/CollectionCard.js`** | `css/collection.css` | 单张大明藏卷卡片（Apple Card 镜面流光边框、收藏切换、多选框 `@click.stop`） | `item`、`index`、`isChecked` | `toggle-collect`、`toggle-check`、`jump-stage`、`open-detail`、`remove-item` |
| **`components/BentoDetailModal.js`** | `css/modal.css` | 5 模块 Bento Grid 考据详览弹窗（支持弹窗内切上一帝/下一帝与锁定背景滚动） | `item`、`currentView`、`canPrevEmperor`、`canNextEmperor` | `close`、`toggle-collect`、`jump-stage`、`step-modal-emperor` |
| **`components/LogPanel.js`** | `css/log-panel.css` | 生命周期本地日志面板（按钩子类型筛选、重置、一键导出 `lifecycle-log.md`） | `asDrawer` | `close-drawer` |

---

## 三、生命周期日志设计说明

1. **统一日志格式与本地持久化（`utils/logger.js`）**：
   - 每条日志结构为：`[YYYY-MM-DD HH:MM:SS] [事件类型] 组件名 —— 事件说明`，例如：
     `[2026-12-07 09:16:20] [updated] CollectionCard —— 第 01 张藏卷卡「永乐大典编纂成书」典藏状态由"未典藏"变为"已典藏"`。
   - 每次触发实时写入 `localStorage["ming-vue-lifecycle-logs-v2"]`，刷新页面后历史日志完整保留。
2. **四类核心钩子覆盖与防递归死循环机制**：
   - **`created`**：`App`、`NavBar`、`OpeningView`、`EmperorStage`、`DynastyTimeline`、`AddItemForm`、`FilterBar`、`CollectionList`、`BentoDetailModal`、`LogPanel` 实例初始化记录。
   - **`mounted` / `open`**：首屏打开、长卷舞台打开、Bento 考据弹窗打开（同时锁定 `body` 滚动）、列表与时间轴首次渲染完成记录。
   - **`updated`（带状态快照比对防刷屏与外部订阅防死循环）**：日志队列在 `utils/logger.js` 独立维护，仅 `LogPanel` 订阅渲染（且 `LogPanel` 自身不监听 `updated`），业务组件在 `updated()` 中通过快照对比精准记录有业务意义的变更（如 `CollectionCard` 收藏状态改变、`FilterBar` 筛选改变、`EmperorStage` 切换帝王、`BentoDetailModal` 弹窗内切帝）。
   - **`beforeUnmount`（定时器清理规范）**：
     - `OpeningView.js`：离开序章时清除 `quoteTimer`（`clearInterval`）并写入卸载日志；
     - `EmperorStage.js`：离开金墨长卷时清除自动巡礼 `autoPlayTimer`（`clearInterval`）、取消 `requestAnimationFrame` 与滚轮监听并写入卸载日志；
     - `BentoDetailModal.js`：关闭弹窗时恢复 `document.body.style.overflow = ''` 并写入卸载日志。

---

## 四、技术元素清单（答辩代码快速定位）

| 技术元素 | 所在文件与具体位置 | 说明 |
| :--- | :--- | :--- |
| **应用极简入口** | `main.js`（第 15–25 行） | `createApp(App)`、挂载全局 `$writeLog`、`app.mount('#app')` |
| **`v-model` 输入新增** | `components/AddItemForm.js`（模板 `<input v-model.trim="draft.title">` 与 `submitForm()`） | 双向绑定录入新藏卷，校验后 `$emit('add-item')` |
| **`v-for` 列表与点击变态** | `components/CollectionList.js` + `components/CollectionCard.js` | `v-for="(item, index) in items"` 渲染卡片，点击触发 `toggle-collect` 切换 `.is-collected` 高亮 |
| **`v-if / v-else / v-show`** | `components/App.js`（三视图与 `v-if="activeItem"` 弹窗）、`CollectionList.js`（`v-else` 空状态）、`FilterBar.js`（`v-show="selectedCount > 0"` 批量栏） | 按状态条件渲染视图、空列表提示、批量操作条与日志折叠 |
| **`radio` / `checkbox` 筛选** | `components/FilterBar.js` + `CollectionCard.js` | 分类单选、`onlyCollected` 复选、全选与单卡 `@click.stop` 多选勾选 |
| **生命周期钩子与清理** | `OpeningView.js`、`EmperorStage.js`、`CollectionCard.js`、`BentoDetailModal.js` 等全部组件的 `created / mounted / updated / beforeUnmount` | 完整监听创建、打开、更新、卸载并清除 `setInterval` |
| **本地日志与 `.md` 导出** | `utils/logger.js` + `components/LogPanel.js` + `lifecycle-log.md` | `localStorage` 持久化与一键导出标准 Markdown 日志样本 |

---

## 五、小组成员与分工说明

| 成员 | 角色定位 | 任务书 2 负责模块与产出 |
| :--- | :--- | :--- |
| **陈子龙** | **组长 · 架构与生命周期日志负责人** | 统筹组件拆分架构；编写极简入口 `main.js`、根组件 `components/App.js`、生命周期日志引擎 `utils/logger.js`、`LogPanel.js`、`CollectionList.js`；负责 Git 分步迭代提交规范管理、导出 `git-log.txt` 及维护 `debug-log.md` |
| **赵政** | **子组件界面、模块化样式与动效负责人** | 负责 `NavBar.js`、`OpeningView.js`、`EmperorStage.js`、`DynastyTimeline.js`、`BentoDetailModal.js` 组件拆分与定时器清理；将大样式表拆分为 `css/base.css` + 6 个组件专用 CSS；维护 `js/gold-fx.js` 双画布粒子与 3D 视差协同 |
| **马炜翔** | **表单组件、史料模块与文档测试负责人** | 负责 `data/ming-items.js` 史料数据模块整理与 `AddItemForm.js` / `FilterBar.js` 核验；导出并整理 `lifecycle-log.md`、`readme.md`、`ai-log.md`；在 Live Server 下完成全链路回归测试并截取含日志面板与 F12 零报错的 `screenshot.png` |

---

## 六、项目目录结构与运行说明（VS Code Live Server / HBuilderX）

```text
vue-ming-chronicle/
├── index.html                 # 极简挂载骨架（引入模块化 CSS、本地 Vue 3 与 type="module" 入口）
├── main.js                    # 极简应用入口（仅创建实例、注册全局 $writeLog 并挂载 App）
├── components/                # 拆分后的 11 个独立 Vue 组件（props 向下 / $emit 向上）
│   ├── App.js
│   ├── NavBar.js
│   ├── OpeningView.js
│   ├── EmperorStage.js
│   ├── DynastyTimeline.js
│   ├── AddItemForm.js
│   ├── FilterBar.js
│   ├── CollectionList.js
│   ├── CollectionCard.js
│   ├── BentoDetailModal.js
│   └── LogPanel.js
├── css/                       # 公共基础样式 + 6 个组件专用独立样式文件
│   ├── base.css
│   ├── navbar.css
│   ├── opening.css
│   ├── stage.css
│   ├── collection.css
│   ├── modal.css
│   └── log-panel.css
├── data/
│   └── ming-items.js          # 抽离的 20 条十六帝 Bento 史料与传世名物公共数据
├── utils/
│   └── logger.js              # 生命周期本地日志持久化与 lifecycle-log.md 导出引擎
├── js/
│   ├── vue.js                 # 本地离线版 Vue 3.5.13
│   └── gold-fx.js             # 原生 Canvas 2D 双画布「一帝一气象」粒子与 3D 视差引擎
├── assets/                    # 本地十六帝黑金御容、山河底图、楷书 SVG 与字体子集
├── lifecycle-log.md           # 生命周期本地日志导出样本
├── git-log.txt                # 完整规范的 Git 迭代提交记录导出文本
├── readme.md                  # 项目技术文档
├── ai-log.md                  # AI 辅助开发全流程记录
├── debug-log.md               # 组长维护的组件化与生命周期调试复盘记录
└── screenshot.png             # 含生命周期日志面板与 F12 控制台 0 报错运行截图
```

### 运行步骤
1. 使用 **VS Code** 打开 `vue-ming-chronicle` 文件夹，右键 `index.html` → 点击 **「Open with Live Server」**（或用 **HBuilderX** 打开目录 → 运行到 Chrome / Edge 浏览器）。
2. **切勿直接双击 `index.html` 以 `file://` 协议打开**（浏览器原生 ES Module `type="module"` 与外部 SVG 引用需通过 Live Server 本地 HTTP 服务加载）。
3. 点击顶部导航右侧 **「◈ 生命周期日志」**（或进入「典藏志」底部 `LogPanel`）即可实时查看各组件生命周期钩子写入 `localStorage` 的日志，并可点击 **「↓ 导出 lifecycle-log.md」** 一键下载；按 **`F12`** 可核验 Console 全程 **0 报错、0 警告**。

### 答辩现场 3 秒修改速查
- **改默认主标题 / 副标题**：打开 `components/App.js` 第 **46–47 行** 修改 `siteTitle` / `siteSubtitle`。
- **改全站主题金色 / 已典藏卡片色**：打开 `css/base.css` 第 **36–49 行** `:root` 变量区修改 `--color-gold` / `--color-card-collected`。
