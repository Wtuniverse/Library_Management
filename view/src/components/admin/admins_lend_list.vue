<!-- @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2 -->
<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">借阅管理</h2>
        <p class="page-hint">全部借阅记录：可按状态筛选，可「归还」或「删除」</p>
      </div>
    </div>

    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索书名 / 用户名"
        clearable
        class="search-input"
        size="large"
        @keyup.enter="fetchLends"
        @clear="fetchLends"
      >
        <template #prefix>🔍</template>
      </el-input>
      <el-radio-group v-model="statusFilter" @change="fetchLends">
        <el-radio-button label="">全部</el-radio-button>
        <el-radio-button label="borrowed">在借</el-radio-button>
        <el-radio-button label="returning">待确认</el-radio-button>
        <el-radio-button label="returned">已归还</el-radio-button>
        <el-radio-button label="overdue">逾期</el-radio-button>
      </el-radio-group>
      <el-button class="lib-btn-ghost" @click="fetchLends">刷新</el-button>
    </div>

    <el-alert
      v-if="loadError"
      type="error"
      :closable="false"
      show-icon
      :title="loadError"
      class="load-error"
    >
      <el-button size="small" text @click="fetchLends">重新加载</el-button>
    </el-alert>

    <el-card shadow="never" class="table-card">
      <el-table
        v-loading="loading"
        :data="records"
        stripe
        style="width: 100%"
        empty-text=""
        :row-class-name="rowClass"
        :row-style="fxRowStyle"
      >
        <template #empty>
          <FxEmpty text="暂无借阅记录" />
        </template>
        <el-table-column prop="id" label="编号" width="70" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="bookname" label="书名" min-width="140" show-overflow-tooltip />
        <el-table-column prop="username" label="借阅人" width="110" />
        <el-table-column prop="lendDate" label="借出日期" width="110" />
        <el-table-column prop="dueDate" label="应还日期" width="110" />
        <el-table-column label="状态" width="130">
          <template #default="{ row }">
            <span class="lib-tag" :class="stateTagClass(row)">{{ stateLabel(row) }}</span>
            <div v-if="stateOf(row) === 'overdue'" class="overdue-days">
              逾期 {{ overdueDays(row) }} 天
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <el-button
              v-if="row.status === 'borrowed' || row.status === 'returning'"
              size="small"
              type="primary"
              @click="handleReturn(row)"
            >确认归还</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>

    </el-card>
  </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import {
  ElCard,
  ElTable,
  ElTableColumn,
  ElButton,
  ElInput,
  ElAlert,
  ElRadioGroup,
  ElRadioButton,
  ElMessage,
  ElMessageBox,
} from 'element-plus'
import { allLends, deleteLend, overdueDays, recordState, returnLend } from '../../api/lends'
import type { LendStatusFilter } from '../../api/lends'
import { extractErrorMessage } from '../../api/client'
import type { LendRecord } from '../../api/types'
import FxEmpty from '../../fx/FxEmpty.vue'

function fxRowStyle({ rowIndex }: { rowIndex: number }) {
  return { '--i': String(rowIndex) }
}

const records = ref<LendRecord[]>([])
const loading = ref(false)
const loadError = ref('')
const keyword = ref('')
const statusFilter = ref<LendStatusFilter | ''>('')

function stateOf(row: LendRecord) {
  return recordState(row)
}
function stateLabel(row: LendRecord) {
  const s = stateOf(row)
  if (s === 'returned') return '已归还'
  if (s === 'overdue') return '逾期'
  if (s === 'returning') return '待确认归还'
  return '在借'
}
/** 四态标签类：在借绿呼吸 / 待确认琥珀 / 已归还灰 / 逾期红脉动 */
function stateTagClass(row: LendRecord) {
  const s = stateOf(row)
  if (s === 'returned') return 'lib-tag--returned'
  if (s === 'overdue') return 'lib-tag--overdue fx-pulse'
  if (s === 'returning') return 'lib-tag--returning fx-breath'
  return 'lib-tag--borrowed fx-breath'
}
/** 待确认归还记录：整行高亮（琥珀底） */
function rowClass({ row }: { row: LendRecord }) {
  return [
    row.status === 'returning' ? 'returning-row' : '',
    stateOf(row) === 'overdue' ? 'overdue-row' : '',
    'fx-shimmer-row fx-stagger-row',
  ]
    .filter(Boolean)
    .join(' ')
}

async function fetchLends() {
  loading.value = true
  loadError.value = ''
  try {
    records.value = await allLends({
      q: keyword.value.trim() || undefined,
      status: statusFilter.value || undefined,
    })
  } catch (err) {
    loadError.value = extractErrorMessage(err, '加载借阅记录失败')
    records.value = []
  } finally {
    loading.value = false
  }
}

async function handleReturn(row: LendRecord) {
  try {
    await ElMessageBox.confirm(
      `确认将《${row.bookname}》（借阅人：${row.username}）标记为已归还吗？` +
        (row.status === 'returning' ? '该记录已由读者申请归还。' : ''),
      '确认归还',
      { confirmButtonText: '确认归还', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await returnLend(row.id)
    ElMessage.success('归还成功')
    await fetchLends()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '归还失败'))
  }
}

async function handleDelete(row: LendRecord) {
  try {
    await ElMessageBox.confirm(
      `确定删除《${row.bookname}》的借阅记录吗？` +
        (row.status === 'borrowed' || row.status === 'returning'
          ? '该记录仍在借，删除后将回补库存。'
          : ''),
      '确认删除',
      { confirmButtonText: '确认删除', cancelButtonText: '取消', type: 'warning' },
    )
  } catch {
    return
  }
  try {
    await deleteLend(row.id)
    ElMessage.success('删除成功')
    await fetchLends()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '删除失败'))
  }
}

onMounted(fetchLends)
</script>

<style scoped>
.page { width: 100%; }
.search-input { flex: 1 1 200px; max-width: 320px; }
.load-error { margin-bottom: var(--lib-sp-3); }
:deep(.returning-row) { background: var(--lib-warning-bg) !important; }
:deep(.returning-row td.el-table__cell) { background: var(--lib-warning-bg) !important; }
</style>
