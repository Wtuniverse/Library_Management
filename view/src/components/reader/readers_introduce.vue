<template>
  <div class="page">
    <!-- ① 欢迎区（视觉锚点） -->
    <div class="page-head wb-head">
      <div class="page-head-main">
        <h2 class="page-title">{{ greeting }}，{{ username || '同学' }} 👋</h2>
        <p class="page-hint" :class="{ 'is-warn': overdueCount > 0 }">{{ headline }}</p>
      </div>
    </div>

    <!-- ② 我的在借摘要卡 -->
    <el-card shadow="never" class="wb-summary fx-hover-lift">
      <div v-if="loading" class="wb-summary-loading">正在加载在借情况…</div>

      <template v-else-if="summary">
        <div class="wb-summary-grid">
          <div class="wb-stat">
            <div class="wb-stat-label">在借</div>
            <div class="wb-stat-value">
              <span class="num-cell">{{ summary.borrowedCount }}</span> <span class="wb-stat-unit">本</span>
            </div>
          </div>
          <div class="wb-stat">
            <div class="wb-stat-label">最近应还</div>
            <div class="wb-stat-value" :class="{ 'is-overdue': summary.earliestOverdue }">
              {{ summary.earliestDue ? summary.earliestDueText : '—' }}
            </div>
          </div>
          <div class="wb-stat">
            <div class="wb-stat-label">状态</div>
            <div class="wb-stat-value">
              <span class="lib-tag" :class="summary.tagClass">
                <template v-if="summary.overdueCount > 0">逾期 {{ summary.overdueCount }} 本</template>
                <template v-else-if="summary.borrowedCount > 0">在借中</template>
                <template v-else>暂无在借</template>
              </span>
            </div>
          </div>
        </div>

        <div v-if="summary.overdueCount > 0" class="wb-warn">
          ⚠️ 有 {{ summary.overdueCount }} 本图书已逾期{{ summary.maxOverdueDays ? ' ' + summary.maxOverdueDays + ' 天' : '' }}，请尽快归还。
          <el-button type="primary" link @click="router.push('/reader/lendlist')">去归还 →</el-button>
        </div>
        <div v-if="summary.pendingReturnCount > 0" class="wb-warn wb-warn--info">
          ⏳ 有 {{ summary.pendingReturnCount }} 本待馆员确认归还。
          <el-button type="primary" link @click="router.push('/reader/lendlist')">查看 →</el-button>
        </div>

        <div class="wb-summary-actions">
          <el-button type="primary" @click="router.push('/reader/lendlist')">去续借 / 归还 →</el-button>
        </div>
      </template>

      <div v-else class="wb-empty">
        <FxEmpty text="登录后查看在借情况" />
        <el-button class="lib-btn-ghost" @click="router.push('/reader/book')">去图书借阅 →</el-button>
      </div>
    </el-card>

    <!-- ③ 快捷入口卡 ×4 -->
    <div class="intro-grid cards-grid fx-stagger">
      <el-card
        shadow="hover"
        class="intro-card fx-hover-lift"
        v-for="(card, i) in cards"
        :key="card.title"
        :style="{ '--i': i }"
        @click="router.push(card.to)"
      >
        <div class="card-icon"><span class="fx-float">{{ card.icon }}</span></div>
        <h3 class="card-title">{{ card.title }}</h3>
        <p class="card-text">{{ card.text }}</p>
      </el-card>
    </div>

    <!-- ④ 使用说明 rules-card（降级到最底部） -->
    <el-card shadow="never" class="rules-card">
      <template #header><span class="rules-title">借阅规则</span></template>
      <ul class="rules-list">
        <li>每位读者可在「图书借阅」中搜索书名、作者或 ISBN，并借阅在馆可借的图书。</li>
        <li>借阅时需选择应还日期，默认借期 14 天，应还日期不能早于今天。</li>
        <li>在「我的借阅」中可查看借阅状态：<span class="lib-tag lib-tag--borrowed">在借</span>
          <span class="lib-tag lib-tag--returning">归还确认中</span>
          <span class="lib-tag lib-tag--returned">已归还</span>
          <span class="lib-tag lib-tag--overdue">逾期</span>（逾期会显示逾期天数）。</li>
        <li>在借的图书可以「申请归还」或「续借」：申请归还后等待馆员确认，可撤销申请；续借会把应还日期延长 14 天，最多续借 2 次，逾期后不可续借。</li>
        <li>图书库存为 0 时显示「无库存」，该图书暂时无法借阅。</li>
        <li>请按时归还，避免产生逾期记录。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElCard, ElButton } from 'element-plus'
import { myLends, overdueDays } from '../../api/lends'
import { me } from '../../api/auth'
import { extractErrorMessage } from '../../api/client'
import type { LendRecord } from '../../api/types'
import FxEmpty from '../../fx/FxEmpty.vue'

const router = useRouter()
const username = ref(localStorage.getItem('username') || '')
const loading = ref(true)
const records = ref<LendRecord[]>([])
const loadFailed = ref(false)

/* 时段问候（纯静态渲染，无动画） */
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

/* 在借 = borrowed + overdue（未归还的都算） */
const openRecords = computed(() => records.value.filter((r) => r.status !== 'returned'))

const overdueCount = computed(() => openRecords.value.filter((r) => overdueDays(r) > 0).length)
/* returning = 读者已申请归还、等馆员确认 */
const pendingReturnCount = computed(() => openRecords.value.filter((r) => r.status === 'returning').length)
const maxOverdueDays = computed(() =>
  openRecords.value.reduce((m, r) => Math.max(m, overdueDays(r)), 0),
)

function formatDue(iso: string): string {
  const [, m, d] = iso.split('-')
  return `${Number(m)}月${Number(d)}日`
}

