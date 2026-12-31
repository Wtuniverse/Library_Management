<!-- @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2 -->
<template>
  <div class="page book-detail">
    <div class="page-head page-head--sub">
      <el-button class="lib-back" text @click="goBack">← 返回书墙</el-button>
    </div>

    <div v-if="loading" class="detail-loading">正在加载图书详情…</div>

    <el-alert
      v-else-if="loadError"
      type="error"
      :closable="false"
      show-icon
      :title="loadError"
      class="load-error"
    >
      <el-button size="small" text @click="fetchBook">重新加载</el-button>
    </el-alert>

    <template v-else-if="book">
      <div class="detail-layout fx-stagger">
        <!-- 左：大封面 -->
        <div class="detail-cover" :style="{ '--i': 0 }">
          <BookCover :book="book" />
          <span v-if="book.number <= 0" class="lib-tag lib-tag--nostock detail-nostock">无库存</span>
        </div>

        <!-- 右：完整信息 -->
        <div class="detail-info" :style="{ '--i': 1 }">
          <h1 class="detail-title">{{ book.name }}</h1>
          <p class="detail-author">{{ book.author || '—' }}</p>

          <el-descriptions :column="1" size="small" border class="detail-desc">
            <el-descriptions-item label="出版社">{{ book.publish || '—' }}</el-descriptions-item>
            <el-descriptions-item label="ISBN">{{ book.isbn || '—' }}</el-descriptions-item>
            <el-descriptions-item label="价格">¥{{ book.price }}</el-descriptions-item>
            <el-descriptions-item label="在馆可借">{{ book.number }} 本</el-descriptions-item>
            <el-descriptions-item label="库存状态">
              <span class="lib-tag" :class="book.number > 0 ? 'lib-tag--borrowed' : 'lib-tag--nostock'">
                {{ book.number > 0 ? '可借阅' : '无库存' }}
              </span>
            </el-descriptions-item>
            <el-descriptions-item v-if="book.category" label="分类">{{ book.category }}</el-descriptions-item>
            <el-descriptions-item v-if="book.description" label="简介">{{ book.description }}</el-descriptions-item>
          </el-descriptions>

          <div class="detail-actions">
            <el-button
              v-if="mode === 'reader'"
              type="primary"
              size="large"
              :disabled="book.number <= 0"
              @click="openLendDialog"
            >{{ book.number > 0 ? '借阅这本书' : '无库存' }}</el-button>

            <!-- admin 视角：编辑入口 + 借阅管理视角 -->
            <template v-else>
              <el-button type="primary" size="large" @click="openEdit">编辑这本书</el-button>
              <el-button size="large" class="lib-btn-ghost" @click="router.push('/admin/book')">返回图书管理</el-button>
              <el-button size="large" class="lib-btn-ghost" @click="router.push('/admin/lendlist')">借阅管理 →</el-button>
            </template>
          </div>

          <p v-if="mode === 'admin'" class="detail-admin-tip">
            管理端视角：可查看馆藏信息；在「图书管理」中对该书执行编辑 / 删除。
          </p>
        </div>
      </div>

      <el-dialog
        v-model="lendDialogVisible"
        title="借阅图书"
        width="460px"
        :close-on-click-modal="false"
        destroy-on-close
      >
        <el-descriptions :column="1" size="small" border class="lend-book-info">
          <el-descriptions-item label="书名">{{ book.name }}</el-descriptions-item>
          <el-descriptions-item label="作者">{{ book.author }}</el-descriptions-item>
          <el-descriptions-item label="ISBN">{{ book.isbn }}</el-descriptions-item>
          <el-descriptions-item label="在馆可借">{{ book.number }}</el-descriptions-item>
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

      <!-- admin：编辑图书弹窗 -->
      <el-dialog
        v-if="mode === 'admin'"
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
    </template>
  </div>
</template>

<script setup lang="ts">
/**
 * components/book_detail.vue — 图书详情页（reader / admin 共用，靠 mode 区分）。
 * 路由：/reader/book/:id（mode=reader）、/admin/book/:id（mode=admin）
 * 数据：GET /api/books/:id
 */
