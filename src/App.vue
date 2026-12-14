<script setup lang="ts">
import { ArrowDown, Box, ClipboardList, Compass, Inbox, PackageSearch, Plus, Radar, RotateCcw, Ticket as TicketIcon } from 'lucide-vue-next'
import { onMounted, onUnmounted, ref, watch } from 'vue'
import { api } from './api'
import type { Filters, Notice, PostInput, Status, Ticket } from '../shared/model'
import FilterPanel from './components/FilterPanel.vue'
import ItemCard from './components/ItemCard.vue'
import ModalShell from './components/ModalShell.vue'
import NoticeDetail from './components/NoticeDetail.vue'
import PublishForm from './components/PublishForm.vue'

const storageKey = 'shifan-tickets-v1'
function readTickets(): Ticket[] {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
    return Array.isArray(value) ? value.filter((item): item is Ticket =>
      item && typeof item.id === 'string' && typeof item.key === 'string' && typeof item.title === 'string') : []
  } catch { return [] }
}
const tickets = ref(readTickets())
const filters = ref<Filters>({})
const notices = ref<Notice[]>([])
const overview = ref<Notice[]>([])
const selected = ref<Notice>()
const panel = ref<'publish' | 'detail' | 'saved' | 'receipt'>()
const receipt = ref<Ticket>()
const loading = ref(true)
const busy = ref(false)
const listError = ref('')
const panelError = ref('')
const copied = ref(false)
let sequence = 0
let detailSequence = 0
let timer: ReturnType<typeof setTimeout>
async function load() {
  const request = ++sequence
  loading.value = true
  listError.value = ''
  try {
    const next = await api.list(filters.value)
    if (request === sequence) notices.value = next
  } catch {
    if (request === sequence) listError.value = '公告加载失败，请重试。'
  } finally {
    if (request === sequence) loading.value = false
  }
}
async function refreshOverview() {
  try { overview.value = await api.list() } catch { /* Listing shows the retry action. */ }
}
function patchFilters(patch: Filters) {
  filters.value = { ...filters.value, ...patch }
}
watch(filters, () => {
  sequence++
  clearTimeout(timer)
  loading.value = true
  timer = setTimeout(load, 220)
}, { flush: 'sync' })
async function detail(id: string) {
  const request = ++detailSequence
  selected.value = undefined
  panelError.value = ''
  panel.value = 'detail'
  try {
    const item = await api.detail(id)
    if (request === detailSequence) selected.value = item
  } catch (err) {
    if (request === detailSequence) panelError.value = err instanceof Error ? err.message : '公告加载失败。'
  }
}
function open(value: 'publish' | 'saved') {
  panelError.value = ''
  panel.value = value
}
function close() {
  if (busy.value) return
  detailSequence++
  panel.value = undefined
  panelError.value = ''
}
async function publish(input: PostInput) {
  if (busy.value) return
  busy.value = true
  panelError.value = ''
  try {
    const ticket = await api.publish(input)
    tickets.value = [ticket, ...tickets.value]
    receipt.value = ticket
    copied.value = false
    panel.value = 'receipt'
    try { localStorage.setItem(storageKey, JSON.stringify(tickets.value)) }
    catch { panelError.value = '浏览器无法保存管理码，请现在复制并保管。' }
    await Promise.all([load(), refreshOverview()])
  } catch (err) {
    panelError.value = err instanceof Error ? err.message : '发布失败。'
  } finally { busy.value = false }
}
async function copyKey() {
  if (!receipt.value) return
  try { await navigator.clipboard.writeText(receipt.value.key); copied.value = true }
  catch { panelError.value = '复制未成功，请手动选中并复制。' }
}
function updateStatus(status: Status) {
  if (selected.value) selected.value = { ...selected.value, status }
  void load()
  void refreshOverview()
}
onMounted(() => { void load(); void refreshOverview() })
onUnmounted(() => clearTimeout(timer))
</script>

