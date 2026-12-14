<script setup lang="ts">
import { createElement } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Status } from '../../shared/model'
import { Progress } from './Progress'

const props = defineProps<{ status: Status }>()
const host = ref<HTMLElement | null>(null)
let root: Root | undefined
function paint() {
  root?.render(createElement(Progress, { status: props.status }))
}
onMounted(() => {
  if (!host.value) return
  root = createRoot(host.value)
  paint()
})
watch(() => props.status, paint)
onBeforeUnmount(() => root?.unmount())
</script>
<template><div ref="host"></div></template>
