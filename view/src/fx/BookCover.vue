<template>
  <div class="book-cover" :class="{ 'is-generated': showGenerated }" :style="generatedStyle">
    <img
      v-if="imgSrc && !imgFailed"
      class="book-cover-img"
      :src="imgSrc"
      :alt="`《${book.name}》封面`"
      loading="lazy"
      @error="onImgError"
    />

    <!-- 生成封面兜底（无 cover / 图片加载失败）：书名首字 + 主题色渐变 + 纹理 -->
    <div v-if="showGenerated" class="book-cover-gen" aria-hidden="true">
      <span class="book-cover-initial">{{ initial }}</span>
      <span class="book-cover-spine"></span>
      <span class="book-cover-title">{{ book.name }}</span>
    </div>
  </div>
</template>

<script setup lang="ts">
/**
 * fx/BookCover.vue — 书封（真实封面图 / 兜底生成封面）。
 *
 * - 有 cover 且加载成功 → 显示图片（相对路径 covers/xxx.jpg，同源走相对址）。
 * - cover 空串 或 onerror → 生成封面：书名首字大字 + 按 bookId 哈希取色相的渐变 + 纹理，
 *   竖版 2:3 比例，像图书 App 的自动生成封面。
 */
import { computed, ref, watch } from 'vue'
import type { Book } from '../api/types'

const props = defineProps<{ book: Pick<Book, 'bookId' | 'name' | 'cover'> }>()

const imgFailed = ref(false)

/** 图片地址：显式 env 前缀（分离部署）或同源相对路径 */
const imgSrc = computed(() => {
  const c = (props.book.cover || '').trim()
  if (!c) return ''
  if (/^https?:\/\//i.test(c)) return c
  const base = import.meta.env.VITE_API_BASE_URL || ''
  return base.replace(/\/$/, '') + '/' + c.replace(/^\//, '')
})

const showGenerated = computed(() => !imgSrc.value || imgFailed.value)

function onImgError() {
  imgFailed.value = true
}

// 换书时重置图片失败态（列表复用 / 路由切换）
watch(
  () => props.book.bookId,
  () => {
    imgFailed.value = false
  },
)

const initial = computed(() => {
  const n = (props.book.name || '?').trim()
  return n ? Array.from(n)[0] : '?'
})

/** bookId 哈希 → 色相（保证相邻书颜色有差异） + 第二个色相做渐变 */
function hashHue(id: number): number {
  // 简单、确定性的散列：乘一个质数再打散
  const x = (Number(id) || 0) * 137.508
  return Math.round(x % 360)
}

const generatedStyle = computed(() => {
  const h = hashHue(props.book.bookId)
  const h2 = (h + 42) % 360
  return {
    '--cv-hue': String(h),
    '--cv-hue2': String(h2),
  }
})
</script>

<style scoped>
.book-cover {
  position: relative;
  width: 100%;
  aspect-ratio: 2 / 3;
  border-radius: var(--lib-r-sm);
  overflow: hidden;
  background: var(--lib-bg-hover);
  box-shadow: 0 2px 10px rgba(16, 32, 66, 0.16);
  isolation: isolate;
}

.book-cover-img {
  width: 100%;
  height: 100%;
  display: block;
  object-fit: cover;
  object-position: center;
}

/* ---------- 生成的兜底封面 ---------- */
.book-cover-gen {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  background:
    /* 纹理 1：斜向细纹 */
    repeating-linear-gradient(
      135deg,
      rgba(255, 255, 255, 0.09) 0 2px,
      rgba(255, 255, 255, 0) 2px 7px
    ),
    /* 纹理 2：底部暗角 */
    radial-gradient(120% 90% at 50% 100%, rgba(0, 0, 0, 0.36) 0%, transparent 60%),
    /* 主题渐变：由 bookId 哈希决定的色相 → 邻近色相 */
    linear-gradient(150deg, hsl(var(--cv-hue, 220) 62% 46%), hsl(var(--cv-hue2, 260) 68% 34%));
}

/* 书脊（左侧竖条 + 细白线，模拟精装书） */
.book-cover-spine {
  position: absolute;
  left: 0;
  top: 0;
  bottom: 0;
  width: 12px;
  background: linear-gradient(90deg, rgba(0, 0, 0, 0.28), rgba(0, 0, 0, 0));
  box-shadow: inset -1px 0 0 rgba(255, 255, 255, 0.22);
}

.book-cover-initial {
  font-size: clamp(40px, 5.2vw, 72px);
  font-weight: 800;
  line-height: 1;
  color: rgba(255, 255, 255, 0.94);
  text-shadow: 0 3px 14px rgba(0, 0, 0, 0.3);
  letter-spacing: 2px;
  user-select: none;
}

.book-cover-title {
  position: absolute;
  left: 14px;
  right: 8px;
  bottom: 12px;
  font-size: 11px;
  line-height: 1.35;
  color: rgba(255, 255, 255, 0.82);
  text-align: left;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
}
</style>
