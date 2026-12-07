/**
 * 金墨长卷十六帝主舞台组件（components/EmperorStage.js）
 * ============================================================
 * 模块归属：赵政（视觉/3D 视差/崇祯 SVG）、陈子龙（年份仪表/自动巡礼定时器与卸载清理）
 * 对应样式：css/stage.css
 * 组件职责与生命周期亮点：
 *   - 渲染五层黑金山河光效、年号水印、左侧阶梯文案、右侧御容/崇祯专属 SVG 剪影，并组合 DynastyTimeline；
 *   - 支持鼠标滚轮/触控板防抖切章，以及「⏱ 自动巡礼（setInterval 4.5s 自动轮播）」功能；
 *   - 在 beforeUnmount 钩子中严格清除 autoPlayTimer / yearRafId 与滚轮监听并写入本地日志，
 *     杜绝离开长卷后定时器继续在后台运行或反复进入叠加（对应任务书 2 生命周期清理规范）。
 * ============================================================
 */

import DynastyTimeline from './DynastyTimeline.js';

export default {
  name: 'EmperorStage',

  components: {
    DynastyTimeline,
  },

  props: {
    emperors: { type: Array, required: true },
    activeIndex: { type: Number, required: true },
    modalOpen: { type: Boolean, default: false },
  },

  emits: [
    'select-emperor',
    'step-emperor',
    'toggle-collect',
    'open-detail',
    'enter-collection',
  ],

  data() {
    const initEmp = this.emperors[this.activeIndex] || this.emperors[0] || {};
    return {
      displayStartYear: initEmp.startYear || 1368,
      displayEndYear: initEmp.endYear || 1398,
      displaySecondStart: initEmp.secondStartYear || 1457,
      displaySecondEnd: initEmp.secondEndYear || 1464,
      yearRafId: 0,

      // 自动巡礼轮播定时器（setInterval，用于自动翻阅十六帝并在 beforeUnmount 安全清理）
      autoPlaying: false,
      autoPlayTimer: null,

      // 滚轮/触控板防抖状态
      wheelAccum: 0,
      wheelLastTime: 0,
      wheelCooldownUntil: 0,
      _wheelHandler: null,
      _lastEmperorId: initEmp.id || null,
    };
  },

  computed: {
    currentEmperor() {
      if (!this.emperors.length) return null;
      const safe = Math.max(0, Math.min(this.activeIndex, this.emperors.length - 1));
      return this.emperors[safe];
    },

    currentFxProfile() {
      if (!this.currentEmperor || !window.MingGoldFX) return null;
      return window.MingGoldFX.getProfile(this.currentEmperor.eraSymbol);
    },

    stageAtmosphereStyle() {
      return this.currentFxProfile ? this.currentFxProfile.cssVars : {};
    },
  },

  watch: {
    currentEmperor(nextEmp) {
      if (!nextEmp) return;
      this.animateYearsTo(nextEmp);
    },
  },

  methods: {
    animateYearsTo(emp) {
      if (!emp) return;
      const targetStart = emp.startYear || 1368;
      const targetEnd = emp.endYear || targetStart;
      const targetSecStart = emp.secondStartYear || targetStart;
      const targetSecEnd = emp.secondEndYear || targetEnd;

      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (this.yearRafId) cancelAnimationFrame(this.yearRafId);
      if (reduced) {
        this.displayStartYear = targetStart;
        this.displayEndYear = targetEnd;
        this.displaySecondStart = targetSecStart;
        this.displaySecondEnd = targetSecEnd;
        return;
      }

      const fromStart = this.displayStartYear;
      const fromEnd = this.displayEndYear;
      const fromSecStart = this.displaySecondStart || fromStart;
      const fromSecEnd = this.displaySecondEnd || fromEnd;
      const t0 = performance.now();
      const duration = 520;

      const tick = now => {
        const p = Math.min(1, (now - t0) / duration);
        const ease = 1 - Math.pow(1 - p, 4);
        this.displayStartYear = Math.round(fromStart + (targetStart - fromStart) * ease);
        this.displayEndYear = Math.round(fromEnd + (targetEnd - fromEnd) * ease);
        if (emp.secondStartYear) {
          this.displaySecondStart = Math.round(fromSecStart + (targetSecStart - fromSecStart) * ease);
          this.displaySecondEnd = Math.round(fromSecEnd + (targetSecEnd - fromSecEnd) * ease);
        }
        if (p < 1) {
          this.yearRafId = requestAnimationFrame(tick);
        } else {
          this.displayStartYear = targetStart;
          this.displayEndYear = targetEnd;
          this.displaySecondStart = targetSecStart;
          this.displaySecondEnd = targetSecEnd;
          this.yearRafId = 0;
        }
      };
      this.yearRafId = requestAnimationFrame(tick);
    },

    toggleAutoPlay() {
      if (this.autoPlaying) {
        this.stopAutoPlay(true);
      } else {
        this.autoPlaying = true;
        this.$writeLog('open', 'EmperorStage', '开启十六帝自动巡礼轮播，已创建 setInterval 定时器（4.5s/章）');
        this.autoPlayTimer = window.setInterval(() => {
          if (this.modalOpen || !this.emperors.length) return;
          const nextIdx = (this.activeIndex + 1) % this.emperors.length;
          this.$emit('select-emperor', nextIdx);
        }, 4500);
      }
    },

    stopAutoPlay(logManual = false) {
      if (this.autoPlayTimer !== null) {
        window.clearInterval(this.autoPlayTimer);
        this.autoPlayTimer = null;
      }
      if (this.autoPlaying && logManual) {
        this.$writeLog('updated', 'EmperorStage', '手动暂停十六帝自动巡礼，已清除 setInterval 轮播定时器');
      }
      this.autoPlaying = false;
    },

    handleStageWheel(event) {
      if (this.modalOpen) return;
      if (event.target && event.target.closest && event.target.closest('.emperor-pills')) return;

      const now = performance.now();
      if (now < this.wheelCooldownUntil) return;

      const dominant =
        Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(dominant) < 6) return;

      if (now - this.wheelLastTime > 160) {
        this.wheelAccum = 0;
      }
      this.wheelLastTime = now;
      this.wheelAccum += dominant;

      if (Math.abs(this.wheelAccum) >= 34) {
        const dir = this.wheelAccum > 0 ? 1 : -1;
        this.wheelAccum = 0;
        this.wheelCooldownUntil = now + 460;
        this.$emit('step-emperor', dir);
      }
    },

    getDebugSnapshot() {
      const tl = this.$refs.timelineRef ? this.$refs.timelineRef.getDebugSnapshot() : {};
      return {
        displayStartYear: this.displayStartYear,
        displayEndYear: this.displayEndYear,
        autoPlaying: this.autoPlaying,
        motif: this.currentFxProfile ? this.currentFxProfile.motif : null,
        ...tl,
      };
    },
  },

  created() {
    const emp = this.currentEmperor;
    this.$writeLog(
      'created',
      'EmperorStage',
      `金墨长卷舞台实例已创建，初始帝王为「${emp ? emp.title : ''}」`
    );
  },

  mounted() {
    this._wheelHandler = e => this.handleStageWheel(e);
    window.addEventListener('wheel', this._wheelHandler, { passive: true });
    const emp = this.currentEmperor;
    this.$writeLog(
      'open',
      'EmperorStage',
      `金墨长卷舞台已打开并完成首次渲染（当前第 ${emp ? emp.emperorOrder : 1} 帝「${emp ? emp.title : ''}」）`
    );
  },

  updated() {
    const emp = this.currentEmperor;
    if (emp && emp.id !== this._lastEmperorId) {
      const motif = this.currentFxProfile ? this.currentFxProfile.motif : '默认';
      this.$writeLog(
        'updated',
        'EmperorStage',
        `舞台已切换渲染第 ${String(emp.emperorOrder).padStart(2, '0')} 帝「${emp.title}」（专属气象：${motif}）`
      );
      this._lastEmperorId = emp.id;
    }
  },

  beforeUnmount() {
    const hadTimer = this.autoPlayTimer !== null;
    if (this.autoPlayTimer !== null) {
      window.clearInterval(this.autoPlayTimer);
      this.autoPlayTimer = null;
    }
    this.autoPlaying = false;
    if (this.yearRafId) {
      cancelAnimationFrame(this.yearRafId);
      this.yearRafId = 0;
    }
    if (this._wheelHandler) {
      window.removeEventListener('wheel', this._wheelHandler);
    }
    this.$writeLog(
      'beforeUnmount',
      'EmperorStage',
      hadTimer
        ? '离开金墨长卷，组件即将卸载，已清除自动巡礼 setInterval 定时器与滚轮监听'
        : '离开金墨长卷，组件即将卸载，已清理年份动画帧与滚轮事件监听'
    );
  },

  template: `
    <section
      class="stage-view"
      v-if="currentEmperor"
      :data-mood="currentEmperor.mood"
      :data-emperor="currentEmperor.eraSymbol"
      :style="stageAtmosphereStyle"
      aria-label="金墨长卷十六帝展台"
    >
      <!-- 五层预烘焙黑金山河光效背景 + 一帝一气象色温叠层 -->
      <div class="stage-landscape" aria-hidden="true">
        <img
          v-if="currentEmperor.mood === 'imperial'"
          class="bg-layer bg-skyline"
          src="./assets/yingtian-skyline.webp"
          alt=""
        />
        <img
          v-if="currentEmperor.mood !== 'imperial'"
          class="bg-layer bg-palace-far"
          src="./assets/palace-far.webp"
          alt=""
        />
        <img
          v-if="currentEmperor.mood !== 'imperial'"
          class="bg-layer bg-palace-mid"
          src="./assets/palace-mid.webp"
          alt=""
        />
        <img class="bg-layer bg-halo" src="./assets/portrait-halo.webp" alt="" />
        <div class="bg-halo-tint"></div>
        <img class="bg-layer bg-ridges" src="./assets/gold-point-ridges.webp" alt="" />
        <img
          v-if="currentEmperor.mood === 'jianwen'"
          class="bg-layer bg-palace-crack"
          src="./assets/palace-crack.webp"
          alt=""
        />
        <img class="bg-layer bg-mist" src="./assets/gold-haze.webp" alt="" />
        <img
          v-if="currentEmperor.mood !== 'imperial'"
          class="bg-layer bg-embers"
          src="./assets/palace-embers.webp"
          alt=""
        />
        <div class="bg-light-wrap">
          <img class="bg-layer bg-light" src="./assets/gold-volume-light.webp" alt="" />
        </div>
        <div class="bg-tint-wash"></div>
        <div class="bg-edge-crimson"></div>
        <div class="bg-vignette"></div>
      </div>

      <!-- 马善政楷书巨幅年号水印 -->
      <svg class="stage-watermark ink-glyph" viewBox="0 0 2000 1000" aria-hidden="true">
        <use
          :href="'./assets/ink-glyphs.svg#' + currentEmperor.eraSymbol"
          width="2000"
          height="1000"
          fill="currentColor"
        />
      </svg>

      <!-- 主体双栏：左文右像 -->
      <div class="container stage-content">
        <div class="stage-copy">
          <div class="stage-copy-inner" :key="currentEmperor.id">
            <div class="stage-rank-row">
              <p class="stage-rank">
                {{ String(currentEmperor.emperorOrder).padStart(2, '0') }} / 16 · {{ currentEmperor.templeName }}
              </p>
              <span class="stage-motif" v-if="currentFxProfile">{{ currentFxProfile.motif }}</span>
            </div>
            <h2 class="stage-name">{{ currentEmperor.personalName }}</h2>

            <div class="stage-era-row">
              <svg class="ink-glyph stage-era-glyph" viewBox="0 0 2000 1000" aria-hidden="true">
                <use
                  :href="'./assets/ink-glyphs.svg#' + currentEmperor.eraSymbol"
                  width="2000"
                  height="1000"
                  fill="url(#gold-foil)"
                />
              </svg>
              <template v-if="currentEmperor.secondaryEraSymbol">
                <span class="stage-era-sep">·</span>
                <svg class="ink-glyph stage-era-glyph" viewBox="0 0 2000 1000" aria-hidden="true">
                  <use
                    :href="'./assets/ink-glyphs.svg#' + currentEmperor.secondaryEraSymbol"
                    width="2000"
                    height="1000"
                    fill="url(#gold-foil)"
                  />
                </svg>
              </template>
              <span class="stage-years" aria-label="在位年份">
                <template v-if="currentEmperor.secondStartYear">
                  {{ displayStartYear }} — {{ displayEndYear }} · {{ displaySecondStart }} — {{ displaySecondEnd }}
                </template>
                <template v-else-if="currentEmperor.yearsSuffix">
                  {{ displayStartYear }}<span class="stage-years-note">{{ currentEmperor.yearsSuffix }}</span>
                </template>
                <template v-else>
                  {{ displayStartYear }} — {{ displayEndYear }}
                </template>
              </span>
            </div>

            <p class="stage-summary">{{ currentEmperor.summary }}</p>

            <ul class="stage-keywords" v-if="currentEmperor.keywords && currentEmperor.keywords.length">
              <li v-for="kw in currentEmperor.keywords" :key="kw">{{ kw }}</li>
            </ul>

            <div class="stage-actions">
              <button
                type="button"
                class="btn"
                :class="currentEmperor.isCollected ? 'btn-gold' : 'btn-gold-outline'"
                @click="$emit('toggle-collect', currentEmperor.id)"
                :title="currentEmperor.isCollected ? '点击取消典藏' : '点击收入典藏志'"
              >
                {{ currentEmperor.isCollected ? '★ 已收入典藏' : '☆ 收入典藏志' }}
              </button>
              <button type="button" class="btn btn-glass" @click="$emit('open-detail', currentEmperor)">
                ✦ Bento 考据详览
              </button>
              <button
                type="button"
                class="btn btn-ghost btn-autoplay"
                :class="{ 'is-playing': autoPlaying }"
                @click="toggleAutoPlay"
                title="开启自动轮播巡礼（离开视图时在 beforeUnmount 自动清除定时器）"
              >
                {{ autoPlaying ? '⏸ 巡礼中' : '▶ 自动巡礼' }}
              </button>
              <button type="button" class="btn btn-ghost" @click="$emit('enter-collection')">
                典藏志 →
              </button>
            </div>
          </div>
        </div>

        <div class="stage-portrait-box">
          <figure class="stage-portrait-inner" :key="currentEmperor.id">
            <!-- 崇祯（16）专属纯 SVG 悲壮残局剪影 -->
            <svg
              v-if="currentEmperor.eraSymbol === 'chongzhen'"
              class="stage-portrait-img chongzhen-svg"
              viewBox="0 0 880 964"
              role="img"
              aria-label="明思宗崇祯帝无传世御容：倾落冠冕、残破裂座与煤山枯枝剪影"
            >
              <defs>
                <linearGradient id="cz-line" x1="0" y1="0.08" x2="0.2" y2="1">
                  <stop offset="0%" stop-color="#e4c686" />
                  <stop offset="46%" stop-color="#b57a4a" />
                  <stop offset="82%" stop-color="#8c2e24" />
                  <stop offset="100%" stop-color="#4e1612" stop-opacity="0.25" />
                </linearGradient>
                <linearGradient id="cz-crack" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stop-color="#f2c482" stop-opacity="0.95" />
                  <stop offset="52%" stop-color="#b83b2c" stop-opacity="0.92" />
                  <stop offset="100%" stop-color="#691a14" stop-opacity="0.3" />
                </linearGradient>
                <linearGradient id="cz-branch" x1="0" y1="1" x2="1" y2="0">
                  <stop offset="0%" stop-color="#6e221b" stop-opacity="0.18" />
                  <stop offset="45%" stop-color="#a8553a" stop-opacity="0.58" />
                  <stop offset="100%" stop-color="#d8ba7c" stop-opacity="0.46" />
                </linearGradient>
                <linearGradient id="cz-fade" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stop-color="#ffffff" stop-opacity="1" />
                  <stop offset="78%" stop-color="#ffffff" stop-opacity="0.95" />
                  <stop offset="98%" stop-color="#ffffff" stop-opacity="0" />
                </linearGradient>
                <mask id="cz-bottom-mask">
                  <rect width="880" height="964" fill="url(#cz-fade)" />
                </mask>
              </defs>

              <g mask="url(#cz-bottom-mask)">
                <path
                  d="M 85 835 Q 250 755 445 776 Q 635 796 815 734 L 835 890 L 65 890 Z"
                  fill="rgba(16, 10, 8, 0.72)"
                  stroke="rgba(166, 78, 56, 0.34)"
                  stroke-width="1.2"
                />
                <g fill="none" stroke="url(#cz-branch)" stroke-linecap="round">
                  <path d="M 762 848 Q 730 700 714 554 Q 704 456 646 374 Q 608 322 544 294" stroke-width="4.2" />
                  <path d="M 698 482 Q 748 426 792 388" stroke-width="2.4" />
                  <path d="M 744 430 Q 768 400 784 358" stroke-width="1.3" />
                  <path d="M 656 388 Q 618 352 574 344" stroke-width="1.9" />
                  <path d="M 622 344 Q 632 296 664 260" stroke-width="1.4" />
                  <path d="M 594 318 Q 554 278 512 270" stroke-width="1.2" />
                </g>

                <polygon points="150,435 288,435 288,815 150,815" fill="rgba(11, 7, 6, 0.94)" stroke="url(#cz-line)" stroke-width="1.5" />
                <polygon points="168,454 272,454 272,796 168,796" fill="none" stroke="rgba(182, 114, 72, 0.35)" stroke-width="0.9" />
                <polygon
                  points="296,374 426,374 446,396 468,374 584,374 584,815 296,815"
                  fill="rgba(10, 7, 6, 0.96)"
                  stroke="url(#cz-line)"
                  stroke-width="1.7"
                />
                <polygon points="314,394 566,394 566,796 314,796" fill="none" stroke="rgba(176, 98, 62, 0.34)" stroke-width="0.9" />
                <polygon
                  points="592,435 696,435 730,478 730,815 592,815"
                  fill="rgba(11, 7, 6, 0.94)"
                  stroke="url(#cz-line)"
                  stroke-width="1.5"
                />
                <polyline points="334,374 378,350 426,342 444,358" fill="none" stroke="url(#cz-line)" stroke-width="1.6" />
                <polyline points="466,356 504,350 546,374" fill="none" stroke="url(#cz-line)" stroke-width="1.4" />

                <polygon points="274,462 606,462 624,668 256,668" fill="rgba(9, 6, 5, 0.97)" stroke="url(#cz-line)" stroke-width="1.8" />
                <polygon points="298,484 582,484 596,648 284,648" fill="none" stroke="rgba(168, 88, 56, 0.42)" stroke-width="1.0" />
                <polygon points="266,526 196,546 180,678 258,678" fill="rgba(10, 7, 6, 0.96)" stroke="url(#cz-line)" stroke-width="1.6" />
                <polygon points="614,526 684,546 700,678 622,678" fill="rgba(10, 7, 6, 0.96)" stroke="url(#cz-line)" stroke-width="1.6" />
                <polygon points="165,668 715,668 740,776 140,776" fill="rgba(10, 7, 6, 0.97)" stroke="url(#cz-line)" stroke-width="1.9" />
                <line x1="158" y1="694" x2="722" y2="694" stroke="rgba(182, 92, 62, 0.52)" stroke-width="1.1" />
                <line x1="148" y1="730" x2="732" y2="730" stroke="rgba(156, 62, 46, 0.42)" stroke-width="1.0" />
                <polygon points="272,794 608,794 628,864 252,864" fill="rgba(10, 7, 6, 0.95)" stroke="url(#cz-line)" stroke-width="1.4" />

                <g fill="none" stroke="url(#cz-crack)" stroke-linecap="round">
                  <path d="M 446 396 L 424 442 L 452 486 L 414 552 L 434 612 L 398 666" stroke-width="2.1" />
                  <path d="M 452 486 L 494 522 L 516 574" stroke-width="1.3" />
                  <path d="M 414 552 L 368 588" stroke-width="1.1" />
                  <path d="M 696 435 L 664 476 L 682 518" stroke-width="1.4" />
                </g>

                <g transform="translate(418, 258) rotate(-15)">
                  <polygon points="-72,-12 -102,-104 -78,-112 -48,-32" fill="rgba(10, 7, 6, 0.96)" stroke="url(#cz-line)" stroke-width="1.7" />
                  <polygon points="72,-12 102,-104 78,-112 48,-32" fill="rgba(10, 7, 6, 0.96)" stroke="url(#cz-line)" stroke-width="1.7" />
                  <path d="M -96 22 L -92 -6 A 92 78 0 0 1 92 -6 L 96 22 Z" fill="rgba(9, 6, 5, 0.98)" stroke="url(#cz-line)" stroke-width="2.1" />
                  <line x1="-94" y1="8" x2="94" y2="8" stroke="rgba(216, 152, 86, 0.78)" stroke-width="1.2" />
                  <line x1="-95" y1="22" x2="95" y2="22" stroke="#e4c686" stroke-width="1.8" />
                  <path d="M 24 -70 L 14 -38 L 28 -10" fill="none" stroke="url(#cz-crack)" stroke-width="1.3" />
                </g>
              </g>
            </svg>

            <img
              v-else
              class="stage-portrait-img"
              :src="currentEmperor.image"
              :alt="currentEmperor.title"
            />
            <img
              class="stage-ground-mist"
              src="./assets/hongwu-ground-mist.webp"
              alt=""
              aria-hidden="true"
            />
            <figcaption class="stage-signature" aria-hidden="true">
              {{ currentEmperor.personalName }}
            </figcaption>
          </figure>
        </div>
      </div>

      <!-- 组合子组件：276 年大明国运时间轴 + 十六帝滑动胶囊切换条 -->
      <dynasty-timeline
        ref="timelineRef"
        :emperors="emperors"
        :active-index="activeIndex"
        @select-emperor="$emit('select-emperor', $event)"
        @step-emperor="$emit('step-emperor', $event)"
      ></dynasty-timeline>
    </section>
  `,
};
