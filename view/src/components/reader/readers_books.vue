<template>
  <div class="page">
    <div class="page-head">
      <h2 class="page-title">图书借阅</h2>
      <p class="page-hint">可借图书列表：点击「借阅」选择应还日期</p>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索书名 / 作者 / ISBN"
        clearable
        size="large"
        class="search-input"
        @keyup.enter="onSearch"
        @clear="onSearch"
      >
        <template #prefix>🔍</template>
      </el-input>
      <el-button type="primary" size="large" @click="onSearch">搜索</el-button>
    </div>

    <el-card shadow="never" class="table-card">
      <el-table
        v-loading="loading"
        :data="books"
        stripe
        style="width: 100%"
        empty-text=""
        :row-class-name="fxRowClass"
        :row-style="fxRowStyle"
      >
        <template #empty>
          <FxEmpty text="暂无图书，换个关键词试试" />
        </template>
        <el-table-column prop="name" label="书名" min-width="160" show-overflow-tooltip />
        <el-table-column prop="author" label="作者" min-width="120" show-overflow-tooltip />
        <el-table-column prop="publish" label="出版社" min-width="150" show-overflow-tooltip />
        <el-table-column prop="isbn" label="ISBN" min-width="140" />
        <el-table-column prop="price" label="价格(¥)" width="90">
          <template #default="{ row }">
            <FxNumber :value="row.price" />
          </template>
        </el-table-column>
        <el-table-column prop="number" label="在馆可借" width="100">
          <template #default="{ row }">
            <span :class="row.number > 0 ? 'num-ok' : 'num-none'">
              <FxNumber :value="row.number" />
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <el-button
              type="primary"
              size="small"
              :disabled="row.number <= 0"
              :title="row.number <= 0 ? '无库存' : ''"
              @click="openLendDialog(row)"
            >
              {{ row.number > 0 ? '借阅' : '无库存' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>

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
    </el-card>

    <el-dialog
      v-model="lendDialogVisible"
      title="借阅图书"
      width="460px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <div class="lend-book-info">
        <p><strong>书名：</strong>{{ lendingBook?.name }}</p>
        <p><strong>作者：</strong>{{ lendingBook?.author }}</p>
        <p><strong>ISBN：</strong>{{ lendingBook?.isbn }}</p>
        <p><strong>在馆可借：</strong>{{ lendingBook?.number }}</p>
      </div>
      <el-form label-width="100px">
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
        <el-button @click="lendDialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="lending" @click="confirmLend">确认借阅</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  ElCard,
  ElTable,
  ElTableColumn,
  ElInput,
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElDatePicker,
  ElAlert,
  ElMessage,
} from 'element-plus'
import { listBooks } from '../../api/books'
import { createLend, isoDatePlus, todayISO } from '../../api/lends'
import { extractErrorMessage } from '../../api/client'
import type { Book } from '../../api/types'
import FxEmpty from '../../fx/FxEmpty.vue'
import FxNumber from '../../fx/FxNumber.vue'

/** 表格行：hover 滑光 + 逐行 stagger 渐入（--i 由 row 索引给出） */
function fxRowClass() {
  return 'fx-shimmer-row fx-stagger-row'
}
function fxRowStyle({ rowIndex }: { rowIndex: number }) {
  return { '--i': String(rowIndex) }
}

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
.page-head { margin-bottom: 12px; }
.page-title { margin: 0 0 4px; font-size: 20px; color: #1f3d7a; }
.page-hint { margin: 0; font-size: 13px; color: #8a94a6; }
.toolbar { display: flex; gap: 10px; margin-bottom: 14px; flex-wrap: wrap; }
.search-input { flex: 1 1 260px; max-width: 420px; }
.table-card { border-radius: 10px; }
.num-ok { color: #67c23a; font-weight: 600; }
.num-none { color: #f56c6c; font-weight: 600; }
.load-error { margin-top: 12px; }
.lend-book-info p { margin: 4px 0; font-size: 14px; }
.date-hint { font-size: 12px; color: #8a94a6; margin-top: 4px; }
</style>
