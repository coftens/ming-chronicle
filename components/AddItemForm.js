/**
 * 增补大明藏卷表单组件（components/AddItemForm.js）
 * ============================================================
 * 模块归属：马炜翔（表单文案与核验）、陈子龙（v-model 与 emit 通信逻辑）
 * 对应样式：css/collection.css
 * 对应要求：任务书必做功能 1（输入框使用 v-model 双向绑定新增内容）
 * 组件通信：
 *   - props 接收 `categories` 分类数组；
 *   - 内部持有表单草稿 `draft` 与校验提示 `formError`；
 *   - 校验通过后通过 `$emit('add-item', payload)` 通知根组件 App 插入列表。
 * ============================================================
 */

export default {
  name: 'AddItemForm',

  props: {
    categories: { type: Array, required: true },
  },

  emits: ['add-item'],

  data() {
    return {
      draft: {
        title: '',
        era: '',
        category: this.categories[0] || '帝王本纪',
        summary: '',
      },
      formError: '',
      _lastError: '',
    };
  },

  methods: {
    submitForm() {
      if (!this.draft.title) {
        this.formError = '请先输入条目名称（例如：戚继光抗倭 或 永乐大典）';
        return;
      }
      this.formError = '';

      this.$emit('add-item', {
        title: this.draft.title,
        era: this.draft.era,
        category: this.draft.category,
        summary: this.draft.summary,
      });

      this.draft.title = '';
      this.draft.era = '';
      this.draft.summary = '';
    },
  },

  created() {
    this.$writeLog('created', 'AddItemForm', 'v-model 新增藏卷表单组件实例已创建');
  },

  mounted() {
    this.$writeLog('mounted', 'AddItemForm', '新增藏卷表单渲染完成，v-model 双向绑定已就绪');
  },

  updated() {
    if (this.formError !== this._lastError) {
      if (this.formError) {
        this.$writeLog('updated', 'AddItemForm', '表单空输入拦截生效，已触发 v-if 错误提示渲染');
      }
      this._lastError = this.formError;
    }
  },

  beforeUnmount() {
    this.$writeLog('beforeUnmount', 'AddItemForm', '新增藏卷表单组件即将卸载');
  },

  template: `
    <section class="panel add-panel" aria-labelledby="add-heading">
      <div class="panel-head">
        <h2 id="add-heading" class="panel-title">增补大明藏卷</h2>
        <span class="panel-hint">v-model 双向绑定录入新内容，按回车或点按钮通过 $emit 加入列表</span>
      </div>

      <div class="add-form">
        <div class="field">
          <label for="input-title">条目名称 *</label>
          <input
            id="input-title"
            type="text"
            v-model.trim="draft.title"
            @keyup.enter="submitForm"
            placeholder="例如：戚继光抗倭 或 永乐大典"
            maxlength="32"
          />
        </div>

        <div class="field">
          <label for="input-era">年号 / 时期</label>
          <input
            id="input-era"
            type="text"
            v-model.trim="draft.era"
            @keyup.enter="submitForm"
            placeholder="例如：嘉靖 · 1561"
            maxlength="24"
          />
        </div>

        <div class="field">
          <label for="input-category">所属分类</label>
          <select id="input-category" v-model="draft.category">
            <option v-for="cat in categories" :key="cat" :value="cat">{{ cat }}</option>
          </select>
        </div>

        <div class="field">
          <label for="input-summary">一句话亮点 / 喜欢的原因</label>
          <input
            id="input-summary"
            type="text"
            v-model.trim="draft.summary"
            @keyup.enter="submitForm"
            placeholder="写下这条明史人物、文物或事件最打动你的地方……"
            maxlength="90"
          />
        </div>

        <div class="field-submit">
          <button type="button" class="btn btn-gold" @click="submitForm">+ 录入金册</button>
        </div>
      </div>

      <p class="form-error" v-if="formError">{{ formError }}</p>
    </section>
  `,
};
