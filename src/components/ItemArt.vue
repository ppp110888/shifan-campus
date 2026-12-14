<script setup lang="ts">
import { computed } from 'vue'
import { Backpack, BookOpen, CreditCard, Headphones, KeyRound, Package, Umbrella } from 'lucide-vue-next'
import type { Notice } from '../../shared/model'
const props = defineProps<{ item: Notice }>()
const art = { earbuds: Headphones, umbrella: Umbrella, keys: KeyRound, notebook: BookOpen, bag: Backpack, card: CreditCard }
const categoryArt = { 数码设备: Headphones, 随身物品: Backpack, 证件卡类: CreditCard, 书籍文具: BookOpen, 其他: Package }
const photo = computed(() => props.item.photo && Object.hasOwn(art, props.item.photo) ? props.item.photo as keyof typeof art : null)
const icon = computed(() => photo.value ? art[photo.value] : categoryArt[props.item.category])
</script>
<template>
  <div class="item-art" :data-art="photo ?? 'generic'" aria-hidden="true">
    <div class="art-orbit"></div><div class="art-sticker"><component :is="icon" :size="56" :stroke-width="1.55" /></div>
    <div class="art-spark">✦</div>
  </div>
</template>
