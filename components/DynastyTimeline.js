/**
 * 276 年大明国运真实比例时间轴与十六帝胶囊切换条组件（components/DynastyTimeline.js）
 * ============================================================
 * 模块归属：赵政（视觉胶囊滑动）、陈子龙（276 年国祚比例换算）
 * 对应样式：css/stage.css
 * 组件通信：
 *   - props 接收 `emperors`（16 帝有序列表）与 `activeIndex`（当前激活下标）；
 *   - $emit 向上回传 `select-emperor(idx)` 与 `step-emperor(delta)`。
 * ============================================================
 */

import { MING_START_YEAR, MING_TOTAL_SPAN } from '../data/ming-items.js';

export default {
  name: 'DynastyTimeline',

  props: {
    emperors: { type: Array, required: true },
    activeIndex: { type: Number, required: true },
  },

  emits: ['select-emperor', 'step-emperor'],

  data() {
    return {
      pillStyle: { opacity: 0, width: '0px', transform: 'translate3d(0, 0, 0)' },
      _resizeHandler: null,
      _lastIndex: this.activeIndex,
    };
  },

  computed: {
    currentEmperor() {
      if (!this.emperors.length) return null;
      const safe = Math.max(0, Math.min(this.activeIndex, this.emperors.length - 1));
      return this.emperors[safe];
    },

    timelineTicks() {
      const years = [1368, 1435, 1505, 1572, 1644];
      return years.map(y => ({
        year: y,
        left: Math.max(0, Math.min(100, ((y - MING_START_YEAR) / MING_TOTAL_SPAN) * 100)),
      }));
    },

    timelineBaseSegments() {
      const segs = [];
      this.emperors.forEach((emp, idx) => {
        const spans = emp.timelineSpans || [[emp.startYear || 1368, emp.endYear || 1369]];
        spans.forEach(([s, e], sIdx) => {
          const left = Math.max(0, ((s - MING_START_YEAR) / MING_TOTAL_SPAN) * 100);
          const rawWidth = ((e - s) / MING_TOTAL_SPAN) * 100;
          const width = Math.max(0.42, rawWidth);
          segs.push({
            key: `${emp.id}-${sIdx}`,
            empIdx: idx,
            title: `${emp.shortEra}（${emp.personalName} · ${emp.reignKpi ? emp.reignKpi.value + emp.reignKpi.unit : emp.yearsRange}）`,
            left,
            width: Math.min(100 - left, width),
            isCurrent: idx === this.activeIndex,
          });
        });
      });
      return segs;
    },

    currentTimelineSpans() {
      const emp = this.currentEmperor;
      if (!emp) return [];
      const spans = emp.timelineSpans || [[emp.startYear || 1368, emp.endYear || 1369]];
      return spans.map(([s, e], idx) => {
        const left = Math.max(0, ((s - MING_START_YEAR) / MING_TOTAL_SPAN) * 100);
        const rawWidth = ((e - s) / MING_TOTAL_SPAN) * 100;
        const width = Math.max(0.55, rawWidth);
        return {
          key: `${emp.id}-hi-${idx}`,
          left,
          width: Math.min(100 - left, width),
          isBrief: rawWidth < 0.7,
        };
      });
    },

    currentReignPercent() {
      const emp = this.currentEmperor;
      if (!emp) return '0.0';
      if (emp.eraSymbol === 'taichang') return '0.03';
      const spans = emp.timelineSpans || [];
      const total = spans.reduce((acc, [s, e]) => acc + Math.max(0, e - s), 0);
      const pct = (total / MING_TOTAL_SPAN) * 100;
      return pct < 1 ? pct.toFixed(2) : pct.toFixed(1);
    },
  },

  watch: {
    activeIndex() {
      this.$nextTick(() => this.updateSlidingPill(true));
    },
    emperors() {
      this.$nextTick(() => this.updateSlidingPill(false));
    },
  },

  methods: {
    updateSlidingPill(scrollCenter) {
      const list = this.$refs.empPills;
      if (!list) return;
      const activeBtn = list.querySelector('.emp-pill.is-current');
      if (!activeBtn) return;
      this.pillStyle = {
        opacity: 1,
        width: `${activeBtn.offsetWidth}px`,
        transform: `translate3d(${activeBtn.offsetLeft}px, 0, 0)`,
      };
      if (scrollCenter && typeof activeBtn.scrollIntoView === 'function') {
        activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      }
    },

    getDebugSnapshot() {
      return {
        pillStyle: { ...this.pillStyle },
        reignPercent: this.currentReignPercent,
        timelineSpanCount: this.currentTimelineSpans.length,
        timelineSpans: this.currentTimelineSpans.map(s => ({ ...s })),
      };
    },
  },

  created() {
    this.$writeLog('created', 'DynastyTimeline', '276 年大明国运时间轴组件实例已创建');
  },

  mounted() {
    this._resizeHandler = () => this.updateSlidingPill(false);
    this.$nextTick(this._resizeHandler);
    window.addEventListener('resize', this._resizeHandler);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(this._resizeHandler);
    }
    this.$writeLog(
      'mounted',
      'DynastyTimeline',
      `时间轴刻度条渲染完成（共 ${this.emperors.length} 帝，当前国祚占比 ${this.currentReignPercent}%）`
    );
  },

  updated() {
    if (this.activeIndex !== this._lastIndex) {
      const emp = this.currentEmperor;
      this.$writeLog(
        'updated',
        'DynastyTimeline',
        `时间轴高亮区间已滑移至「${emp ? emp.shortEra : ''}」（占国祚 ${this.currentReignPercent}%）`
      );
      this._lastIndex = this.activeIndex;
    }
  },

  beforeUnmount() {
    if (this._resizeHandler) {
      window.removeEventListener('resize', this._resizeHandler);
    }
    this.$writeLog('beforeUnmount', 'DynastyTimeline', '276 年国运时间轴组件卸载，已移除窗口尺寸监听');
  },

  template: `
    <div class="stage-rail">
      <!-- 276 年大明国运真实比例时间轴（1368–1644） -->
      <div class="dynasty-timeline" aria-label="276年大明国运时间轴">
        <div class="container timeline-inner">
          <span class="timeline-bound timeline-bound-start">1368</span>

          <div class="timeline-track">
            <button
              v-for="seg in timelineBaseSegments"
              :key="seg.key"
              type="button"
              class="timeline-seg"
              :class="{ 'is-current': seg.isCurrent }"
              :style="{ left: seg.left + '%', width: seg.width + '%' }"
              :title="seg.title"
              @click="$emit('select-emperor', seg.empIdx)"
              :aria-label="'跳转至' + seg.title"
            ></button>

            <span
              v-for="tick in timelineTicks"
              :key="tick.year"
              class="timeline-tick"
              :style="{ left: tick.left + '%' }"
              aria-hidden="true"
            ></span>

            <span
              v-for="hi in currentTimelineSpans"
              :key="hi.key"
              class="timeline-active-span"
              :class="{ 'is-brief': hi.isBrief }"
              :style="{ left: hi.left + '%', width: hi.width + '%' }"
              aria-hidden="true"
            >
              <i class="timeline-glow-dot"></i>
            </span>
          </div>

          <span class="timeline-bound timeline-bound-end">1644</span>
          <span class="timeline-meta" v-if="currentEmperor && currentEmperor.reignKpi">
            {{ currentEmperor.shortEra }} ·
            <strong>{{ currentEmperor.reignKpi.value }}{{ currentEmperor.reignKpi.unit }}</strong>
            <em>占国祚 {{ currentReignPercent }}%</em>
          </span>
        </div>
      </div>

      <div class="container stage-rail-inner">
        <button
          type="button"
          class="rail-step-btn"
          :disabled="activeIndex === 0"
          @click="$emit('step-emperor', -1)"
        >
          ← 上一帝
        </button>

        <div class="emperor-pills" ref="empPills" role="tablist" aria-label="十六帝快速切换">
          <span class="sliding-pill emp-sliding-pill" :style="pillStyle" aria-hidden="true"></span>
          <button
            v-for="(emp, idx) in emperors"
            :key="emp.id"
            type="button"
            class="emp-pill"
            :class="{
              'is-current': idx === activeIndex,
              'is-collected': emp.isCollected
            }"
            @click="$emit('select-emperor', idx)"
            :title="emp.title + '（' + emp.era + '）'"
          >
            <span class="emp-pill-num">{{ String(emp.emperorOrder).padStart(2, '0') }}</span>
            <span class="emp-pill-era">{{ emp.shortEra }}</span>
          </button>
        </div>

        <button
          type="button"
          class="rail-step-btn"
          :disabled="activeIndex >= emperors.length - 1"
          @click="$emit('step-emperor', 1)"
        >
          下一帝 →
        </button>
      </div>
    </div>
  `,
};
