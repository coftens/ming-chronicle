# 大明纪年 · 金墨山河与兴趣典藏志（Vue 3 互动展示页）

> **课程实践**：任务书 1 — Vue 兴趣展示页开发与团队协作实践  
> **小组成员**：陈子龙（组长）、赵政、马炜翔（共 3 人）  
> **运行方式**：纯原生 HTML5 + CSS3 + 本地 Vue 3（`js/vue.js`）+ 原生 Canvas 2D，**零打包、零外部 CDN 依赖、支持 VS Code Live Server 一键离线运行**。

---

## 一、网页用处与设计理念

本小组共同对**中国明朝历史（1368–1644）**与传统视觉美学抱有浓厚兴趣，因此以**「大明二百七十六年十六帝纪年与传世典藏」**为主题，设计并开发了这款交互式 Vue 兴趣展示页。

为了兼顾「沉浸式视觉艺术」与「任务书四项必做 Vue 核心交互」，我们采用**双核心入口 + 单一数据源双向同步**的架构理念：

1. **序章（`opening`）**：粒子凝字勾勒马善政楷书「大明」金箔大字，提供清晰双入口一键直达「金墨长卷」或「典藏志」。
2. **金墨长卷（`stage`）**：完整收录明朝 **16 位皇帝**，打造「一帝一气象」差异化粒子物理轨迹与舞台色温（如洪武熔金升腾、永乐大风金砂、万历沉金厚箔、崇祯凛雪残金），搭配 4 种防重复切章转场、多层鼠标 3D 视差景深、276 年真实比例国运时间轴、滚动年份仪表及 **Apple Keynote 风格暗金玻璃 Bento Grid 考据详览**；对史实中无传世官方御容的**建文帝**与**崇祯帝**坚持考据严谨，不采网络伪像，分别以冷金裂隙空座与倾落冠冕煤山枯枝 SVG 剪影呈现。
3. **典藏志（`collection`）**：完整落地任务书全部 4 项 Vue 必做功能（表单新增、列表点击变态、条件渲染空状态/弹窗/批量栏、单选分类与复选筛选批量管理），并与「金墨长卷」共用唯一响应式数组 `items` 与 `localStorage` 持久化——在任意视图收藏或编辑，两端实时同步。

---

## 二、小组成员与分工说明

| 成员 | 角色定位 | 核心负责模块与产出 | 对应代码/文档文件 |
| :--- | :--- | :--- | :--- |
| **陈子龙** | 组长 · 项目统筹 & Vue 核心架构 | 统筹项目分工与进度；负责 Vue 3 实例架构与单一数据源设计、四项必做 Vue 核心功能逻辑（`v-model` 新增、`v-for` 点击变态、`v-if/v-show` 条件显隐、`radio`/`checkbox` 筛选与批量操作）、`localStorage` 无损迁移、滚动年份与 276 年时间轴逻辑；负责 Git 版本提交规范管理与组长故障复盘日志 | `main.js`、`debug-log.md`、Git 仓库维护 |
| **赵政** | 前端界面 & 视觉动效开发 | 负责三视图语义化页面骨架、Apple Keynote 风格 5 模块 Bento Grid 考据弹窗与崇祯无像专属 SVG 矢量剪影；黑金液态玻璃 UI 体系（滑动胶囊、镜面流光边框与 `:root` 主题变量）；Canvas 2D「一帝一气象」双画布粒子引擎、四态防重复转场与 3D 空间视差性能优化 | `index.html`、`css/style.css`、`js/gold-fx.js` |
| **马炜翔** | 史料整理 · 文档撰写 & 测试验收 | 负责明朝十六帝生平简介、代表名臣、同期世界坐标及传世名物图文素材的搜集与校订；整理编写项目技术说明与 AI 辅助开发全流程记录；使用 VS Code Live Server 进行全功能体验测试与 F12 控制台零报错运行截图验收 | `assets/` 素材整理、`readme.md`、`ai-log.md`、`screenshot.png` |

---

## 三、Vue 核心技术元素清单（答辩快速定位）

### 1. 任务书四项必做功能精准定位

| 必做功能要求 | 使用的 Vue 指令 / 特性 | 页面模板位置 (`index.html`) | 逻辑代码位置 (`main.js`) | 功能说明 |
| :--- | :--- | :--- | :--- | :--- |
| **① 输入框新增** | `v-model.trim`、`v-model`、`@keyup.enter`、`@click` | `index.html` 第 542–587 行（`#input-title` 等表单控件与 `+ 录入金册` 按钮） | `main.js` 第 823 行 `data.newItem`、第 1287 行 `methods.addItem()` | 双向绑定录入名称、时期、分类、简介，支持回车提交；空名称触发 `v-if="formError"` 提示，新增后自动清空并同步至 `localStorage`。 |
| **② 列表展示与点击变态** | `v-for`、`:key`、`@click`、`:class`、`@click.stop` | `index.html` 第 673–744 行（`v-for="(item, index) in filteredList"` 卡片网格） | `main.js` 第 971 行 `computed.filteredList`、第 1330 行 `methods.toggleCollect(id)` | 点击卡片或底部按钮切换 `isCollected`，动态切换 `.is-collected` 暗金高亮样式与「★ 已典藏 / ☆ 未典藏」徽章；多选框使用 `@click.stop` 阻止事件冒泡。 |
| **③ 条件渲染** | `v-if`、`v-else-if`、`v-else`、`v-show` | `index.html` 第 695 行（典藏徽章）、第 752 行（`.empty-state` 无数据空状态）、第 649 行（`v-show` 批量栏）、第 791 行（`v-show` 观察台）、第 805 行（`v-if` Bento 详情弹窗） | `main.js` 第 837 行 `activeItem`、第 841 行 `showLifecyclePanel`、第 1417 行 `clearAllItems()` | 列表清空或筛选无结果时通过 `v-else` 显示「卷帙空缺 · 暂无数据」并附一键恢复按钮；批量栏与生命周期观察台用 `v-show` 高效显隐切换。 |
| **④ 表单单选与复选筛选** | `<input type="radio">`、`<input type="checkbox">`、`v-model`、双向 `computed` | `index.html` 第 595–607 行（分类 `radio` 单选组）、第 622–628 行（`onlyCollected` 与全选 `checkbox`）、第 687 行（卡片多选框） | `main.js` 第 832–835 行 `selectedCategory` / `onlyCollected` / `selectedIds`、第 991 行 `isAllSelected`、第 1357 行 `batchSetCollected()` | 支持按 4 大分类单选、勾选「仅看已典藏」、关键词检索三重联合过滤；勾选卡片后自动唤出批量操作栏，支持批量收藏、取消与删除。 |