import { onMounted, reactive, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import {
  ElButton,
  ElAlert,
  ElDescriptions,
  ElDescriptionsItem,
  ElDialog,
  ElForm,
  ElFormItem,
  ElDatePicker,
  ElInput,
  ElInputNumber,
  ElMessage,
} from 'element-plus'
import type { FormInstance, FormRules } from 'element-plus'
import { getBook, updateBook } from '../api/books'
import { createLend, isoDatePlus, todayISO } from '../api/lends'
import { extractErrorMessage } from '../api/client'
import type { Book } from '../api/types'
import BookCover from '../fx/BookCover.vue'

const props = withDefaults(defineProps<{ mode?: 'reader' | 'admin' }>(), { mode: 'reader' })

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const loadError = ref('')
const book = ref<Book | null>(null)

const lendDialogVisible = ref(false)
const dueDate = ref('')
const lending = ref(false)

function disabledDate(date: Date) {
  const today = todayISO()
  const d = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  return d < today
}

function bookIdFromRoute(): number {
  const raw = route.params.id
  return Number(Array.isArray(raw) ? raw[0] : raw)
}

async function fetchBook() {
  loading.value = true
  loadError.value = ''
  try {
    const id = bookIdFromRoute()
    if (!Number.isFinite(id)) {
      loadError.value = '无效的图书编号'
      book.value = null
      return
    }
    book.value = await getBook(id)
  } catch (err) {
    loadError.value = extractErrorMessage(err, '加载图书详情失败')
    book.value = null
  } finally {
    loading.value = false
  }
}

function goBack() {
  const wall = props.mode === 'admin' ? '/admin/book' : '/reader/book'
  if (window.history.state?.back) router.back()
  else router.push(wall)
}

function openLendDialog() {
  if (!book.value) return
  if (book.value.number <= 0) {
    ElMessage.warning('该图书无库存，暂时无法借阅')
    return
  }
  dueDate.value = isoDatePlus(14)
  lendDialogVisible.value = true
}

async function confirmLend() {
  if (!book.value) return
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
    await createLend(book.value.bookId, dueDate.value)
    ElMessage.success('借阅成功')
    lendDialogVisible.value = false
    await fetchBook()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '借阅失败'))
  } finally {
    lending.value = false
  }
}

/* ---------- admin：编辑图书 ---------- */
const editVisible = ref(false)
const saving = ref(false)
const editFormRef = ref<FormInstance>()
const editForm = reactive({ name: '', author: '', publish: '', isbn: '', price: 0, number: 0 })
const editRules: FormRules = {
  name: [{ required: true, message: '请输入书名', trigger: 'blur' }],
  author: [{ required: true, message: '请输入作者', trigger: 'blur' }],
  publish: [{ required: true, message: '请输入出版社', trigger: 'blur' }],
  isbn: [{ required: true, message: '请输入 ISBN', trigger: 'blur' }],
  price: [{ required: true, message: '请输入价格', trigger: 'blur' }],
  number: [{ required: true, message: '请输入在馆可借数', trigger: 'blur' }],
}

function openEdit() {
  if (!book.value) return
  editForm.name = book.value.name
  editForm.author = book.value.author
  editForm.publish = book.value.publish
  editForm.isbn = book.value.isbn
  editForm.price = book.value.price
  editForm.number = book.value.number
  editVisible.value = true
}

async function submitEdit() {
  if (!editFormRef.value || !book.value) return
  const valid = await editFormRef.value.validate().catch(() => false)
  if (!valid) return
  saving.value = true
  try {
    await updateBook(book.value.bookId, {
      name: editForm.name,
      author: editForm.author,
      publish: editForm.publish,
      isbn: editForm.isbn,
      price: editForm.price,
      number: editForm.number,
    })
    ElMessage.success('图书信息已更新')
    editVisible.value = false
    await fetchBook()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '更新失败'))
  } finally {
    saving.value = false
  }
}

onMounted(fetchBook)
watch(() => route.params.id, fetchBook)
</script>

<style scoped>
.book-detail { width: 100%; }
.detail-loading { color: var(--lib-text-3); font-size: var(--lib-font-sub); padding: var(--lib-sp-4) 0; }
.load-error { margin-bottom: var(--lib-sp-3); }

.detail-layout {
  display: grid;
  grid-template-columns: 300px minmax(0, 1fr);
  gap: var(--lib-sp-6);
  align-items: start;
  max-width: 900px;
  margin: 0 auto;
  padding-top: var(--lib-sp-2);
}

.detail-cover { position: relative; }
.detail-nostock { position: absolute; top: 10px; right: 10px; background: rgba(244, 244, 245, 0.94) !important; box-shadow: 0 2px 6px rgba(0,0,0,.18); }

.detail-title { margin: 0; font-size: var(--lib-font-h1); font-weight: var(--lib-w-bold); color: var(--lib-text-1); line-height: 1.3; }
.detail-author { margin: var(--lib-sp-2) 0 var(--lib-sp-4); font-size: var(--lib-font-body); color: var(--lib-text-2); }
.detail-desc { margin-bottom: var(--lib-sp-4); }
.detail-actions { display: flex; gap: var(--lib-sp-2); align-items: center; flex-wrap: wrap; }
.detail-admin-tip { margin-top: var(--lib-sp-3); font-size: var(--lib-font-caption); color: var(--lib-text-3); }

.lend-book-info { margin-bottom: var(--lib-sp-4); }
.date-hint { font-size: var(--lib-font-caption); color: var(--lib-text-3); margin-top: var(--lib-sp-1); }

@media (max-width: 767px) {
  .detail-layout { grid-template-columns: 1fr; gap: var(--lib-sp-4); }
  .detail-cover { max-width: 220px; margin: 0 auto; }
}
</style>
