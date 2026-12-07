/**
 * 序章「大明」粒子凝字首屏组件（components/OpeningView.js）
 * ============================================================
 * 模块归属：赵政 负责维护
 * 对应样式：css/opening.css
 * 组件职责：
 *   - 渲染 1368–1644 纪年与马善政楷书「大明」金箔 SVG 大字；
 *   - 通过 setInterval 定时轮播明史纪年箴言，并在 beforeUnmount 卸载钩子中清理定时器、
 *     写入卸载日志，防止用户反复返回序章时产生计时器叠加泄漏（对应任务书 2 清理规范）。
 * ============================================================
 */

import { OPENING_QUOTES } from '../data/ming-items.js';

export default {
  name: 'OpeningView',

  props: {
    siteSubtitle: { type: String, required: true },
  },

  emits: ['enter-stage', 'enter-collection'],

  data() {
    return {
      quotes: OPENING_QUOTES,
      quoteIndex: 0,
      quoteTimer: null,
    };
  },

  computed: {
    currentQuote() {
      return this.quotes[this.quoteIndex % this.quotes.length];
    },
  },

  created() {
    this.$writeLog('created', 'OpeningView', '序章首屏组件实例已创建');
  },

  mounted() {
    this.$writeLog('open', 'OpeningView', '大明序章首屏已打开，启动明史箴言轮播定时器（5s/次）');
    this.quoteTimer = window.setInterval(() => {
      this.quoteIndex = (this.quoteIndex + 1) % this.quotes.length;
    }, 5000);
  },

  beforeUnmount() {
    if (this.quoteTimer !== null) {
      window.clearInterval(this.quoteTimer);
      this.quoteTimer = null;
    }
    this.$writeLog(
      'beforeUnmount',
      'OpeningView',
      '离开序章视图，组件即将卸载，已清除箴言自动轮播 setInterval 定时器'
    );
  },

  template: `
    <section class="opening-view" aria-label="大明序章">
      <div class="opening-landscape" aria-hidden="true"></div>
      <div class="opening-center">
        <p class="opening-years"><span>1368</span><i class="year-line"></i><span>1644</span></p>
        <h1 class="opening-glyph-box">
          <span class="sr-only">大明</span>
          <svg class="ink-glyph" viewBox="0 0 2000 1000" aria-hidden="true">
            <use href="./assets/ink-glyphs.svg#ming" width="2000" height="1000" fill="url(#gold-foil)" />
          </svg>
        </h1>
        <p class="opening-lead">{{ siteSubtitle }}</p>
        <p class="opening-quote-ticker">{{ currentQuote }}</p>

        <div class="opening-actions">
          <button type="button" class="btn btn-gold btn-lg" @click="$emit('enter-stage')">
            步入金墨长卷（十六帝光效）→
          </button>
          <button type="button" class="btn btn-gold-outline btn-lg" @click="$emit('enter-collection')">
            打开典藏志（Vue 交互展示）
          </button>
        </div>
      </div>
    </section>
  `,
};
