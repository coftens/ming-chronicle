/**
 * 根组件（components/App.js）
 * ============================================================
 * 模块归属：陈子龙（组长 · 单一数据源共享、父子组件通信编排）
 * 架构说明（对应任务书 2 新增功能一）：
 *   - 作为应用唯一根组件，持有公共状态 `items`、当前主视图 `currentView`、筛选条件与激活弹窗；
 *   - 遵循单向数据流规范：通过 `props` 向 NavBar / OpeningView / EmperorStage / AddItemForm /
 *     FilterBar / CollectionList / BentoDetailModal / LogPanel 传递数据；
 *   - 通过自定义事件（`$emit`）接收子组件操作并集中更新数据、同步 localStorage 与粒子引擎。
 * ============================================================
 */

import {
  CATEGORIES,
  cloneDefaultItems,
  loadInitialItems,
  saveItemsToStorage,
} from '../data/ming-items.js';
import { getLogs, exportLogsMarkdown } from '../utils/logger.js';

import NavBar from './NavBar.js';
import OpeningView from './OpeningView.js';
import EmperorStage from './EmperorStage.js';
import AddItemForm from './AddItemForm.js';
import FilterBar from './FilterBar.js';
import CollectionList from './CollectionList.js';
import BentoDetailModal from './BentoDetailModal.js';
import LogPanel from './LogPanel.js';

