<script setup lang="ts">
import { ArrowUpRight, CalendarDays, MapPin } from 'lucide-vue-next'
import { kindLabels, statusLabels, type Notice } from '../../shared/model'
import ItemArt from './ItemArt.vue'
defineProps<{ item: Notice }>()
defineEmits<{ open: [id: string] }>()
</script>
<template>
  <article class="item-card">
    <div class="art-wrap">
      <ItemArt :item="item" />
      <span class="pill kind" :data-kind="item.kind">{{ kindLabels[item.kind] }}</span>
    </div>
    <div class="item-body">
      <div class="item-category"><span>{{ item.category }}</span><span class="status" :data-status="item.status">{{ statusLabels[item.status] }}</span></div>
      <h3><button class="item-link" @click="$emit('open', item.id)">{{ item.title }}<ArrowUpRight :size="19" aria-hidden="true" /></button></h3>
      <p><MapPin :size="14" aria-hidden="true" />{{ item.location }}</p>
      <p><CalendarDays :size="14" aria-hidden="true" /><time :datetime="item.eventDate">{{ item.eventDate }}</time></p>
    </div>
  </article>
</template>