const summary = computed(() => {
  if (loadFailed.value) return null
  const list = openRecords.value
  const sorted = [...list].sort((a, b) => String(a.dueDate).localeCompare(String(b.dueDate)))
  const earliest = sorted[0]
  const anyOverdue = list.some((r) => overdueDays(r) > 0)
  let tagClass = 'lib-tag--returned'
  if (list.length > 0 && anyOverdue) tagClass = 'lib-tag--overdue fx-pulse'
  else if (list.length > 0) tagClass = 'lib-tag--borrowed fx-breath'
  return {
    borrowedCount: list.length,
    overdueCount: overdueCount.value,
    pendingReturnCount: pendingReturnCount.value,
    maxOverdueDays: maxOverdueDays.value,
    earliestDue: earliest?.dueDate || '',
    earliestDueText: earliest?.dueDate ? formatDue(earliest.dueDate) : '',
    earliestOverdue: earliest ? overdueDays(earliest) > 0 : false,
    tagClass,
  }
})

const headline = computed(() => {
  if (loadFailed.value) return '登录后查看在借情况'
  if (overdueCount.value > 0) {
    return `⚠️ 有 ${overdueCount.value} 本图书已逾期${maxOverdueDays.value ? ' ' + maxOverdueDays.value + ' 天' : ''}，请尽快归还`
  }
  if (openRecords.value.length === 0) return '当前没有在借图书，去图书借阅看看馆藏吧'
  if (pendingReturnCount.value > 0) {
    return `有 ${pendingReturnCount.value} 本待馆员确认归还，最近应还 ${summary.value?.earliestDueText || '—'}`
  }
  return `今天有 ${openRecords.value.length} 本书在借，最近应还 ${summary.value?.earliestDueText || '—'}`
})

const cards = [
  { icon: '📖', title: '图书借阅', text: '按书名、作者或 ISBN 搜索馆藏图书，查看在馆可借数量并借阅。', to: '/reader/book' },
  { icon: '📋', title: '我的借阅', text: '查看我的全部借阅记录与状态，在借图书可归还或续借。', to: '/reader/lendlist' },
  { icon: '👤', title: '个人信息', text: '查看当前登录账号的信息，并可修改登录密码。', to: '/reader/info' },
  { icon: '🔑', title: '修改密码', text: '修改当前登录账号的登录密码。', to: '/reader/repassword' },
]

async function load() {
  loading.value = true
  loadFailed.value = false
  try {
    records.value = await myLends()
  } catch (err) {
    // 401 → 拦截器已跳登录；其它失败 → FxEmpty 空态
    loadFailed.value = true
    void extractErrorMessage(err, '加载在借情况失败')
  } finally {
    loading.value = false
  }
}

onMounted(async () => {
  await load()
  try {
    const info = await me()
    username.value = info.name || info.username
  } catch {
    /* 忽略：沿用 localStorage / 占位 */
  }
})
</script>

<style scoped>
.page { width: 100%; }
.wb-head { margin-bottom: var(--lib-sp-4); }
.is-warn { color: var(--lib-danger) !important; font-weight: var(--lib-w-bold); }

.wb-summary { border-radius: var(--lib-r-md); margin-bottom: var(--lib-sp-4); }
.wb-summary-loading { color: var(--lib-text-3); font-size: var(--lib-font-sub); padding: var(--lib-sp-2) 0; }
.wb-summary-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: var(--lib-sp-4);
}
.wb-stat-label { font-size: var(--lib-font-caption); color: var(--lib-text-3); margin-bottom: var(--lib-sp-1); }
.wb-stat-value { font-size: var(--lib-font-h2); font-weight: var(--lib-w-bold); color: var(--lib-text-1); }
.wb-stat-unit { font-size: var(--lib-font-sub); font-weight: var(--lib-w-regular); color: var(--lib-text-3); }
.wb-stat-value.is-overdue { color: var(--lib-danger); }

.wb-warn {
  margin-top: var(--lib-sp-3);
  padding: var(--lib-sp-2) var(--lib-sp-3);
  border-radius: var(--lib-r-sm);
  background: var(--lib-danger-bg);
  color: var(--lib-danger);
  font-size: var(--lib-font-sub);
}
.wb-warn--info { background: var(--lib-warning-bg); color: var(--lib-warning); }
.wb-summary-actions { margin-top: var(--lib-sp-4); }
.wb-empty { padding: var(--lib-sp-2) 0; }

.intro-grid { margin-bottom: var(--lib-sp-5); }

/* 快捷入口卡网格：≥1024 4 列 / 768–1024 2 列 / <768 1 列（无孤儿卡，尺寸一致） */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: var(--lib-sp-4);
}
@media (max-width: 1023px) { .cards-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 767px)  { .cards-grid { grid-template-columns: 1fr; } }

.intro-card { border-radius: var(--lib-r-md); text-align: center; cursor: pointer; height: 100%; }
.intro-card :deep(.el-card__body) { display: flex; flex-direction: column; align-items: center; height: 100%; }
.card-icon {
  width: 56px;
  height: 56px;
  display: grid;
  place-items: center;
  font-size: 28px;
  margin: 0 auto var(--lib-sp-2);
  border-radius: 16px;
  background: var(--lib-primary-weak);
}
.card-title { margin: var(--lib-sp-2) 0 var(--lib-sp-1); }
.card-text { margin: 0; }
.rules-card { border-radius: var(--lib-r-md); }
.rules-title { display: inline-block; }
.rules-list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 2; color: var(--lib-text-2); }
.rules-list .lib-tag { margin: 0 2px; }

@media (max-width: 640px) {
  .wb-summary-grid { grid-template-columns: 1fr; gap: var(--lib-sp-3); }
}
</style>
