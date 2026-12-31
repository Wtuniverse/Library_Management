<template>
  <span class="fx-number fx-num-pop">{{ text }}</span>
</template>

<script setup lang="ts">
/** fx/FxNumber.vue — 数字滚动（用 fxManager 的单一 rAF 循环驱动）。
 * 保留源值的小数位（价格 26.8 / 39.5 不能被打成整数）。
 */
import { computed } from 'vue'
import useCountUp from './useCountUp'

const props = defineProps<{ value: number }>()
const display = useCountUp(computed(() => Number(props.value) || 0))

/** 源值的小数位数（0 → 整数） */
const decimals = computed(() => {
  const s = String(props.value)
  const i = s.indexOf('.')
  return i < 0 ? 0 : s.length - i - 1
})

const text = computed(() => {
  const n = Number(display.value)
  if (decimals.value === 0) return String(Math.round(n))
  // 滚动过程中按同样小数位显示；到达终值时用原值保证完全一致
  if (n === Number(props.value)) return String(props.value)
  return n.toFixed(decimals.value)
})
</script>

<style scoped>
.fx-number { font-variant-numeric: tabular-nums; }
</style>
