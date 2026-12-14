<script setup lang="ts">
import { reactive, ref } from 'vue'
import { categories, postSchema, type PostInput } from '../../shared/model'

defineProps<{ busy: boolean }>()
const emit = defineEmits<{ publish: [input: PostInput] }>()
const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Shanghai' })
const draft = reactive<PostInput>({ kind: 'found', category: '随身物品', title: '', location: '', eventDate: today, description: '' })
const error = ref('')
function submit() {
  const result = postSchema.safeParse(draft)
  error.value = result.success ? '' : '请填写有效信息。标题和地点至少 2 字，说明 8–320 字。'
  if (result.success) emit('publish', result.data)
}
</script>
<template>
  <form class="stack form" @submit.prevent="submit">
    <fieldset class="radio-pills"><legend>公告类型</legend>
      <label><input type="radio" name="kind" value="found" v-model="draft.kind" /> 捡到物品</label>
      <label><input type="radio" name="kind" value="lost" v-model="draft.kind" /> 寻找物品</label>
    </fieldset>
    <label>物品名称<input v-model="draft.title" required minlength="2" maxlength="32" placeholder="例如 深绿色保温杯" /></label>
    <div class="form-grid">
      <label>物品分类<select v-model="draft.category"><option v-for="category in categories" :key="category">{{ category }}</option></select></label>
      <label>发生日期<input v-model="draft.eventDate" type="date" required /></label>
    </div>
    <label>发现或遗失地点<input v-model="draft.location" required minlength="2" maxlength="40" placeholder="例如 图书馆二楼自习区" /></label>
    <label>物品说明<textarea v-model="draft.description" required minlength="8" maxlength="320" rows="4" placeholder="描述大致特征，可保留一处细节用于核对。"></textarea></label>
    <p class="muted">公告对访客公开，请勿填写手机号、证件号码或寝室门牌。</p>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <button class="button primary" :disabled="busy">{{ busy ? '正在发布…' : '确认发布' }}</button>
  </form>
</template>
