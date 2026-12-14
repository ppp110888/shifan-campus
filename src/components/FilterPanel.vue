<script setup lang="ts">
import { Search } from 'lucide-vue-next'
import { categories, statusLabels, statuses, type Filters } from '../../shared/model'
defineProps<{ filters: Filters }>()
defineEmits<{ change: [patch: Filters] }>()
const tabs = [{ label: '全部公告', value: undefined }, { label: '捡到物品', value: 'found' }, { label: '寻找物品', value: 'lost' }] as const
</script>
<template>
  <section class="filter-panel" aria-label="公告筛选">
    <div class="segments" aria-label="公告类型" role="group">
      <button v-for="tab in tabs" :key="tab.label" :aria-pressed="filters.kind === tab.value"
        @click="$emit('change', { kind: tab.value })">{{ tab.label }}</button>
    </div>
    <div class="filter-inputs">
      <label class="search"><Search :size="18" aria-hidden="true" /><span class="sr-only">搜索公告</span>
        <input type="search" placeholder="搜索物品或地点" maxlength="50" :value="filters.q ?? ''"
          @input="$emit('change', { q: ($event.target as HTMLInputElement).value })" />
      </label>
      <label><span class="sr-only">物品分类</span>
        <select :value="filters.category ?? ''" @change="$emit('change', { category: (($event.target as HTMLSelectElement).value || undefined) as Filters['category'] })">
          <option value="">全部分类</option><option v-for="category in categories" :key="category">{{ category }}</option>
        </select>
      </label>
      <label><span class="sr-only">认领状态</span>
        <select :value="filters.status ?? ''" @change="$emit('change', { status: (($event.target as HTMLSelectElement).value || undefined) as Filters['status'] })">
          <option value="">全部状态</option><option v-for="status in statuses" :value="status" :key="status">{{ statusLabels[status] }}</option>
        </select>
      </label>
    </div>
  </section>
</template>
