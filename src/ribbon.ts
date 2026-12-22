import { ref } from 'vue'

const key = 'frameboard-ribbon'
export const ribbonVisible = ref(localStorage.getItem(key) === 'on')
export function toggleRibbon() {
  ribbonVisible.value = !ribbonVisible.value
  localStorage.setItem(key, ribbonVisible.value ? 'on' : 'off')
}
