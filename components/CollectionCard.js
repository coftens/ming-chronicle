/**
 * 单张大明藏卷卡片组件（components/CollectionCard.js）
 * ============================================================
 * 模块归属：陈子龙（props/emit 与 updated 状态监听）、赵政（Apple Card 镜面流光边框）
 * 对应样式：css/collection.css
 * 组件职责与生命周期亮点：
 *   - 接收单条藏卷 `item`、`index`、`isChecked`，通过 $emit 向上通知收藏切换、勾选、跳舞台、详览与删除；
 *   - 在 updated() 生命周期钩子中精确对比前一次收藏状态，自动记录类似：
 *     `[updated] CollectionCard —— 第 01 张藏卷卡「明太祖 · 朱元璋」状态由"未典藏"变为"已典藏"`。
 * ============================================================
 */

export default {
  name: 'CollectionCard',

  props: {
    item: { type: Object, required: true },
    index: { type: Number, required: true },
    isChecked: { type: Boolean, default: false },
  },

  emits: [
    'toggle-collect',
    'toggle-check',
    'jump-stage',
    'open-detail',
    'remove-item',
  ],

  data() {
    return {
      _lastCollected: Boolean(this.item.isCollected),
    };
  },

  methods: {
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

  mounted() {
    // 对动态新增条目（时间戳 id > 1000）或首张代表卡记录卡片级 mounted，避免首屏 20 张卡重复刷屏
    if (this.item.id > 1000) {
      this.$writeLog(
        'mounted',
        'CollectionCard',
        `新录入藏卷卡「${this.item.title}」已挂载并渲染至列表首位`
      );
    } else if (this.index === 0) {
      this.$writeLog(
        'mounted',
        'CollectionCard',
        `首张藏卷卡「${this.item.title}」及同批卡片子组件挂载完成`
      );
    }
  },

  updated() {
    const nowCollected = Boolean(this.item.isCollected);
    if (nowCollected !== this._lastCollected) {
      const fromText = this._lastCollected ? '已典藏' : '未典藏';
      const toText = nowCollected ? '已典藏' : '未典藏';
      this.$writeLog(
        'updated',
        'CollectionCard',
        `第 ${String(this.index + 1).padStart(2, '0')} 张藏卷卡「${this.item.title}」典藏状态由"${fromText}"变为"${toText}"`
      );
      this._lastCollected = nowCollected;
    }
  },

  beforeUnmount() {
    if (this.item.id > 1000) {
      this.$writeLog('beforeUnmount', 'CollectionCard', `自定义藏卷卡「${this.item.title}」已卸载移除`);
    }
  },

  template: `
    <article
      class="ming-card specular-surface"
      :class="{
        'is-collected': item.isCollected,
        'is-checked': isChecked
      }"
      @click="$emit('toggle-collect', item.id)"
      @pointermove="handleSpecularMove"
      @pointerleave="handleSpecularLeave"
      title="点击卡片切换「未典藏 / 已典藏」状态"
    >
      <div class="card-top">
        <!-- @click.stop 阻断事件冒泡，避免勾选多选框时误触整卡收藏 -->
        <label class="card-checkbox" @click.stop>
          <input
            type="checkbox"
            :checked="isChecked"
            @change="$emit('toggle-check', { id: item.id, checked: $event.target.checked })"
          />
          <span class="card-index">{{ String(index + 1).padStart(2, '0') }}</span>
        </label>

        <span class="card-cat">{{ item.category }}</span>

        <span class="status-badge is-on" v-if="item.isCollected">★ 已典藏</span>
        <span class="status-badge is-off" v-else>☆ 未典藏</span>
      </div>

      <div class="card-media">
        <img v-if="item.image" :src="item.image" :alt="item.title" />
        <div v-else class="card-monogram" aria-hidden="true">
          <span class="monogram-char">{{ item.title.slice(0, 2) }}</span>
          <span class="monogram-sub">{{ item.category }}</span>
        </div>
      </div>

      <div class="card-body">
        <p class="card-era">{{ item.era }}</p>
        <h3 class="card-title">{{ item.title }}</h3>
        <p class="card-summary">{{ item.summary }}</p>
      </div>

      <div class="card-footer">
        <button
          type="button"
          class="card-action-btn"
          @click.stop="$emit('toggle-collect', item.id)"
        >
          {{ item.isCollected ? '取消典藏' : '收入典藏' }}
        </button>

        <div class="card-footer-right">
          <button
            v-if="item.emperorOrder"
            type="button"
            class="card-link-btn is-gold-link"
            @click.stop="$emit('jump-stage', item.id)"
          >
            大幕赏析
          </button>
          <button
            type="button"
            class="card-link-btn"
            @click.stop="$emit('open-detail', item)"
          >
            详览
          </button>
          <button
            type="button"
            class="card-delete-btn"
            @click.stop="$emit('remove-item', item.id)"
          >
            移除
          </button>
        </div>
      </div>
    </article>
  `,
};