### 2. 进阶工程特性与视觉亮点

- **Vue 计算属性与侦听器**：`computed` 实时统计总数、已典藏数、276 年时间轴区间与国祚占比；`watch` 深度监听 `items` 自动持久化至 `localStorage`，监听视图与帝王切换自动校准滑动胶囊与滚动年份。
- **Vue 生命周期钩子**：`created()`（`main.js` 第 1435 行）完成数据载入记录，`mounted()`（`main.js` 第 1442 行）完成双画布引擎挂载、字体就绪胶囊复测与滚轮/键盘事件绑定，并同步写入页面底部观察台及浏览器 F12 控制台日志。
- **一帝一气象双画布引擎 + 4 态转场**：`js/gold-fx.js` 使用 7 组离屏预渲染精灵贴图，零每帧渐变开销，满帧 60fps+；常温粒子层（`z-index: 3`）主动避让左侧文案与面部，切章转场层（`z-index: 42`）置顶播放且支持快速连点无缝打断。
- **Apple 级空间微交互**：多层鼠标 3D 视差景深、276 年真实比例国运时间轴（`index.html` 第 410 行）、滑动胶囊高亮（Sliding Pill）、暗金液态毛玻璃 HUD、Apple Card 镜面流光边框（`--mx` / `--my`）以及 16 帝完整 **Bento Grid 考据详览面板**（`index.html` 第 827 行）。

---

## 四、项目目录结构

```text
vue-ming-chronicle/
├── index.html          # 页面主入口（序章 / 金墨长卷 / 典藏志 / Bento Grid 考据弹窗）
├── main.js             # Vue 3 核心响应式逻辑、20 条大明藏卷数据与详尽中文注释
├── css/
│   └── style.css       # 黑金液态玻璃样式体系、滑动胶囊、3D 视差与 Bento 网格样式
├── js/
│   ├── vue.js          # 本地离线版 Vue 3.5.13 完整构建库
│   └── gold-fx.js      # 双画布「一帝一气象」粒子引擎、四态转场与 3D 视差阻尼模块
├── assets/             # 本地十六帝黑金御容 WebP、山河光效底图、马善政楷书 SVG 与字体子集
├── readme.md           # 本技术文档
├── ai-log.md           # AI 辅助开发全流程留痕记录
├── debug-log.md        # 组长维护的典型故障与 F12 排查复盘日志
└── screenshot.png      # 浏览器运行成功且 F12 控制台 0 报错截图
```

---

## 五、运行说明（VS Code Live Server）

本项目为**纯静态零依赖工程**，无需安装 Node.js 或执行 `npm install`，离线即可运行：

1. 使用 **VS Code** 打开本项目的 `vue-ming-chronicle` 文件夹。
2. 确保已安装 VS Code 扩展 **Live Server**（作者：Ritwick Dey）。
3. 在左侧资源管理器右键点击 `index.html`，选择 **「Open with Live Server」**（或点击底部状态栏 `Go Live`）。
4. 浏览器自动打开 `http://127.0.0.1:5500/index.html` 即可体验：
   - 点击 **「步入金墨长卷」** 体验十六帝一帝一气象、滚轮/方向键 `← / →` 切章、276 年时间轴与 Bento 考据详览；
   - 点击 **「打开典藏志」** 体验并验收全部四项 Vue 必做交互功能；
   - 按 **`F12`** 打开浏览器开发者工具 Console 面板，可查看清晰的 `[大明纪年 · Vue 3]` 生命周期日志与 **0 报错、0 警告** 状态。

---

## 六、课堂答辩现场修改速查

如老师在答辩现场要求临时修改文字或颜色，按以下位置可在 3 秒内定位：

- **修改网站默认主标题 / 副标题**：打开 `main.js` 第 **791–792 行**，修改 `siteTitle` 与 `siteSubtitle`。
- **修改页面主题金色 / 已收藏卡片底色**：打开 `css/style.css` 第 **35–48 行** `:root` 变量区，修改 `--color-gold`、`--color-gold-bright`、`--color-card-collected`。
- **修改某位皇帝的粒子数量或色温**：打开 `js/gold-fx.js` 第 **19–308 行** `EMPEROR_FX_PROFILES` 对应年号配置项。
