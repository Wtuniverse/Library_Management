<!-- @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2 -->
<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">图书借阅</h2>
        <p class="page-hint">点封面看详情；借阅请点卡片上的「借阅」</p>
      </div>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索书名 / 作者 / ISBN"
        clearable
        class="search-input"
        @keyup.enter="onSearch"
        @clear="onSearch"
      >
        <template #prefix>🔍</template>
      </el-input>
      <el-button @click="onSearch">搜索</el-button>
      <span class="toolbar-tip">按回车也可搜索</span>
    </div>

    <el-alert
      v-if="loadError"
      type="error"
      :closable="false"
      show-icon
      :title="loadError"
      class="load-error"
    >
      <el-button size="small" text @click="fetchBooks">重新加载</el-button>
    </el-alert>

    <div v-loading="loading" class="cover-wall-wrap">
      <div v-if="books.length" class="cover-wall fx-stagger">
        <article
          v-for="(book, i) in books"
          :key="book.bookId"
          class="book-card fx-hover-lift"
          :style="{ '--i': i }"
          tabindex="0"
          role="link"
          :aria-label="`查看《${book.name}》详情`"
          @click="goDetail(book)"
          @keydown.enter="goDetail(book)"
        >
          <div class="book-card-cover">
            <BookCover :book="book" />
            <span v-if="book.number <= 0" class="lib-tag lib-tag--nostock book-card-nostock">
              无库存
            </span>
          </div>

          <div class="book-card-body">
            <h3 class="book-card-name" :title="book.name">{{ book.name }}</h3>
            <p class="book-card-author" :title="book.author">{{ book.author || '—' }}</p>
            <div class="book-card-foot">
              <span class="book-card-num">在馆可借 <b :class="book.number > 0 ? 'num-ok' : 'num-none'">{{ book.number }}</b></span>
              <el-button
                v-if="book.number > 0"
                type="primary"
                size="small"
                @click.stop="openLendDialog(book)"
              >借阅</el-button>
              <el-button v-else size="small" class="lib-btn-ghost" disabled @click.stop>无库存</el-button>
            </div>
          </div>
        </article>
      </div>

      <FxEmpty v-else-if="!loading" text="暂无图书，换个关键词试试" />
    </div>

    <el-dialog
      v-model="lendDialogVisible"
      title="借阅图书"
      width="460px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-descriptions :column="1" size="small" border class="lend-book-info">
        <el-descriptions-item label="书名">{{ lendingBook?.name }}</el-descriptions-item>
        <el-descriptions-item label="作者">{{ lendingBook?.author }}</el-descriptions-item>
        <el-descriptions-item label="ISBN">{{ lendingBook?.isbn }}</el-descriptions-item>
        <el-descriptions-item label="在馆可借">{{ lendingBook?.number }}</el-descriptions-item>
      </el-descriptions>
      <el-form label-width="100px" class="lend-form">
        <el-form-item label="应还日期" required>
          <el-date-picker
            v-model="dueDate"
            type="date"
            value-format="YYYY-MM-DD"
            placeholder="请选择应还日期"
            :disabled-date="disabledDate"
            style="width: 100%"
          />
          <div class="date-hint">默认为今天 +14 天，不能早于今天</div>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="lib-btn-ghost" @click="lendDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="lending" @click="confirmLend">确认借阅</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElInput,
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElDatePicker,
  ElAlert,
  ElDescriptions,
  ElDescriptionsItem,
  ElMessage,
} from 'element-plus'
import { listBooks } from '../../api/books'
import { createLend, isoDatePlus, todayISO } from '../../api/lends'
import { extractErrorMessage } from '../../api/client'
import type { Book } from '../../api/types'
import FxEmpty from '../../fx/FxEmpty.vue'
import BookCover from '../../fx/BookCover.vue'

const router = useRouter()

const keyword = ref('')
const books = ref<Book[]>([])
const loading = ref(false)
const loadError = ref('')

const lendDialogVisible = ref(false)
const lendingBook = ref<Book | null>(null)
const dueDate = ref('')
const lending = ref(false)

function disabledDate(date: Date) {
  const today = todayISO()
  const d = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return d < today
}

