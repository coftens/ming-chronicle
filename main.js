/**
 * 大明纪年 · Vue 3 组件化应用运行入口（main.js）
 * ============================================================
 * 模块归属：陈子龙（组长）负责维护
 * 架构规范（严格遵循任务书 2 要求）：
 *   - main.js 仅负责创建 Vue 应用实例、注册全局生命周期日志方法 `$writeLog` 与挂载根组件 `App`；
 *   - 所有页面模块均已拆分为 `components/` 下的 11 个独立组件，史料数据抽离至 `data/ming-items.js`；
 *   - 采用浏览器原生 ES Modules (`type="module"`)，零打包工具依赖，VS Code Live Server 一键离线运行。
 * ============================================================
 */

import App from './components/App.js';
import { writeLog } from './utils/logger.js';

// 从本地离线引入的 Vue 3 完整构建版（js/vue.js）获取 createApp
const { createApp } = window.Vue;

// 1. 创建根组件应用实例
const app = createApp(App);

// 2. 注册全局生命周期日志方法，供任意子组件在 created / mounted / updated / beforeUnmount 中调用
app.config.globalProperties.$writeLog = writeLog;

// 3. 挂载至 #app 节点
app.mount('#app');
