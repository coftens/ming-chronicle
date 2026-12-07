/**
 * 顶部导航栏组件（components/NavBar.js）
 * ============================================================
 * 模块归属：赵政 负责维护
 * 对应样式：css/navbar.css
 * 组件职责：
 *   - 渲染品牌朱印、三视图切换菜单（序章 / 金墨长卷 / 典藏志）与 macOS 风格平滑滑动胶囊；
 *   - 展示实时已典藏计数徽章、生命周期日志快捷按钮与背景粒子光效开关；
 *   - 严格通过 props 接收父组件状态，通过 $emit 向上回传用户操作，无全局变量耦合。
 * ============================================================
 */

import { subscribeLogs, getLogs } from '../utils/logger.js';

export default {
  name: 'NavBar',

  props: {
    siteTitle: { type: String, required: true },
    currentView: { type: String, required: true },
    collectedCount: { type: Number, required: true },
    fxEnabled: { type: Boolean, required: true },
    logDrawerOpen: { type: Boolean, default: false },
  },

  emits: ['switch-view', 'toggle-fx', 'toggle-log-drawer'],

  data() {
    return {
      pillStyle: { opacity: 0, width: '0px', transform: 'translate3d(0, 0, 0)' },
      logTotal: getLogs().length,
      unsubscribeLogs: null,
      _lastView: this.currentView,
      _lastCollected: this.collectedCount,
      _resizeHandler: null,
    };
  },

  watch: {
    currentView() {
      this.$nextTick(() => this.updateSlidingPill());
    },
    collectedCount() {
      this.$nextTick(() => this.updateSlidingPill());
    },
  },

  methods: {
    updateSlidingPill() {
      const nav = this.$refs.mainNav;
      if (!nav) return;
      const activeBtn = nav.querySelector('button.is-active');
      if (!activeBtn) return;
      this.pillStyle = {
        opacity: 1,
        width: `${activeBtn.offsetWidth}px`,
        transform: `translate3d(${activeBtn.offsetLeft}px, 0, 0)`,
      };
    },
  },

  created() {
    this.$writeLog('created', 'NavBar', `顶部导航组件实例已创建，初始激活视图为「${this.currentView}」`);
  },

  mounted() {
    this._resizeHandler = () => this.updateSlidingPill();
    this.$nextTick(this._resizeHandler);
    window.addEventListener('resize', this._resizeHandler);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(this._resizeHandler);
    }
    this.unsubscribeLogs = subscribeLogs(list => {
      this.logTotal = list.length;
    });
    this.$writeLog('mounted', 'NavBar', '顶部导航栏与滑动胶囊指示器首次渲染完成');
  },

  updated() {
    if (this.currentView !== this._lastView) {
      const labelMap = { opening: '序章', stage: '金墨长卷', collection: '典藏志' };
      this.$writeLog(
        'updated',
        'NavBar',
        `导航滑动胶囊已切换吸附至「${labelMap[this.currentView] || this.currentView}」`
      );
      this._lastView = this.currentView;
    } else if (this.collectedCount !== this._lastCollected) {
      this.$writeLog(
        'updated',
        'NavBar',
        `顶部导航「典藏志」收藏数徽章由 ${this._lastCollected} 更新为 ${this.collectedCount}`
      );
      this._lastCollected = this.collectedCount;
    }
  },

  beforeUnmount() {
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
    }
    if (this.unsubscribeLogs) {
      this.unsubscribeLogs();
    }
    this.$writeLog('beforeUnmount', 'NavBar', '顶部导航组件卸载，已清理窗口监听与日志订阅');
  },

  template: `
    <header class="top-header">
      <div class="container header-inner">
        <button
          type="button"
          class="brand"
          @click="$emit('switch-view', 'opening')"
          aria-label="返回大明纪年序章"
        >
          <img class="brand-seal" src="./assets/seal.svg" alt="明印" width="28" height="28" />
          <span class="brand-name">{{ siteTitle }}</span>
        </button>

        <nav class="main-nav" ref="mainNav" aria-label="主功能入口">
          <span class="sliding-pill nav-sliding-pill" :style="pillStyle" aria-hidden="true"></span>
          <button
            type="button"
            :class="{ 'is-active': currentView === 'opening' }"
            @click="$emit('switch-view', 'opening')"
          >
            序章
          </button>
          <button
            type="button"
            :class="{ 'is-active': currentView === 'stage' }"
            @click="$emit('switch-view', 'stage')"
          >
            金墨长卷
          </button>
          <button
            type="button"
            class="nav-collection-btn"
            :class="{ 'is-active': currentView === 'collection' }"
            @click="$emit('switch-view', 'collection')"
          >
            典藏志
            <span class="nav-badge">{{ collectedCount }}</span>
          </button>
        </nav>

        <div class="header-tools">
          <button
            type="button"
            class="log-toggle-btn"
            :class="{ 'is-open': logDrawerOpen }"
            @click="$emit('toggle-log-drawer')"
            title="查看本地生命周期日志面板"
          >
            <span>◈</span>
            <span class="tool-btn-text">生命周期日志</span>
            <span class="log-count-dot">{{ logTotal }}</span>
          </button>

          <button
            type="button"
            class="fx-toggle-btn"
            :class="{ 'is-on': fxEnabled }"
            @click="$emit('toggle-fx')"
            :title="fxEnabled ? '点击关闭粒子光效' : '点击开启粒子光效'"
          >
            <span>{{ fxEnabled ? '✦' : '✧' }}</span>
            <span class="tool-btn-text">{{ fxEnabled ? ' 粒子光效：开' : ' 粒子光效：关' }}</span>
          </button>
        </div>
      </div>
    </header>
  `,
};
