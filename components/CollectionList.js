/**
 * 大明典藏卡片列表与空状态组件（components/CollectionList.js）
 * ============================================================
 * 模块归属：陈子龙 负责维护
 * 对应样式：css/collection.css
 * 对应要求：任务书必做功能 2（v-for 列表渲染）与功能 3（v-if / v-else 空状态提示）
 * ============================================================
 */

import CollectionCard from './CollectionCard.js';

export default {
  name: 'CollectionList',

  components: {
    CollectionCard,
  },

  props: {
    items: { type: Array, required: true },
    totalCount: { type: Number, required: true },
    selectedIds: { type: Array, required: true },
  },

  emits: [
    'toggle-collect',
    'toggle-check',
    'jump-stage',
    'open-detail',
    'remove-item',
    'reset-default',
    'reset-filters',
  ],

  data() {
    return {
      _lastLen: this.items.length,
    };
  },

  created() {
    this.$writeLog('created', 'CollectionList', '典藏列表容器组件实例已创建');
  },

  mounted() {
    this.$writeLog(
      'mounted',
      'CollectionList',
      `典藏列表首次渲染完成，当前共展示 ${this.items.length} 条藏卷数据`
    );
  },

  updated() {
    if (this.items.length !== this._lastLen) {
      this.$writeLog(
        'updated',
        'CollectionList',
        this.items.length === 0
          ? '列表当前可展示数据变为 0 条，已触发 v-else「卷帙空缺」空状态渲染'
          : `藏卷列表视图已更新，展示数量由 ${this._lastLen} 条变为 ${this.items.length} 条`
      );
      this._lastLen = this.items.length;
    }
  },

  beforeUnmount() {
    this.$writeLog('beforeUnmount', 'CollectionList', '离开典藏志视图，典藏列表组件即将卸载');
  },

  template: `
    <section class="gallery-section" aria-label="大明典藏列表">
      <div class="card-grid" v-if="items.length > 0">
        <collection-card
          v-for="(item, index) in items"
          :key="item.id"
          :item="item"
          :index="index"
          :is-checked="selectedIds.includes(item.id)"
          @toggle-collect="$emit('toggle-collect', $event)"
          @toggle-check="$emit('toggle-check', $event)"
          @jump-stage="$emit('jump-stage', $event)"
          @open-detail="$emit('open-detail', $event)"
          @remove-item="$emit('remove-item', $event)"
        ></collection-card>
      </div>

      <!-- 无数据时显示空状态面板（v-else） -->
      <div class="empty-state" v-else>
        <p class="empty-kicker">卷帙空缺</p>
        <h3 class="empty-title" v-if="totalCount === 0">当前藏卷列表为空，暂无数据</h3>
        <h3 class="empty-title" v-else>当前筛选条件下暂无匹配的大明藏卷</h3>
        <p class="empty-desc">
          可在上方输入框新增大明兴趣条目，或点击下方按钮重置筛选与示例藏卷。
        </p>
        <div class="empty-actions">
          <button
            type="button"
            class="btn btn-gold"
            v-if="totalCount === 0"
            @click="$emit('reset-default')"
          >
            载入默认 20 条大明藏卷
          </button>
          <button type="button" class="btn btn-gold" v-else @click="$emit('reset-filters')">
            查看全部藏卷
          </button>
        </div>
      </div>
    </section>
  `,
};
