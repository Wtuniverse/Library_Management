<template>
  <div class="page">
    <div class="page-head">
      <div class="page-head-main">
        <h2 class="page-title">我的借阅</h2>
        <p class="page-hint">在借的图书可以「归还」或「续借」</p>
      </div>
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
        <el-table-column prop="id" label="编号" width="70" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">{{ row.id }}</span>
          </template>
        </el-table-column>
        <el-table-column prop="bookname" label="书名" min-width="150" show-overflow-tooltip />
        <el-table-column prop="lendDate" label="借出日期" width="120" />
        <el-table-column prop="dueDate" label="应还日期" width="120" />
        <el-table-column label="状态" width="120">
          <template #default="{ row }">
            <span class="lib-tag" :class="stateTagClass(row)">
              {{ stateLabel(row) }}
            </span>
            <div v-if="stateOf(row) === 'overdue'" class="overdue-days">
              逾期 {{ overdueDays(row) }} 天
            </div>
          </template>
        </el-table-column>
        <el-table-column label="续借次数" width="110" align="right" header-align="right" class-name="num-col">
          <template #default="{ row }">
            <span class="num-cell">{{ row.renewCount ?? 0 }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <template v-if="row.status === 'borrowed'">
              <el-button size="small" type="primary" @click="handleReturn(row)">归还</el-button>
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
/** §7 四态标签类（在借带 fx-breath、逾期带 fx-pulse） */
function stateTagClass(row: LendRecord) {
  const s = stateOf(row)
  if (s === 'returned') return 'lib-tag--returned'
  if (s === 'overdue') return 'lib-tag--overdue fx-pulse'
  return 'lib-tag--borrowed fx-breath'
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
.load-error { margin: var(--lib-sp-3) var(--lib-sp-4) var(--lib-sp-4); }
</style>
