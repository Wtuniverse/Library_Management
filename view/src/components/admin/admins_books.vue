<!-- @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2 -->
<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">图书管理</h2>
        <p class="page-hint">搜索、编辑、删除图书；新增图书请点右上角「新增图书」</p>
      </div>
      <div class="page-head-actions">
        <el-button type="primary" @click="router.push('/admin/bookadd')">＋ 新增图书</el-button>
      </div>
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
      <el-button @click="onSearch">搜索</el-button>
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
            <!-- hover 浮层：编辑 / 删除 -->
            <div class="book-card-actions">
              <el-button size="small" @click.stop="openEdit(book)">编辑</el-button>
              <el-button size="small" type="danger" @click.stop="handleDelete(book)">删除</el-button>
            </div>
          </div>

          <div class="book-card-body">
            <h3 class="book-card-name" :title="book.name">{{ book.name }}</h3>
            <p class="book-card-author" :title="book.author">{{ book.author || '—' }}</p>
            <div class="book-card-foot">
              <span class="book-card-num">在馆可借 <b :class="book.number > 0 ? 'num-ok' : 'num-none'">{{ book.number }}</b></span>
              <span class="book-card-price">¥{{ book.price }}</span>
            </div>
          </div>
        </article>
      </div>

      <FxEmpty v-else-if="!loading" text="暂无图书" />
    </div>

    <el-dialog
      v-model="editVisible"
      title="编辑图书"
      width="480px"
      :close-on-click-modal="false"
      destroy-on-close
    >
      <el-form ref="editFormRef" :model="editForm" :rules="editRules" label-width="90px">
        <el-form-item label="书名" prop="name">
          <el-input v-model="editForm.name" placeholder="请输入书名" />
        </el-form-item>
        <el-form-item label="作者" prop="author">
          <el-input v-model="editForm.author" placeholder="请输入作者" />
        </el-form-item>
        <el-form-item label="出版社" prop="publish">
          <el-input v-model="editForm.publish" placeholder="请输入出版社" />
        </el-form-item>
        <el-form-item label="ISBN" prop="isbn">
          <el-input v-model="editForm.isbn" placeholder="请输入 ISBN" />
        </el-form-item>
        <el-form-item label="价格" prop="price">
          <el-input-number v-model="editForm.price" :min="0" :precision="2" style="width: 100%" />
        </el-form-item>
        <el-form-item label="在馆可借" prop="number">
          <el-input-number v-model="editForm.number" :min="0" :step="1" :precision="0" style="width: 100%" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button class="lib-btn-ghost" @click="editVisible = false">取消</el-button>
        <el-button type="primary" :loading="saving" @click="submitEdit">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import {
  ElInput,
  ElButton,
  ElDialog,
  ElForm,
  ElFormItem,
  ElInputNumber,
  ElAlert,
  ElMessage,
  ElMessageBox,
} from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { deleteBook, listBooks, updateBook } from '../../api/books'
import { extractErrorMessage } from '../../api/client'
import type { Book } from '../../api/types'
import FxEmpty from '../../fx/FxEmpty.vue'
import BookCover from '../../fx/BookCover.vue'

const router = useRouter()
const keyword = ref('')
const books = ref<Book[]>([])
const loading = ref(false)
const loadError = ref('')

const editVisible = ref(false)
const saving = ref(false)
const editFormRef = ref<FormInstance>()
const editingId = ref<number | null>(null)
const editForm = reactive({
  name: '',
  author: '',
  publish: '',
  isbn: '',
  price: 0,
  number: 0,
})

const editRules: FormRules = {
  name: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  publish: [{ required: true, message: '请输入出版社', trigger: 'blur' }],
  isbn: [{ required: true, message: '请输入 ISBN', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  number: [{ required: true, message: '请输入在馆可借数', trigger: 'blur' }],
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
  router.push(`/admin/book/${book.bookId}`)
}

function openEdit(row: Book) {
  editingId.value = row.bookId
  editForm.name = row.name
  editForm.author = row.author
  editForm.publish = row.publish
  editForm.isbn = row.isbn
  editForm.price = row.price
  editForm.number = row.number
  editVisible.value = true
}

async function submitEdit() {
  if (!editFormRef.value || editingId.value === null) return
  const valid = await editFormRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    await updateBook(editingId.value, {
      name: editForm.name,
      author: editForm.author,
      publish: editForm.publish,
      isbn: editForm.isbn,
      price: editForm.price,
      number: editForm.number,
    })
    ElMessage.success('图书信息已更新')
    editVisible.value = false
    await fetchBooks()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '更新失败'))
  } finally {
    saving.value = false
  }
}

async function handleDelete(row: Book) {
  try {
    await ElMessageBox.confirm(`确定删除《${row.name}》吗？此操作不可撤销。`, '确认删除', {
      confirmButtonText: '确认删除',
      cancelButtonText: '取消',
      type: 'warning',
    })
  } catch {
    return
  }
  try {
    await deleteBook(row.bookId)
    ElMessage.success('删除成功')
    await fetchBooks()
  } catch (err) {
    // 409：该图书有在借记录 → 后端返回中文说明，直接展示
    ElMessage.error(extractErrorMessage(err, '删除失败'))
  }
}

onMounted(fetchBooks)
</script>

<style scoped>
.page { width: 100%; }
.search-input { flex: 1 1 240px; max-width: 400px; }
.load-error { margin-bottom: var(--lib-sp-3); }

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
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.18);
}

/* hover 浮层：编辑/删除 */
.book-card-actions {
  position: absolute;
  left: var(--lib-sp-3);
  right: var(--lib-sp-3);
  bottom: 6px;
  display: flex;
  justify-content: center;
  gap: var(--lib-sp-2);
  opacity: 0;
  transform: translateY(6px);
  transition: opacity var(--lib-dur-fast) ease, transform var(--lib-dur-fast) ease;
  pointer-events: none;
}
.book-card:hover .book-card-actions,
.book-card:focus-within .book-card-actions { opacity: 1; transform: translateY(0); pointer-events: auto; }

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
.book-card-price { font-size: var(--lib-font-caption); color: var(--lib-text-3); white-space: nowrap; }

@media (prefers-reduced-motion: reduce) {
  .book-card { transition: none; }
  .book-card-actions { transition: none; }
}
</style>
