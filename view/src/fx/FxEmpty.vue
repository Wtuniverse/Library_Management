<template>
  <div class="fx-empty" :class="{ 'fx-reduced': reduced }">
    <div class="fx-empty-art" aria-hidden="true">
      <span class="book book-1 fx-empty-bob"></span>
      <span class="book book-2 fx-empty-bob" style="animation-delay: -0.8s"></span>
      <span class="book book-3 fx-empty-bob" style="animation-delay: -1.6s"></span>
      <span class="shelf"></span>
    </div>
    <p class="fx-empty-text">{{ text }}</p>
  </div>
</template>

<script setup lang="ts">
/** fx/FxEmpty.vue — 空态 CSS 插画（漂浮的书本 + 书架），reduced-motion 时静止。 */
import useReducedMotion from './useReducedMotion'

withDefaults(defineProps<{ text?: string }>(), { text: '暂无数据' })
const reduced = useReducedMotion()
</script>

<style scoped>
.fx-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: var(--lib-sp-7) 0;
  color: var(--lib-text-3);
}
.fx-empty-art {
  position: relative;
  width: 132px;
  height: 74px;
}
.book {
  position: absolute;
  bottom: 10px;
  width: 22px;
  border-radius: 3px 3px 0 0;
  background: linear-gradient(180deg, #a7c8ff, #4b8fe0);
  box-shadow: inset 0 -3px 0 rgba(0, 0, 0, 0.12);
}
.book-1 { left: 24px; height: 40px; opacity: 0.85; }
.book-2 { left: 52px; height: 54px; opacity: 0.95; background: linear-gradient(180deg, #ffe0a3, #e0b24a); }
.book-3 { left: 80px; height: 34px; opacity: 0.8; }
.shelf {
  position: absolute;
  left: 8px;
  right: 8px;
  bottom: 6px;
  height: 5px;
  border-radius: 3px;
  background: linear-gradient(90deg, #b7c5db, #e3ebf6);
}
.fx-empty-text { margin: 0; font-size: 14px; color: var(--lib-text-3); }

@media (prefers-reduced-motion: reduce) {
  .fx-empty-bob { animation: none; }
}
</style>