export default {
  name: 'App',

  components: {
    NavBar,
    OpeningView,
    EmperorStage,
    AddItemForm,
    FilterBar,
    CollectionList,
    BentoDetailModal,
    LogPanel,
  },

  data() {
    return {
      // 【答辩改字快捷区】修改此处即可实时更改全站标题与序章副标题
      siteTitle: '大明纪年',
      siteSubtitle: '十六位帝王，二百七十六年山河。',

      currentView: 'opening',
      activeEmperorIndex: 0,
      pendingEmperorIndex: 0,
      fxEnabled: true,
      logDrawerOpen: false,

      categories: CATEGORIES,
      items: loadInitialItems(),

      selectedCategory: '全部',
      onlyCollected: false,
      searchKeyword: '',
      selectedIds: [],

      activeItemId: null,
      _keydownHandler: null,
    };
  },

  computed: {
    emperorChapters() {
      return this.items
        .filter(item => typeof item.emperorOrder === 'number')
        .sort((a, b) => a.emperorOrder - b.emperorOrder);
    },

    currentEmperor() {
      if (!this.emperorChapters.length) return null;
      const safeIdx = Math.min(this.activeEmperorIndex, this.emperorChapters.length - 1);
      return this.emperorChapters[Math.max(0, safeIdx)];
    },

    activeItem() {
      if (this.activeItemId === null) return null;
      return this.items.find(item => item.id === this.activeItemId) || null;
    },

    activeModalEmpIdx() {
      if (!this.activeItem || !this.activeItem.emperorOrder) return -1;
      return this.emperorChapters.findIndex(e => e.id === this.activeItem.id);
    },

    totalCount() {
      return this.items.length;
    },

    collectedCount() {
      return this.items.filter(item => item.isCollected).length;
    },

    categoryCounts() {
      const map = {};
      this.categories.forEach(cat => {
        map[cat] = 0;
      });
      this.items.forEach(item => {
        if (map[item.category] !== undefined) map[item.category] += 1;
      });
      return map;
    },

    filteredList() {
      const kw = this.searchKeyword.toLowerCase();
      return this.items.filter(item => {
        const matchCategory =
          this.selectedCategory === '全部' || item.category === this.selectedCategory;
        const matchCollected = !this.onlyCollected || item.isCollected;
        const matchKeyword =
          !kw ||
          item.title.toLowerCase().includes(kw) ||
          item.era.toLowerCase().includes(kw) ||
          item.summary.toLowerCase().includes(kw);
        return matchCategory && matchCollected && matchKeyword;
      });
    },

    isAllSelected() {
      if (this.filteredList.length === 0) return false;
      return this.filteredList.every(item => this.selectedIds.includes(item.id));
    },
  },

  watch: {
    items: {
      deep: true,
      handler(newList) {
        saveItemsToStorage(newList);
      },
    },
  },

  methods: {
    syncFxState() {
      if (!window.MingGoldFX) return;
      const emperorKey = this.currentEmperor ? this.currentEmperor.eraSymbol : 'hongwu';
      window.MingGoldFX.setMode(this.currentView, emperorKey);
    },

    switchView(viewName) {
      if (viewName === this.currentView) return;
      if (viewName === 'stage' && this.emperorChapters.length === 0) {
        this.resetDefaultData();
      }
      const prevView = this.currentView;
      const direction = viewName === 'opening' ? -1 : 1;

      const applySwap = () => {
        this.currentView = viewName;
        this.activeItemId = null;
        this.logDrawerOpen = false;
        window.scrollTo({ top: 0 });
        this.$nextTick(() => this.syncFxState());
      };

      if (window.MingGoldFX && this.fxEnabled) {
        window.MingGoldFX.triggerTransition(applySwap, {
          reason: 'view-switch',
          direction,
          targetEmperorKey: this.currentEmperor ? this.currentEmperor.eraSymbol : 'hongwu',
          forceType: prevView === 'opening' && viewName === 'stage' ? 'candle-wipe' : undefined,
        });
      } else {
        applySwap();
      }
    },

    selectEmperor(index, forceType) {
      const maxIdx = this.emperorChapters.length - 1;
      if (maxIdx < 0) return;
      const safeIdx = Math.max(0, Math.min(maxIdx, index));
      if (safeIdx === this.pendingEmperorIndex && this.currentView === 'stage' && !forceType) return;

      const prevIdx = this.pendingEmperorIndex;
      const delta = safeIdx - prevIdx;
      const targetEmp = this.emperorChapters[safeIdx];
      this.pendingEmperorIndex = safeIdx;

      if (targetEmp && targetEmp.image) {
        const pre = new Image();
        pre.src = targetEmp.image;
      }

      const applySwap = () => {
        this.activeEmperorIndex = safeIdx;
        this.pendingEmperorIndex = safeIdx;
        this.currentView = 'stage';
        this.activeItemId = null;
        this.$nextTick(() => this.syncFxState());
      };

      if (window.MingGoldFX && this.fxEnabled) {
        window.MingGoldFX.triggerTransition(applySwap, {
          reason: Math.abs(delta) > 1 ? 'jump' : 'step',
          direction: delta >= 0 ? 1 : -1,
          targetEmperorKey: targetEmp ? targetEmp.eraSymbol : 'hongwu',
          forceType,
        });
      } else {
        applySwap();
      }
    },

    stepEmperor(delta) {
      this.selectEmperor(this.pendingEmperorIndex + delta);
    },

    jumpToEmperorStage(itemId) {
      const idx = this.emperorChapters.findIndex(emp => emp.id === itemId);
      if (idx === -1) return;
      this.selectEmperor(idx);
    },

    toggleFx() {
      this.fxEnabled = !this.fxEnabled;
      if (window.MingGoldFX) {
        window.MingGoldFX.setEnabled(this.fxEnabled);
      }
      this.$writeLog('updated', 'App', `背景粒子光效已${this.fxEnabled ? '开启' : '关闭'}`);
    },

    toggleLogDrawer() {
      if (this.currentView === 'collection') {
        this.logDrawerOpen = false;
        const el = document.querySelector('.lifecycle-panel');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      } else {
        this.logDrawerOpen = !this.logDrawerOpen;
      }
    },

    handleAddItem(payload) {
      const created = {
        id: Date.now(),
        title: payload.title,
        era: payload.era || '大明时期 · 1368–1644',
        category: payload.category || '帝王本纪',
        summary:
          payload.summary ||
          '由小组成员通过 AddItemForm 组件录入的大明藏卷，点击卡片即可切换典藏状态。',
        detail: '此条目通过 AddItemForm 子组件 $emit("add-item") 传回根组件并持久化至 localStorage。',
        source: '小组自定义录入',
        image: '',
        isCollected: false,
      };

      this.items.unshift(created);
      this.$writeLog('updated', 'App', `接收 AddItemForm 事件新增藏卷「${created.title}」（当前共 ${this.items.length} 条）`);

      if (this.selectedCategory !== '全部' && this.selectedCategory !== created.category) {
        this.selectedCategory = '全部';
      }
      if (this.onlyCollected) {
        this.onlyCollected = false;
      }
    },

    toggleCollect(id) {
      const target = this.items.find(item => item.id === id);
      if (!target) return;
      target.isCollected = !target.isCollected;
      if (this.currentView === 'stage') {
        this.$writeLog(
          'updated',
          'App',
          `在金墨长卷将「${target.title}」切换为「${target.isCollected ? '已典藏' : '未典藏'}」`
        );
      }
    },

    handleToggleCheck({ id, checked }) {
      if (checked) {
        if (!this.selectedIds.includes(id)) {
          this.selectedIds = [...this.selectedIds, id];
        }
      } else {
        this.selectedIds = this.selectedIds.filter(sid => sid !== id);
      }
    },

    handleToggleSelectAll(checked) {
      this.selectedIds = checked ? this.filteredList.map(item => item.id) : [];
    },

    removeItem(id) {
      const target = this.items.find(item => item.id === id);
      this.items = this.items.filter(item => item.id !== id);
      this.selectedIds = this.selectedIds.filter(sid => sid !== id);
      if (this.activeItemId === id) {
        this.activeItemId = null;
      }
      if (target) {
        this.$writeLog('updated', 'App', `已按唯一 id 移除藏卷「${target.title}」`);
      }
    },

    batchSetCollected(flag) {
      const count = this.selectedIds.length;
      if (count === 0) return;
      const idSet = new Set(this.selectedIds);
      this.items.forEach(item => {
        if (idSet.has(item.id)) item.isCollected = flag;
      });
      this.selectedIds = [];
      this.$writeLog('updated', 'App', `批量将 ${count} 项藏卷设为「${flag ? '已典藏' : '未典藏'}」`);
    },

    batchDelete() {
      const count = this.selectedIds.length;
      if (count === 0) return;
      const removeSet = new Set(this.selectedIds);
      this.items = this.items.filter(item => !removeSet.has(item.id));
      if (this.activeItemId !== null && removeSet.has(this.activeItemId)) {
        this.activeItemId = null;
      }
      this.selectedIds = [];
      this.$writeLog('updated', 'App', `批量移除了 ${count} 项勾选藏卷`);
    },

    openDetail(item) {
      if (!item) return;
      this.activeItemId = item.id;
    },

    closeDetail() {
      this.activeItemId = null;
    },

    stepModalEmperor(delta) {
      const idx = this.activeModalEmpIdx;
      if (idx === -1) return;
      const nextIdx = Math.max(0, Math.min(this.emperorChapters.length - 1, idx + delta));
      const nextEmp = this.emperorChapters[nextIdx];
      if (!nextEmp || nextEmp.id === this.activeItemId) return;
      this.activeItemId = nextEmp.id;
      if (this.currentView === 'stage') {
        this.activeEmperorIndex = nextIdx;
        this.pendingEmperorIndex = nextIdx;
        this.$nextTick(() => this.syncFxState());
      }
    },

    resetFilters() {
      this.selectedCategory = '全部';
      this.onlyCollected = false;
      this.searchKeyword = '';
    },

    clearAllItems() {
      this.items = [];
      this.selectedIds = [];
      this.activeItemId = null;
      this.$writeLog('updated', 'App', '已清空全部藏卷，子组件 CollectionList 进入 v-else 空状态');
    },

    resetDefaultData() {
      this.items = cloneDefaultItems();
      this.selectedIds = [];
      this.activeEmperorIndex = 0;
      this.pendingEmperorIndex = 0;
      this.resetFilters();
      this.$writeLog('updated', 'App', '已恢复默认 20 条大明藏卷数据');
    },
  },

  created() {
    this.$writeLog(
      'created',
      'App',
      `根组件实例已创建，载入 ${this.items.length} 条大明藏卷（已典藏 ${this.collectedCount} 条）`
    );
  },

  mounted() {
    const ambientCanvas = document.getElementById('gold-fx-canvas');
    const transitionCanvas = document.getElementById('gold-fx-transition');
    if (window.MingGoldFX && ambientCanvas) {
      window.MingGoldFX.init(ambientCanvas, transitionCanvas);
      this.syncFxState();
    }
    this.$writeLog('mounted', 'App', '根组件与双画布粒子/空间视差引擎挂载完成');

    this._keydownHandler = event => {
      if (event.key === 'Escape') {
        if (this.activeItemId !== null) {
          this.closeDetail();
        } else if (this.logDrawerOpen) {
          this.logDrawerOpen = false;
        }
        return;
      }
      if (this.activeItemId !== null && this.activeModalEmpIdx !== -1) {
        if (event.key === 'ArrowRight') this.stepModalEmperor(1);
        else if (event.key === 'ArrowLeft') this.stepModalEmperor(-1);
        return;
      }
      if (this.currentView === 'stage' && this.activeItemId === null) {
        if (event.key === 'ArrowRight') this.stepEmperor(1);
        else if (event.key === 'ArrowLeft') this.stepEmperor(-1);
      }
    };
    window.addEventListener('keydown', this._keydownHandler);

    // 暴露自动化测试与课堂调试句柄
    window.__vueMingApp = {
      selectEmperor: (idx, forceType) => this.selectEmperor(idx, forceType),
      stepEmperor: delta => this.stepEmperor(delta),
      switchView: v => this.switchView(v),
      openDetailById: id => {
        const target = this.items.find(i => i.id === id);
        if (target) this.openDetail(target);
      },
      closeDetail: () => this.closeDetail(),
      toggleAutoPlay: () => {
        if (this.$refs.stageRef) this.$refs.stageRef.toggleAutoPlay();
      },
      getLogs: () => getLogs(),
      exportLogsMarkdown: () => exportLogsMarkdown(),
      getState: () => {
        const navPill = this.$refs.navRef ? { ...this.$refs.navRef.pillStyle } : {};
        const stageSnap = this.$refs.stageRef ? this.$refs.stageRef.getDebugSnapshot() : {};
        return {
          view: this.currentView,
          activeEmperorIndex: this.activeEmperorIndex,
          pendingEmperorIndex: this.pendingEmperorIndex,
          emperorKey: this.currentEmperor ? this.currentEmperor.eraSymbol : null,
          navPillStyle: navPill,
          empPillStyle: stageSnap.pillStyle || {},
          displayStartYear: stageSnap.displayStartYear || (this.currentEmperor ? this.currentEmperor.startYear : 1368),
          displayEndYear: stageSnap.displayEndYear || (this.currentEmperor ? this.currentEmperor.endYear : 1398),
          motif: stageSnap.motif || null,
          autoPlaying: Boolean(stageSnap.autoPlaying),
          reignPercent: stageSnap.reignPercent || '0',
          timelineSpanCount: stageSnap.timelineSpanCount || 0,
          timelineSpans: stageSnap.timelineSpans || [],
          modalOpen: Boolean(this.activeItem),
          isBentoEmperor: Boolean(this.activeItem && this.activeItem.emperorOrder && this.activeItem.reignKpi),
          logCount: getLogs().length,
          fx: window.MingGoldFX ? window.MingGoldFX.getDebugState() : null,
        };
      },
    };
  },

  beforeUnmount() {
    if (this._keydownHandler) {
      window.removeEventListener('keydown', this._keydownHandler);
    }
    this.$writeLog('beforeUnmount', 'App', '根组件即将卸载，已移除全局键盘事件监听');
  },

  template: `
    <div>
      <!-- 1. 顶部导航栏组件 -->
      <nav-bar
        ref="navRef"
        :site-title="siteTitle"
        :current-view="currentView"
        :collected-count="collectedCount"
        :fx-enabled="fxEnabled"
        :log-drawer-open="logDrawerOpen"
        @switch-view="switchView"
        @toggle-fx="toggleFx"
        @toggle-log-drawer="toggleLogDrawer"
      ></nav-bar>

      <!-- 2. 视图 A：序章组件（含 setInterval 箴言轮播与 beforeUnmount 清理） -->
      <opening-view
        v-if="currentView === 'opening'"
        :site-subtitle="siteSubtitle"
        @enter-stage="switchView('stage')"
        @enter-collection="switchView('collection')"
      ></opening-view>

      <!-- 3. 视图 B：金墨长卷十六帝主舞台组件（内部组合 DynastyTimeline 子组件） -->
      <emperor-stage
        v-else-if="currentView === 'stage'"
        ref="stageRef"
        :emperors="emperorChapters"
        :active-index="activeEmperorIndex"
        :modal-open="Boolean(activeItem)"
        @select-emperor="selectEmperor"
        @step-emperor="stepEmperor"
        @toggle-collect="toggleCollect"
        @open-detail="openDetail"
        @enter-collection="switchView('collection')"
      ></emperor-stage>

      <!-- 4. 视图 C：典藏志（由 AddItemForm + FilterBar + CollectionList + LogPanel 四大组件拼装） -->
      <main class="container collection-main" v-else>
        <section class="collection-banner">
          <div>
            <p class="banner-kicker">1368 — 1644 · 组件化架构与全生命周期监听</p>
            <h1 class="banner-title">大明兴趣典藏志</h1>
            <p class="banner-desc">
              按任务书 2 拆分为独立表单、筛选栏、列表、卡片与生命周期日志组件，严格通过 props 与 $emit 单向数据流通信。
            </p>
          </div>
          <div class="stats-bar" aria-label="藏卷统计">
            <div class="stat-item">
              <span class="stat-num">{{ totalCount }}</span>
              <span class="stat-label">全部藏卷</span>
            </div>
            <div class="stat-item is-gold">
              <span class="stat-num">{{ collectedCount }}</span>
              <span class="stat-label">已入典藏</span>
            </div>
            <div class="stat-item">
              <span class="stat-num">{{ filteredList.length }}</span>
              <span class="stat-label">当前显示</span>
            </div>
          </div>
        </section>

        <add-item-form
          :categories="categories"
          @add-item="handleAddItem"
        ></add-item-form>

        <filter-bar
          :categories="categories"
          :category-counts="categoryCounts"
          :total-count="totalCount"
          :filtered-count="filteredList.length"
          :selected-category="selectedCategory"
          :only-collected="onlyCollected"
          :search-keyword="searchKeyword"
          :is-all-selected="isAllSelected"
          :selected-count="selectedIds.length"
          @update:selected-category="selectedCategory = $event"
          @update:only-collected="onlyCollected = $event"
          @update:search-keyword="searchKeyword = $event"
          @toggle-select-all="handleToggleSelectAll"
          @reset-default="resetDefaultData"
          @clear-all="clearAllItems"
          @batch-set-collected="batchSetCollected"
          @batch-delete="batchDelete"
          @clear-selection="selectedIds = []"
        ></filter-bar>

        <collection-list
          :items="filteredList"
          :total-count="totalCount"
          :selected-ids="selectedIds"
          @toggle-collect="toggleCollect"
          @toggle-check="handleToggleCheck"
          @jump-stage="jumpToEmperorStage"
          @open-detail="openDetail"
          @remove-item="removeItem"
          @reset-default="resetDefaultData"
          @reset-filters="resetFilters"
        ></collection-list>

        <log-panel></log-panel>
      </main>

      <!-- 5. 任意视图可唤起的生命周期日志浮层抽屉 -->
      <div
        class="log-drawer-backdrop"
        v-if="logDrawerOpen && currentView !== 'collection'"
        @click.self="logDrawerOpen = false"
      >
        <div class="log-drawer-box">
          <log-panel :as-drawer="true" @close-drawer="logDrawerOpen = false"></log-panel>
        </div>
      </div>

      <!-- 6. Apple Keynote 风格 Bento Grid 考据详览弹窗组件（v-if 条件挂载） -->
      <bento-detail-modal
        v-if="activeItem"
        :item="activeItem"
        :current-view="currentView"
        :can-prev-emperor="activeModalEmpIdx > 0"
        :can-next-emperor="activeModalEmpIdx >= 0 && activeModalEmpIdx < emperorChapters.length - 1"
        @close="closeDetail"
        @toggle-collect="toggleCollect"
        @jump-stage="jumpToEmperorStage"
        @step-modal-emperor="stepModalEmperor"
      ></bento-detail-modal>
    </div>
  `,
};
