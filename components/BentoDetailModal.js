/**
 * Apple Keynote 风格暗金玻璃 Bento Grid 考据详览弹窗组件（components/BentoDetailModal.js）
 * ============================================================
 * 模块归属：赵政（5 模块 Bento Grid 与镜面流光）、陈子龙（弹窗内切帝、滚动锁与生命周期日志）
 * 对应样式：css/modal.css
 * 组件职责与生命周期亮点：
 *   - 由根组件 v-if="activeItem" 控制条件挂载：
 *     打开弹窗 -> 触发 created -> mounted（记录 open 日志、锁定 body 背景滚动、启动三维进度条弹簧展开）；
 *     弹窗内切换上一帝/下一帝或切换典藏状态 -> 触发 updated 记录更新日志；
 *     关闭弹窗 -> 触发 beforeUnmount（解锁 body 背景滚动并写入卸载日志）。
 * ============================================================
 */

export default {
  name: 'BentoDetailModal',

  props: {
    item: { type: Object, required: true },
    currentView: { type: String, required: true },
    canPrevEmperor: { type: Boolean, default: false },
    canNextEmperor: { type: Boolean, default: false },
  },

  emits: ['close', 'toggle-collect', 'jump-stage', 'step-modal-emperor'],

  data() {
    return {
      barsReady: false,
      _raf1: 0,
      _raf2: 0,
      _lastItemId: this.item.id,
      _lastCollected: Boolean(this.item.isCollected),
    };
  },

  computed: {
    isBentoEmperor() {
      return Boolean(this.item && this.item.emperorOrder && this.item.reignKpi && this.item.metrics);
    },

    metricsList() {
      if (!this.isBentoEmperor) return [];
      const m = this.item.metrics;
      return [
        { key: 'governance', label: '文治制度', value: m.governance },
        { key: 'military', label: '武功疆域', value: m.military },
        { key: 'prosperity', label: '民生国力', value: m.prosperity },
      ];
    },
  },

  watch: {
    'item.id'() {
      this.triggerBarsSpring();
    },
  },

  methods: {
    triggerBarsSpring() {
      this.barsReady = false;
      if (this._raf1) cancelAnimationFrame(this._raf1);
      if (this._raf2) cancelAnimationFrame(this._raf2);
      this._raf1 = requestAnimationFrame(() => {
        this._raf2 = requestAnimationFrame(() => {
          this.barsReady = true;
        });
      });
    },

    handleSpecularMove(event) {
      const el = event.currentTarget;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      el.style.setProperty('--mx', `${(event.clientX - rect.left).toFixed(1)}px`);
      el.style.setProperty('--my', `${(event.clientY - rect.top).toFixed(1)}px`);
      el.classList.add('is-specular-hover');
    },

    handleSpecularLeave(event) {
      const el = event.currentTarget;
      if (!el) return;
      el.classList.remove('is-specular-hover');
    },
  },

  created() {
    this.$writeLog('created', 'BentoDetailModal', `考据详览弹窗实例已创建，目标条目：「${this.item.title}」`);
  },

  mounted() {
    document.body.style.overflow = 'hidden';
    this.triggerBarsSpring();
    this.$writeLog(
      'open',
      'BentoDetailModal',
      `已打开「${this.item.title}」${this.isBentoEmperor ? '5 模块 Bento Grid ' : ''}考据详览面板，并锁定底层页面滚动`
    );
  },

  updated() {
    if (this.item.id !== this._lastItemId) {
      this.$writeLog(
        'updated',
        'BentoDetailModal',
        `弹窗内连续翻阅切换至「${this.item.title}」，三维国运指标条已重新展开`
      );
      this._lastItemId = this.item.id;
      this._lastCollected = Boolean(this.item.isCollected);
    } else if (Boolean(this.item.isCollected) !== this._lastCollected) {
      this.$writeLog(
        'updated',
        'BentoDetailModal',
        `在详览弹窗内将「${this.item.title}」设为「${this.item.isCollected ? '已典藏' : '未典藏'}」`
      );
      this._lastCollected = Boolean(this.item.isCollected);
    }
  },

  beforeUnmount() {
    document.body.style.overflow = '';
    if (this._raf1) cancelAnimationFrame(this._raf1);
    if (this._raf2) cancelAnimationFrame(this._raf2);
    this.$writeLog(
      'beforeUnmount',
      'BentoDetailModal',
      `关闭「${this.item.title}」考据弹窗，组件已卸载并恢复底层页面滚动`
    );
  },

  template: `
    <div
      class="modal-backdrop"
      @click.self="$emit('close')"
      role="dialog"
      aria-modal="true"
      :aria-label="item.title + ' 考据详览'"
    >
      <div class="modal-card" :class="{ 'is-bento-modal': isBentoEmperor }">
        <div class="modal-head">
          <div class="modal-head-meta">
            <span class="card-cat">{{ item.category }}</span>
            <span class="modal-era">{{ item.era }}</span>
            <span class="modal-order-tag" v-if="item.emperorOrder">
              第 {{ String(item.emperorOrder).padStart(2, '0') }} / 16 帝
            </span>
          </div>

          <div class="modal-head-right">
            <template v-if="isBentoEmperor">
              <button
                type="button"
                class="modal-step-btn"
                :disabled="!canPrevEmperor"
                @click="$emit('step-modal-emperor', -1)"
                title="查看上一位皇帝考据"
              >
                ←<span> 上一帝</span>
              </button>
              <button
                type="button"
                class="modal-step-btn"
                :disabled="!canNextEmperor"
                @click="$emit('step-modal-emperor', 1)"
                title="查看下一位皇帝考据"
              >
                <span>下一帝 </span>→
              </button>
            </template>
            <button type="button" class="modal-close" @click="$emit('close')" aria-label="关闭详情">
              ×
            </button>
          </div>
        </div>

        <!-- 十六帝专属：5 模块暗金玻璃 Bento Grid 详览 -->
        <div class="bento-grid" v-if="isBentoEmperor">
          <section
            class="bento-card bento-hero specular-surface"
            @pointermove="handleSpecularMove"
            @pointerleave="handleSpecularLeave"
          >
            <div class="bento-hero-media">
              <svg
                v-if="item.eraSymbol === 'chongzhen'"
                class="bento-mini-chongzhen"
                viewBox="0 0 260 280"
                aria-label="崇祯倾落翼善冠与残座剪影"
              >
                <defs>
                  <linearGradient id="bento-cz-line" x1="0" y1="0" x2="0.2" y2="1">
                    <stop offset="0%" stop-color="#e8ca8a" />
                    <stop offset="55%" stop-color="#b46e44" />
                    <stop offset="100%" stop-color="#80261e" />
                  </linearGradient>
                </defs>
                <g transform="translate(126, 86) rotate(-14)">
                  <polygon points="-28,-6 -40,-42 -30,-45 -18,-12" fill="rgba(10,7,6,0.94)" stroke="url(#bento-cz-line)" stroke-width="1.5" />
                  <polygon points="28,-6 40,-42 30,-45 18,-12" fill="rgba(10,7,6,0.94)" stroke="url(#bento-cz-line)" stroke-width="1.5" />
                  <path d="M -38 10 L -36 -4 A 36 30 0 0 1 36 -4 L 38 10 Z" fill="rgba(10,7,6,0.96)" stroke="url(#bento-cz-line)" stroke-width="1.8" />
                  <line x1="-37" y1="10" x2="37" y2="10" stroke="#e8ca8a" stroke-width="1.5" />
                </g>
                <polygon points="48,142 212,142 222,238 38,238" fill="rgba(10,7,6,0.95)" stroke="url(#bento-cz-line)" stroke-width="1.6" />
                <path d="M 132 142 L 122 170 L 138 194 L 116 236" fill="none" stroke="#c84c38" stroke-width="1.8" stroke-linecap="round" />
                <path d="M 218 242 Q 204 176 186 124 Q 174 96 154 84" fill="none" stroke="rgba(182,102,68,0.62)" stroke-width="2" stroke-linecap="round" />
              </svg>
              <img v-else-if="item.image" :src="item.image" :alt="item.title" />
            </div>

            <div class="bento-hero-main">
              <p class="bento-kicker">{{ item.templeName }} · {{ item.yearsRange }}</p>
              <h3 class="bento-hero-title">{{ item.personalName }}</h3>
              <p class="bento-hero-verdict">{{ item.summary }}</p>
              <div class="bento-hero-tags" v-if="item.keywords && item.keywords.length">
                <span v-for="kw in item.keywords" :key="kw" class="bento-tag">{{ kw }}</span>
              </div>
            </div>

            <div class="bento-kpi-box">
              <span class="bento-kpi-label">在位时长</span>
              <div class="bento-kpi-num-row">
                <span class="bento-kpi-num">{{ item.reignKpi.value }}</span>
                <span class="bento-kpi-unit">{{ item.reignKpi.unit }}</span>
              </div>
              <p class="bento-kpi-note">{{ item.reignKpi.note }}</p>
            </div>
          </section>

          <section
            class="bento-card bento-achievements specular-surface"
            @pointermove="handleSpecularMove"
            @pointerleave="handleSpecularLeave"
          >
            <header class="bento-card-head">
              <span class="bento-label">核心政绩与历史转折</span>
              <span class="bento-sub-en">KEY MILESTONES</span>
            </header>
            <ol class="bento-milestone-list">
              <li v-for="ev in item.achievements" :key="ev.year + ev.title" class="bento-milestone">
                <span class="milestone-year">{{ ev.year }}</span>
                <div class="milestone-body">
                  <h4>{{ ev.title }}</h4>
                  <p>{{ ev.text }}</p>
                </div>
              </li>
            </ol>
            <p class="bento-inline-note" v-if="item.detail">
              <strong>史料考注：</strong>{{ item.detail }}
            </p>
          </section>

          <section
            class="bento-card bento-metrics specular-surface"
            @pointermove="handleSpecularMove"
            @pointerleave="handleSpecularLeave"
          >
            <header class="bento-card-head">
              <span class="bento-label">国运气象三维参考</span>
              <span class="bento-sub-en">DYNASTY INDEX</span>
            </header>

            <div class="metrics-bars">
              <div
                v-for="(metric, mIdx) in metricsList"
                :key="metric.key"
                class="metric-row"
              >
                <div class="metric-row-top">
                  <span class="metric-name">{{ metric.label }}</span>
                  <span class="metric-score">{{ metric.value }}<em>/100</em></span>
                </div>
                <div class="metric-track" role="progressbar" :aria-valuenow="metric.value" aria-valuemin="0" aria-valuemax="100">
                  <span class="metric-gridline" style="left: 25%"></span>
                  <span class="metric-gridline" style="left: 50%"></span>
                  <span class="metric-gridline" style="left: 75%"></span>
                  <div
                    class="metric-fill"
                    :style="{
                      transform: barsReady ? 'scaleX(' + (metric.value / 100) + ')' : 'scaleX(0)',
                      transitionDelay: (mIdx * 85) + 'ms'
                    }"
                  >
                    <span class="metric-fill-tip"></span>
                  </div>
                </div>
              </div>
            </div>

            <p class="metrics-footnote">{{ item.metrics.note }}</p>
          </section>

          <section
            class="bento-card bento-figures specular-surface"
            @pointermove="handleSpecularMove"
            @pointerleave="handleSpecularLeave"
          >
            <header class="bento-card-head">
              <span class="bento-label">名臣与时代人物</span>
              <span class="bento-sub-en">NOTABLE FIGURES</span>
            </header>
            <div class="figures-grid">
              <div v-for="fig in item.figures" :key="fig.name" class="figure-chip">
                <span class="figure-name">{{ fig.name }}</span>
                <span class="figure-role">{{ fig.role }}</span>
              </div>
            </div>
          </section>

          <section
            class="bento-card bento-world specular-surface"
            @pointermove="handleSpecularMove"
            @pointerleave="handleSpecularLeave"
          >
            <header class="bento-card-head">
              <span class="bento-label">同期世界坐标</span>
              <span class="bento-sub-en">GLOBAL CONTEXT</span>
            </header>
            <ul class="world-list">
              <li v-for="we in item.worldEvents" :key="we.year + we.region" class="world-item">
                <div class="world-item-meta">
                  <span class="world-year">{{ we.year }}</span>
                  <span class="world-region">{{ we.region }}</span>
                </div>
                <p class="world-text">{{ we.text }}</p>
              </li>
            </ul>
          </section>
        </div>

        <!-- 非帝王条目回退详情 -->
        <div class="modal-grid" :class="{ 'no-media': !item.image }" v-else>
          <div class="modal-media" v-if="item.image">
            <img :src="item.image" :alt="item.title" />
          </div>
          <div class="modal-info">
            <h3 class="modal-title">{{ item.title }}</h3>
            <p class="modal-summary">{{ item.summary }}</p>
            <div class="modal-note" v-if="item.detail">
              <h4>史料简注</h4>
              <p>{{ item.detail }}</p>
            </div>
          </div>
        </div>

        <div class="modal-foot">
          <p class="modal-source" v-if="item.source">出处参考：{{ item.source }}</p>
          <div class="modal-actions">
            <button type="button" class="btn btn-gold" @click="$emit('toggle-collect', item.id)">
              {{ item.isCollected ? '★ 已在典藏中（点击取消）' : '☆ 点击收入典藏' }}
            </button>
            <button
              v-if="item.emperorOrder && currentView !== 'stage'"
              type="button"
              class="btn btn-gold-outline"
              @click="$emit('jump-stage', item.id)"
            >
              在金墨长卷中赏析 →
            </button>
            <button type="button" class="btn btn-ghost" @click="$emit('close')">
              关闭
            </button>
          </div>
        </div>
      </div>
    </div>
  `,
};