async function fetchBooks() {
  loading.value = true
  loadError.value = ''
  try {
    books.value = await listBooks({ q: keyword.value.trim() || undefined })
  } catch (err) {
    loadError.value = extractErrorMessage(err, '加载图书列表失败')
    books.value = []
  } finally {
    loading.value = false
  }
}

function onSearch() {
  fetchBooks()
}

function goDetail(book: Book) {
  router.push(`/reader/book/${book.bookId}`)
}

function openLendDialog(book: Book) {
  if (book.number <= 0) {
    ElMessage.warning('该图书无库存，暂时无法借阅')
    return
  }
  lendingBook.value = book
  dueDate.value = isoDatePlus(14)
  lendDialogVisible.value = true
}

async function confirmLend() {
  if (!lendingBook.value) return
  if (!dueDate.value) {
    ElMessage.warning('请选择应还日期')
    return
  }
  if (dueDate.value < todayISO()) {
    ElMessage.warning('应还日期不能早于今天')
    return
  }
  lending.value = true
  try {
    await createLend(lendingBook.value.bookId, dueDate.value)
    ElMessage.success('借阅成功')
    lendDialogVisible.value = false
    await fetchBooks()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '借阅失败'))
  } finally {
    lending.value = false
  }
}

onMounted(fetchBooks)
</script>

<style scoped>
.page { width: 100%; }
.search-input { flex: 1 1 260px; max-width: 420px; }
.toolbar-tip { font-size: var(--lib-font-caption); color: var(--lib-text-3); }
.load-error { margin-bottom: var(--lib-sp-3); }
.lend-book-info { margin-bottom: var(--lib-sp-4); }
.lend-form { margin-top: 0; }
.date-hint { font-size: var(--lib-font-caption); color: var(--lib-text-3); margin-top: var(--lib-sp-1); }

/* ---------- 封面书墙：≥1280 6列 / 1024–1279 5列 / 768–1023 4列 / <768 2列 ---------- */
.cover-wall-wrap { min-height: 120px; }
.cover-wall {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: var(--lib-sp-4);
}
@media (max-width: 1279px) { .cover-wall { grid-template-columns: repeat(5, minmax(0, 1fr)); } }
@media (max-width: 1023px) { .cover-wall { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
@media (max-width: 767px)  { .cover-wall { grid-template-columns: repeat(2, minmax(0, 1fr)); } }

.book-card {
  position: relative;
  display: flex;
  flex-direction: column;
  border-radius: var(--lib-r-md);
  background: var(--lib-bg-card);
  box-shadow: var(--lib-shadow-1);
  overflow: hidden;
  cursor: pointer;
  transition: transform var(--lib-dur-normal) var(--lib-ease), box-shadow var(--lib-dur-normal) ease;
  will-change: transform;
  outline: none;
}
.book-card:hover, .book-card:focus-visible { box-shadow: var(--lib-shadow-2); }
.book-card:focus-visible { box-shadow: var(--lib-ring), var(--lib-shadow-2); }

.book-card-cover { position: relative; padding: var(--lib-sp-3) var(--lib-sp-3) 0; }
.book-card-nostock {
  position: absolute;
  top: calc(var(--lib-sp-3) + 6px);
  right: calc(var(--lib-sp-3) + 6px);
  background: rgba(244, 244, 245, 0.94) !important;
  backdrop-filter: none;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}

.book-card-body { display: flex; flex-direction: column; gap: 2px; padding: var(--lib-sp-2) var(--lib-sp-3) var(--lib-sp-3); }
.book-card-name {
  margin: 0;
  font-size: 14px;
  font-weight: var(--lib-w-bold);
  color: var(--lib-text-1);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.book-card-author {
  margin: 0;
  font-size: var(--lib-font-caption);
  color: var(--lib-text-3);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}
.book-card-foot { margin-top: var(--lib-sp-2); display: flex; align-items: center; justify-content: space-between; gap: 4px; }
.book-card-num { font-size: var(--lib-font-caption); color: var(--lib-text-3); white-space: nowrap; }
.book-card-num b { font-weight: var(--lib-w-bold); }

@media (prefers-reduced-motion: reduce) {
  .book-card { transition: none; }
}
</style>
