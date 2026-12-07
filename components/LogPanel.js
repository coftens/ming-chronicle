/**
 * 生命周期本地日志面板组件（components/LogPanel.js）
 * ============================================================
 * 模块归属：陈子龙（日志订阅与 Markdown 导出）、马炜翔（日志样本核验）
 * 对应样式：css/log-panel.css
 * 对应要求：任务书 2 新增功能二（可视化展示 localStorage 持久化的组件生命周期日志，并支持导出 lifecycle-log.md）
 * 防死循环说明：
 *   本组件专门订阅 utils/logger.js 的日志流来渲染面板，因此自身不在 updated() 中调用 $writeLog。
 * ============================================================
 */

import {
  LOG_STORAGE_KEY,
  getLogs,
  clearLogs,
  subscribeLogs,
  downloadLogsMarkdown,
} from '../utils/logger.js';

export default {
  name: 'LogPanel',

  props: {
    asDrawer: { type: Boolean, default: false },
  },

  emits: ['close-drawer'],

  data() {
    return {
      expanded: true,
      selectedHook: 'all',
      logs: getLogs(),
      storageKey: LOG_STORAGE_KEY,
      unsubscribe: null,
    };
  },

  computed: {
    hookFilters() {
      const counts = { all: this.logs.length, created: 0, mounted: 0, open: 0, updated: 0, beforeUnmount: 0 };
      this.logs.forEach(item => {
        if (counts[item.type] !== undefined) counts[item.type] += 1;
      });
      return [
        { key: 'all', label: `全部 (${counts.all})` },
        { key: 'created', label: `created (${counts.created})` },
        { key: 'mounted', label: `mounted (${counts.mounted})` },
        { key: 'open', label: `open (${counts.open})` },
        { key: 'updated', label: `updated (${counts.updated})` },
        { key: 'beforeUnmount', label: `beforeUnmount (${counts.beforeUnmount})` },
      ];
    },

    filteredLogs() {
      if (this.selectedHook === 'all') return this.logs;
      return this.logs.filter(item => item.type === this.selectedHook);
    },
  },

  methods: {
    handleExportMarkdown() {
      downloadLogsMarkdown();
    },

    handleClearLogs() {
      clearLogs('LogPanel');
    },
  },

  created() {
    this.$writeLog('created', 'LogPanel', `生命周期日志面板实例已创建（已从 localStorage 恢复 ${this.logs.length} 条记录）`);
  },

  mounted() {
    this.unsubscribe = subscribeLogs(latest => {
      this.logs = latest;
    });
    this.$writeLog('mounted', 'LogPanel', '生命周期本地日志面板挂载完成，实时订阅各组件钩子事件');
  },

  beforeUnmount() {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.asDrawer) {
      this.$writeLog('beforeUnmount', 'LogPanel', '关闭顶部日志浮层抽屉，已取消面板订阅');
    }
  },

  template: `
    <section class="panel lifecycle-panel" aria-label="Vue 组件生命周期本地日志面板">
      <div class="panel-head lifecycle-head">
        <div>
          <h2 class="panel-title">Vue 组件生命周期本地日志面板（LogPanel）</h2>
          <span class="panel-hint">
            实时监听各组件 created / mounted / open / updated / beforeUnmount 并持久化至 localStorage
          </span>
        </div>

        <div class="log-head-actions">
          <button type="button" class="btn btn-gold-outline" @click="handleExportMarkdown">
            ↓ 导出 lifecycle-log.md
          </button>
          <button type="button" class="btn btn-ghost" @click="handleClearLogs">
            重置日志
          </button>
          <button
            v-if="asDrawer"
            type="button"
            class="btn btn-ghost"
            @click="$emit('close-drawer')"
          >
            关闭浮层 ×
          </button>
          <button
            v-else
            type="button"
            class="btn btn-ghost"
            @click="expanded = !expanded"
          >
            {{ expanded ? '收起面板' : '展开面板' }}
          </button>
        </div>
      </div>

      <div v-show="asDrawer || expanded">
        <div class="lifecycle-toolbar">
          <div class="log-filter-pills" role="tablist" aria-label="按生命周期钩子类型筛选">
            <button
              v-for="f in hookFilters"
              :key="f.key"
              type="button"
              class="log-filter-pill"
              :class="{ 'is-active': selectedHook === f.key }"
              @click="selectedHook = f.key"
            >
              {{ f.label }}
            </button>
          </div>
          <span class="log-storage-tag">localStorage["{{ storageKey }}"]</span>
        </div>

        <div class="lifecycle-body">
          <ul class="log-list" v-if="filteredLogs.length > 0">
            <li v-for="log in filteredLogs" :key="log.id" class="log-entry">
              <span class="log-time">[{{ log.timestamp }}]</span>
              <span class="log-hook" :class="'is-' + log.type">[{{ log.type }}]</span>
              <span class="log-comp">{{ log.component }}</span>
              <span class="log-msg">—— {{ log.message }}</span>
            </li>
          </ul>
          <p class="panel-hint" style="padding: 14px 0" v-else>当前筛选钩子类型下暂无日志记录。</p>
        </div>
      </div>
    </section>
  `,
};
