/**
 * 条件筛选与批量操作栏组件（components/FilterBar.js）
 * ============================================================
 * 模块归属：马炜翔（交互测试）、陈子龙（radio / checkbox 与批量通信逻辑）
 * 对应样式：css/collection.css
 * 对应要求：任务书必做功能 3（v-show 批量栏）与功能 4（radio 单选 + checkbox 复选筛选）
 * 组件通信：
 *   - 全部筛选状态由根组件 App 通过 props 传入（单向数据流）；
 *   - 用户切换单选框、复选框、检索词或点击批量按钮时，通过 $emit 回传给根组件统一更新。
 * ============================================================
 */

export default {
  name: 'FilterBar',

  props: {
    categories: { type: Array, required: true },
    categoryCounts: { type: Object, required: true },
    totalCount: { type: Number, required: true },
    filteredCount: { type: Number, required: true },
    selectedCategory: { type: String, required: true },
    onlyCollected: { type: Boolean, required: true },
    searchKeyword: { type: String, required: true },
    isAllSelected: { type: Boolean, required: true },
    selectedCount: { type: Number, required: true },
  },

  emits: [
    'update:selected-category',
    'update:only-collected',
    'update:search-keyword',
    'toggle-select-all',
    'reset-default',
    'clear-all',
    'batch-set-collected',
    'batch-delete',
    'clear-selection',
  ],

  data() {
    return {
      _lastCategory: this.selectedCategory,
      _lastOnlyCollected: this.onlyCollected,
    };
  },

  created() {
    this.$writeLog('created', 'FilterBar', '分类筛选与多选控制栏组件实例已创建');
  },

  mounted() {
    this.$writeLog('mounted', 'FilterBar', '筛选控制栏渲染完成（radio 分类单选 + checkbox 多选就绪）');
  },

  updated() {
    if (this.selectedCategory !== this._lastCategory) {
      this.$writeLog(
        'updated',
        'FilterBar',
        `radio 分类筛选切换为「${this.selectedCategory}」，匹配 ${this.filteredCount} 条数据`
      );
      this._lastCategory = this.selectedCategory;
    } else if (this.onlyCollected !== this._lastOnlyCollected) {
      this.$writeLog(
        'updated',
        'FilterBar',
        `checkbox「仅看已典藏」切换为${this.onlyCollected ? '开启' : '关闭'}，匹配 ${this.filteredCount} 条数据`
      );
      this._lastOnlyCollected = this.onlyCollected;
    }
  },

  beforeUnmount() {
    this.$writeLog('beforeUnmount', 'FilterBar', '分类筛选控制栏组件即将卸载');
  },

  template: `
    <div>
      <!-- 筛选与多选控制面板（radio 单选 + checkbox 复选） -->
      <section class="panel filter-panel" aria-label="分类筛选与多选控制">
        <div class="filter-row">
          <fieldset class="radio-group">
            <legend class="filter-label">分类筛选（radio）：</legend>
            <label class="radio-pill" :class="{ 'is-active': selectedCategory === '全部' }">
              <input
                type="radio"
                name="categoryFilter"
                value="全部"
                :checked="selectedCategory === '全部'"
                @change="$emit('update:selected-category', '全部')"
              />
              <span>全部（{{ totalCount }}）</span>
            </label>
            <label
              v-for="cat in categories"
              :key="cat"
              class="radio-pill"
              :class="{ 'is-active': selectedCategory === cat }"
            >
              <input
                type="radio"
                name="categoryFilter"
                :value="cat"
                :checked="selectedCategory === cat"
                @change="$emit('update:selected-category', cat)"
              />
              <span>{{ cat }}（{{ categoryCounts[cat] || 0 }}）</span>
            </label>
          </fieldset>

          <div class="search-box">
            <input
              type="search"
              :value="searchKeyword"
              @input="$emit('update:search-keyword', $event.target.value.trim())"
              placeholder="检索帝名、年号或关键词……"
              aria-label="检索藏卷"
            />
          </div>
        </div>

        <div class="filter-row filter-row-bottom">
          <div class="checkbox-controls">
            <label class="check-toggle">
              <input
                type="checkbox"
                :checked="onlyCollected"
                @change="$emit('update:only-collected', $event.target.checked)"
              />
              <span>仅看「已典藏」（checkbox 筛选）</span>
            </label>

            <label class="check-toggle" v-if="filteredCount > 0">
              <input
                type="checkbox"
                :checked="isAllSelected"
                @change="$emit('toggle-select-all', $event.target.checked)"
              />
              <span>全选当前 {{ filteredCount }} 项</span>
            </label>
          </div>

          <div class="quick-tools">
            <button type="button" class="btn btn-ghost" @click="$emit('reset-default')">
              恢复默认 20 条藏卷
            </button>
            <button
              type="button"
              class="btn btn-ghost"
              @click="$emit('clear-all')"
              :disabled="totalCount === 0"
            >
              清空列表（演示空状态）
            </button>
          </div>
        </div>
      </section>

      <!-- 批量操作工具条（v-show 条件显隐） -->
      <section
        class="batch-bar"
        style="margin-top: 20px"
        v-show="selectedCount > 0"
        aria-label="批量操作栏"
      >
        <span class="batch-info">
          已勾选 <strong>{{ selectedCount }}</strong> 项藏卷
        </span>
        <div class="batch-actions">
          <button type="button" class="btn btn-gold-outline" @click="$emit('batch-set-collected', true)">
            批量设为已典藏
          </button>
          <button type="button" class="btn btn-ghost" @click="$emit('batch-set-collected', false)">
            批量取消典藏
          </button>
          <button type="button" class="btn btn-ghost" @click="$emit('batch-delete')">
            批量移除
          </button>
          <button type="button" class="btn btn-text" @click="$emit('clear-selection')">
            取消勾选
          </button>
        </div>
      </section>
    </div>
  `,
};