<template>
  <header class="site-header">
    <div class="shell navigation">
      <a class="brand" href="#" aria-label="拾返首页"><span class="brand-icon"><PackageSearch :size="24" /></span><span>拾返<small>校园失物招领</small></span></a>
      <nav aria-label="主要导航">
        <a href="#notices" class="nav-active">校园公告</a>
        <button class="nav-button" @click="open('saved')"><TicketIcon :size="17" /> 我的发布</button>
        <button class="button primary nav-publish" @click="open('publish')"><Plus :size="19" /> <span>发布公告</span></button>
      </nav>
    </div>
  </header>
  <main class="shell">
    <section class="hero" aria-labelledby="hero-title">
      <div class="hero-copy">
        <p class="hero-eyebrow"><span></span> 校园失物招领站</p>
        <h1 id="hero-title">让遗失的物品<br />找到<span>回去的路。</span></h1>
        <p class="hero-description">捡到了钥匙，还是忘了带走耳机？<br />在这里登记、寻找，协助每一件物品物归原主。</p>
        <div class="action-row">
          <button class="button light" @click="open('publish')"><Plus :size="18" /> 发布公告</button>
          <a href="#notices" class="button ghost"><ArrowDown :size="17" /> 浏览公告</a>
        </div>
      </div>
      <div class="hero-graphic" aria-hidden="true">
        <div class="hero-grid"></div><div class="hero-orbit orbit-large"></div><div class="hero-orbit orbit-small"></div>
        <div class="hero-tile main-tile"><PackageSearch :size="101" :stroke-width="1.22" /></div>
        <div class="hero-tile mini-tile"><Compass :size="34" :stroke-width="1.6" /></div>
        <span class="spark-one">✦</span><span class="spark-two">✧</span><span class="spark-three">+</span>
      </div>
    </section>
    <section class="metrics" aria-label="公告墙概况">
      <div><span class="metric-icon green"><ClipboardList :size="20" /></span><span>最近公告<strong>{{ overview.length }}</strong></span></div>
      <div><span class="metric-icon amber"><Radar :size="20" /></span><span>待认领<strong>{{ overview.filter(item => item.status === 'open').length }}</strong></span></div>
      <div><span class="metric-icon blue"><Box :size="20" /></span><span>已归还<strong>{{ overview.filter(item => item.status === 'returned').length }}</strong></span></div>
    </section>
    <section id="notices" class="board" aria-labelledby="board-title">
      <div class="board-head"><h2 id="board-title">校园公告</h2><p v-if="!loading && !listError" aria-live="polite">{{ notices.length }} 条公告</p></div>
      <FilterPanel :filters="filters" @change="patchFilters" />
      <div v-if="listError" class="empty"><p role="alert">{{ listError }}</p><button class="button outline" @click="load"><RotateCcw :size="16" /> 重试</button></div>
      <div v-else-if="loading" class="empty" role="status">正在加载公告…</div>
      <div v-else-if="!notices.length" class="empty"><Inbox :size="32" aria-hidden="true" /><h3>没有符合条件的公告</h3>
        <button class="button outline" @click="filters = {}">清除筛选</button></div>
      <div v-else class="grid"><ItemCard v-for="item in notices" :key="item.id" :item="item" @open="detail" /></div>
    </section>
  </main>
  <footer class="site-footer"><div class="shell"><span>拾返 · 校园失物招领</span><a href="#">返回顶部 ↑</a></div></footer>
  <ModalShell v-if="panel" @close="close" :title="panel === 'publish' ? '发布公告' : panel === 'saved' ? '我的发布' : panel === 'receipt' ? '公告已发布' : selected?.title ?? '公告详情'">
    <PublishForm v-if="panel === 'publish'" :busy="busy" @publish="publish" />
    <template v-else-if="panel === 'detail'">
      <NoticeDetail v-if="selected" :key="selected.id" :item="selected" :saved-key="tickets.find(ticket => ticket.id === selected?.id)?.key" @status="updateStatus" />
      <p v-else-if="!panelError" role="status">正在加载公告…</p>
    </template>
    <div v-else-if="panel === 'saved'" class="stack">
      <p class="muted">这里显示当前浏览器保存的公告。换设备后仍可在详情页输入原管理码查看。</p>
      <p v-if="!tickets.length">当前浏览器暂无发布记录。</p>
      <button v-for="ticket in tickets" :key="ticket.id" class="button outline" @click="detail(ticket.id)">{{ ticket.title }}</button>
    </div>
    <div v-else-if="receipt" class="stack">
      <p>请保管公告管理码。可用它验证认领说明，并确认归还。</p>
      <code class="receipt-code">{{ receipt.key }}</code>
      <div class="action-row"><button class="button outline" @click="copyKey">{{ copied ? '已复制' : '复制管理码' }}</button>
        <button class="button primary" :disabled="busy" @click="detail(receipt.id)">查看公告</button></div>
    </div>
    <p v-if="panelError" class="error" role="alert">{{ panelError }}</p>
  </ModalShell>
</template>
