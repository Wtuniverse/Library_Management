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
          <FxEmpty text="暂无图书" />
        </template>
        <el-table-column prop="bookId" label="编号" width="70" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">{{ row.bookId }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="name" label="书名" min-width="150" show-overflow-tooltip />
        <el-table-column prop="author" label="作者" min-width="110" show-overflow-tooltip />
        <el-table-column prop="publish" label="出版社" min-width="140" show-overflow-tooltip />
        <el-table-column prop="isbn" label="ISBN" min-width="140" />
        <el-table-column prop="price" label="价格(¥)" width="100" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">
              <FxNumber :value="row.price" />
            </span>
          </template>
        </el-table-column>
        <el-table-column prop="number" label="在馆可借" width="100" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">
              <FxNumber :value="row.number" />
            </span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="openEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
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
  ElCard,
  ElTable,
  ElTableColumn,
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
import FxNumber from '../../fx/FxNumber.vue'

function fxRowClass() {
  return 'fx-shimmer-row fx-stagger-row'
}
function fxRowStyle({ rowIndex }: { rowIndex: number }) {
  return { '--i': String(rowIndex) }
}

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
.load-error { margin: var(--lib-sp-3) var(--lib-sp-4) var(--lib-sp-4); }
</style>
