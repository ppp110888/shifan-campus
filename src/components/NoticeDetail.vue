<script setup lang="ts">
import { ref } from 'vue'
import { CalendarDays, MapPin } from 'lucide-vue-next'
import { kindLabels, statusLabels, type Notice, type Status } from '../../shared/model'
import { api } from '../api'
import ReactProgress from './ReactProgress.vue'
import ItemArt from './ItemArt.vue'
const props = defineProps<{ item: Notice; savedKey?: string }>()
const emit = defineEmits<{ status: [value: Status] }>()
const mode = ref<'claim' | 'manage'>()
const note = ref('')
const key = ref(props.savedKey ?? '')
const claimNote = ref<string | null>(null)
const authorized = ref(false)
const busy = ref(false)
const error = ref('')
const feedback = ref('')
function choose(value: 'claim' | 'manage') {
  mode.value = mode.value === value ? undefined : value
  error.value = ''
  feedback.value = ''
  authorized.value = false
  claimNote.value = null
}
async function perform(operation: () => Promise<void>) {
  busy.value = true
  error.value = ''
  feedback.value = ''
  try { await operation() }
  catch (err) { error.value = err instanceof Error ? err.message : '操作失败，请重试。' }
  finally { busy.value = false }
}
function claim() {
  return perform(async () => {
    const result = await api.claim(props.item.id, note.value)
    emit('status', result.status)
    mode.value = undefined
    note.value = ''
    feedback.value = '登记已提交，等待发布者核对。'
  })
}
function verifyKey() {
  authorized.value = false
  return perform(async () => {
    const result = await api.manage(props.item.id, key.value.trim())
    authorized.value = true
    claimNote.value = result.note
    emit('status', result.status)
  })
}
function transition(status: 'open' | 'returned') {
  return perform(async () => {
    const result = await api.transition(props.item.id, key.value.trim(), status)
    emit('status', result.status)
    claimNote.value = null
    feedback.value = status === 'returned' ? '已确认归还。' : '公告已重新开放登记。'
  })
}
</script>
<template>
  <div class="stack">
    <ItemArt :item="item" />
    <div class="detail-meta"><span class="pill" :data-kind="item.kind">{{ kindLabels[item.kind] }}</span><span>{{ item.category }}</span>
      <span class="status" :data-status="item.status">{{ statusLabels[item.status] }}</span></div>
    <div class="detail-meta"><span><MapPin :size="17" />{{ item.location }}</span><span><CalendarDays :size="17" />{{ item.eventDate }}</span></div>
    <p class="description">{{ item.description }}</p>
    <ReactProgress :status="item.status" />
    <div class="action-row">
      <button v-if="item.status === 'open'" class="button primary" :disabled="busy" @click="choose('claim')">提交认领线索</button>
      <button class="button outline" :disabled="busy" @click="choose('manage')">发布者管理</button>
    </div>
    <form v-if="mode === 'claim'" class="stack form inner-form" @submit.prevent="claim">
      <label>认领说明<textarea v-model="note" required minlength="8" maxlength="240" rows="3" placeholder="填写能帮助发布者确认归属的特征，不要填写证件号。"></textarea></label>
      <button class="button primary" :disabled="busy">提交登记</button>
    </form>
    <form v-if="mode === 'manage'" class="stack form inner-form" @submit.prevent="verifyKey">
      <label>公告管理码<input v-model="key" type="password" maxlength="36" required autocomplete="off" /></label>
      <button class="button outline" :disabled="busy">校验管理码</button>
      <template v-if="authorized">
        <p v-if="claimNote" class="private-note"><strong>认领说明</strong><br />{{ claimNote }}</p>
        <p v-else class="muted">当前没有待核对的登记。</p>
        <div class="action-row" v-if="item.status === 'pending' && claimNote">
          <button type="button" class="button primary" :disabled="busy" @click="transition('returned')">确认已归还</button>
          <button type="button" class="button outline" :disabled="busy" @click="transition('open')">重新开放登记</button>
        </div>
      </template>
    </form>
    <p v-if="error" role="alert" class="error">{{ error }}</p>
    <p v-if="feedback" role="status" class="success">{{ feedback }}</p>
  </div>
</template>
