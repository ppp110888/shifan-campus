<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { X } from 'lucide-vue-next'
defineProps<{ title: string }>()
const emit = defineEmits<{ close: [] }>()
const dialog = ref<HTMLDialogElement>()
onMounted(() => dialog.value?.showModal())
</script>
<template>
  <dialog ref="dialog" class="modal" aria-labelledby="dialog-title" @cancel.prevent="emit('close')">
    <header><h2 id="dialog-title">{{ title }}</h2><button type="button" class="icon-button" aria-label="关闭" @click="emit('close')"><X :size="22" /></button></header>
    <div class="modal-body"><slot /></div>
  </dialog>
</template>
