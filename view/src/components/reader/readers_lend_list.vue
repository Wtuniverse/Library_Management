<template>
  <div class="page">
    <div class="page-head">
      <h2 class="page-title">我的借阅</h2>
      <p class="page-hint">在借的图书可以「归还」或「续借」</p>
    </div>

    <div class="toolbar">
      <el-radio-group v-model="statusFilter" size="default" @change="fetchLends">
        <el-radio-button label="">全部</el-radio-button>
        <el-radio-button label="borrowed">在借</el-radio-button>
        <el-radio-button label="returned">已归还</el-radio-button>
        <el-radio-button label="overdue">逾期</el-radio-button>
      </el-radio-group>
    </div>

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
        <el-table-column prop="id" label="记录编号" width="90" />
        <el-table-column prop="bookname" label="书名" min-width="150" show-overflow-tooltip />
        <el-table-column prop="lendDate" label="借出日期" width="120" />
        <el-table-column prop="dueDate" label="应还日期" width="120" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <el-tag
              :type="stateTag(row)"
              effect="light"
              size="small"
              :class="stateOf(row) === 'overdue' ? 'fx-pulse' : stateOf(row) === 'borrowed' ? 'fx-breath' : ''"
            >{{ stateLabel(row) }}</el-tag>
            <div v-if="stateOf(row) === 'overdue'" class="overdue-days">
              逾期 {{ overdueDays(row) }} 天
            </div>
          </template>
        </el-table-column>
        <el-table-column label="续借次数" width="90">
          <template #default="{ row }">{{ row.renewCount ?? 0 }}</template>
        </el-table-column>
        <el-table-column label="操作" width="170" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'borrowed'">
              <el-button size="small" type="success" @click="handleReturn(row)">归还</el-button>
              <el-button
                size="small"
                type="primary"
                :disabled="row.renewCount >= 2"
                :title="row.renewCount >= 2 ? '续借已达上限（2 次）' : ''"
                @click="handleRenew(row)"
              >
                续借
              </el-button>
            </template>
            <span v-else class="muted">已于 {{ row.returnedAt || '—' }} 归还</span>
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
        <el-button size="small" text @click="fetchLends">重新加载</el-button>
      </el-alert>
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
  ElTag,
  ElAlert,
  ElRadioGroup,
  ElRadioButton,
  ElMessage,
  ElMessageBox,
} from 'element-plus'
import { myLends, overdueDays, recordState, renewLend, returnLend } from '../../api/lends'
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
const statusFilter = ref<LendStatusFilter | ''>('')

function stateOf(row: LendRecord) {
  return recordState(row)
}
function stateLabel(row: LendRecord) {
  const s = stateOf(row)
  return s === 'returned' ? '已归还' : s === 'overdue' ? '逾期' : '在借'
}
function stateTag(row: LendRecord) {
  const s = stateOf(row)
  return s === 'returned' ? 'info' : s === 'overdue' ? 'danger' : 'success'
}
function rowClass({ row }: { row: LendRecord }) {
  return [stateOf(row) === 'overdue' ? 'overdue-row' : '', 'fx-shimmer-row fx-stagger-row']
    .filter(Boolean)
    .join(' ')
}

async function fetchLends() {
  loading.value = true
  loadError.value = ''
  try {
    records.value = await myLends(statusFilter.value || undefined)
  } catch (err) {
    loadError.value = extractErrorMessage(err, '加载借阅记录失败')
    records.value = []
  } finally {
    loading.value = false
  }
}

async function handleReturn(row: LendRecord) {
  try {
    await ElMessageBox.confirm(`确认归还《${row.bookname}》吗？`, '确认归还', {
      confirmButtonText: '确认归还',
      cancelButtonText: '取消',
      type: 'warning',
    })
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

async function handleRenew(row: LendRecord) {
  try {
    await ElMessageBox.confirm(
      `续借《${row.bookname}》将把应还日期延长 14 天（当前已续借 ${row.renewCount ?? 0} 次）。`,
      '确认续借',
      { confirmButtonText: '确认续借', cancelButtonText: '取消', type: 'info' },
    )
  } catch {
    return
  }
  try {
    await renewLend(row.id)
    ElMessage.success('续借成功')
    await fetchLends()
  } catch (err) {
    ElMessage.error(extractErrorMessage(err, '续借失败'))
  }
}

onMounted(fetchLends)
</script>

<style scoped>
.page { width: 100%; }
.page-head { margin-bottom: 12px; }
.page-title { margin: 0 0 4px; font-size: 20px; color: #1f3d7a; }
.page-hint { margin: 0; font-size: 13px; color: #8a94a6; }
.toolbar { margin-bottom: 12px; }
.table-card { border-radius: 10px; }
.load-error { margin-top: 12px; }
.overdue-days { color: #f56c6c; font-size: 12px; font-weight: 600; }
.muted { color: #909399; font-size: 12px; }
:deep(.overdue-row) { color: #c45656; }
</style>
