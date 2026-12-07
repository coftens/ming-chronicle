/**
 * 生命周期本地日志引擎（utils/logger.js）
 * ============================================================
 * 模块归属：陈子龙（组长）负责维护
 * 设计目标（对应任务书 2 新增功能二）：
 *   1. 统一监听并记录各 Vue 组件的 created / mounted / open / updated / beforeUnmount 钩子事件；
 *   2. 每条日志包含：标准时间戳（YYYY-MM-DD HH:MM:SS）、事件类型、触发组件名、简要说明；
 *   3. 实时持久化写入浏览器 localStorage（刷新不丢失），并通过订阅模式驱动 LogPanel 面板更新；
 *   4. 【防死循环关键设计】：采用外部独立订阅队列而非根组件共享状态，避免业务组件在 updated()
 *      钩子中写日志时反过来触发自身重新渲染导致 Maximum recursive updates 死循环；
 *   5. 支持按任务书 2 附录（一）标准格式一键导出下载 `lifecycle-log.md`。
 * ============================================================
 */

export const LOG_STORAGE_KEY = 'ming-vue-lifecycle-logs-v2';
const MAX_LOGS = 100;

/** 格式化当前时间为 YYYY-MM-DD HH:MM:SS */
export function formatDateTime(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  const y = date.getFullYear();
  const m = pad(date.getMonth() + 1);
  const d = pad(date.getDate());
  const hh = pad(date.getHours());
  const mm = pad(date.getMinutes());
  const ss = pad(date.getSeconds());
  return `${y}-${m}-${d} ${hh}:${mm}:${ss}`;
}

/** 从 localStorage 读取历史生命周期日志 */
function loadStoredLogs() {
  try {
    const raw = localStorage.getItem(LOG_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

let logs = loadStoredLogs();
let seqId = logs.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
const subscribers = new Set();

function persistAndNotify() {
  try {
    localStorage.setItem(LOG_STORAGE_KEY, JSON.stringify(logs));
  } catch {
    // 忽略极端隐私模式配额限制
  }
  const snapshot = logs.slice();
  subscribers.forEach(fn => {
    try {
      fn(snapshot);
    } catch {
      // 确保单个订阅者异常不影响主流程
    }
  });
}

/**
 * 写入一条组件生命周期日志
 * @param {'created'|'mounted'|'open'|'updated'|'beforeUnmount'} type 事件类型
 * @param {string} component 触发组件名（如 'App' / 'EmperorStage' / 'CollectionCard'）
 * @param {string} message 简要事件说明
 */
export function writeLog(type, component, message) {
  const entry = {
    id: seqId++,
    timestamp: formatDateTime(),
    type: type || 'info',
    component: component || 'Unknown',
    message: message || '',
  };

  // 最新日志排在最前方便面板实时查阅，超出上限自动截断旧记录
  logs.unshift(entry);
  if (logs.length > MAX_LOGS) {
    logs = logs.slice(0, MAX_LOGS);
  }

  // 同步输出简洁控制台信息（非 warn / error，保持 F12 0 报错 0 警告）
  console.log(`[${entry.timestamp}] [${entry.type}] ${entry.component} —— ${entry.message}`);
  persistAndNotify();
  return entry;
}

/** 获取当前全部本地生命周期日志副本（最新在前） */
export function getLogs() {
  return logs.slice();
}

/** 清空本地日志并写入一条初始化记录 */
export function clearLogs(triggerComponent = 'LogPanel') {
  logs = [];
  persistAndNotify();
  writeLog('open', triggerComponent, '已手动重置本地生命周期日志存储（localStorage 已同步刷新）');
}

/**
 * 订阅日志列表变更（专供 LogPanel 组件使用）
 * @param {Function} callback 接收最新日志数组快照
 * @returns {Function} 取消订阅函数（在 LogPanel beforeUnmount 中调用）
 */
export function subscribeLogs(callback) {
  subscribers.add(callback);
  return () => subscribers.delete(callback);
}

/**
 * 按任务书 2 六、附录（一）标准模板生成 `lifecycle-log.md` 文本
 * （导出时按事件发生的先后时间正序编号：记录 1、记录 2……）
 */
export function exportLogsMarkdown(customList) {
  const source = Array.isArray(customList) ? customList : logs;
  const chronological = source.slice().reverse();
  const lines = [
    '# 生命周期本地日志',
    '',
    '> **项目名称**：大明纪年 · 金墨山河与兴趣典藏志（任务书 2 组件化与生命周期实践）  ',
    '> **持久化键名**：`localStorage["' + LOG_STORAGE_KEY + '"]`  ',
    '> **覆盖钩子**：`created`（实例创建）、`mounted` / `open`（挂载与打开）、`updated`（状态与视图更新）、`beforeUnmount`（组件卸载与定时器清理）',
    '',
  ];

  chronological.forEach((item, idx) => {
    lines.push(`## 记录 ${idx + 1}`);
    lines.push(`- **时间戳**：${item.timestamp}`);
    lines.push(`- **事件类型**：${item.type}`);
    lines.push(`- **触发组件**：${item.component}`);
    lines.push(`- **事件说明**：${item.message}`);
    lines.push('');
  });

  return lines.join('\n');
}

/** 在浏览器端一键触发下载 `lifecycle-log.md` 文件 */
export function downloadLogsMarkdown() {
  const md = exportLogsMarkdown();
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'lifecycle-log.md';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
