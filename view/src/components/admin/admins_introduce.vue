<template>
  <div class="page">
    <!-- ① 欢迎区 -->
    <div class="page-head wb-head">
      <div class="page-head-main">
        <h2 class="page-title">{{ greeting }}，{{ username || '管理员' }} 👋</h2>
        <p class="page-hint">管理端工作台 · 今日借阅概览</p>
      </div>
    </div>

    <!-- ② 运营摘要卡 -->
    <el-card shadow="never" class="wb-summary fx-hover-lift">
      <div v-if="loading" class="wb-summary-loading">正在加载借阅概览…</div>

      <template v-else-if="summary">
        <div class="wb-summary-grid">
          <div class="wb-stat">
            <div class="wb-stat-label">待归还</div>
            <div class="wb-stat-value">
              <span class="num-cell">{{ summary.openCount }}</span> <span class="wb-stat-unit">条</span>
            </div>
          </div>
          <div class="wb-stat">
            <div class="wb-stat-label">其中逾期</div>
            <div class="wb-stat-value" :class="{ 'is-overdue': summary.overdueCount > 0 }">
              {{ summary.overdueCount }}
            </div>
          </div>
          <div class="wb-stat">
            <div class="wb-stat-label">今日应还</div>
            <div class="wb-stat-value">{{ summary.dueTodayCount }} 条</div>
          </div>
        </div>

        <div v-if="summary.returningCount > 0" class="wb-warn wb-warn--info">
          ⏳ 有 {{ summary.returningCount }} 条「待确认归还」记录等待处理。
          <el-button type="primary" link @click="router.push('/admin/lendlist')">去确认 →</el-button>
        </div>

        <div v-if="summary.overdueCount > 0" class="wb-warn">
          ⚠️ 有 {{ summary.overdueCount }} 条借阅记录已逾期，请到借阅管理跟进。
          <el-button type="primary" link @click="router.push('/admin/lendlist')">去借阅管理 →</el-button>
        </div>

        <div class="wb-summary-actions">
          <el-button type="primary" @click="router.push('/admin/lendlist')">查看借阅管理 →</el-button>
        </div>
      </template>

      <!-- 接口失败 / 权限不足：优雅降级为入口链接（不把错误顶到主视觉） -->
      <div v-else class="wb-empty">
        <p class="wb-empty-tip">暂无借阅概览数据</p>
        <el-button class="lib-btn-ghost" @click="router.push('/admin/lendlist')">查看借阅管理 →</el-button>
      </div>
    </el-card>

    <!-- ③ 快捷入口卡 ×3 -->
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

    <!-- ④ 管理端功能说明（最底部） -->
    <el-card shadow="never" class="rules-card">
      <template #header><span class="rules-title">管理端功能说明</span></template>
      <ul class="rules-list">
        <li><strong>图书管理</strong>：搜索图书，编辑书名 / 作者 / 出版社 / 价格 / 在馆可借数，删除图书（有在借记录时会被拒绝）；新增图书在页头右侧。</li>
        <li><strong>借阅管理</strong>：查看全部借阅记录，按「在借 / 待确认 / 已归还 / 逾期」筛选；对「待确认归还」或「在借」记录点「确认归还」，也可删除记录。</li>
        <li><strong>修改密码</strong>：在右上角用户菜单里修改当前管理员账号的密码。</li>
      </ul>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElCard, ElButton } from 'element-plus'
import { allLends } from '../../api/lends'
import { me } from '../../api/auth'
import type { LendRecord } from '../../api/types'

const router = useRouter()
const username = ref(localStorage.getItem('username') || '')
const loading = ref(true)
const records = ref<LendRecord[]>([])
const failed = ref(false)

/* 时段问候（纯静态渲染，无动画） */
const greeting = computed(() => {
  const h = new Date().getHours()
  if (h < 6) return '夜深了'
  if (h < 12) return '上午好'
  if (h < 14) return '中午好'
  if (h < 18) return '下午好'
  return '晚上好'
})

function dueDaysOf(r: LendRecord): number {
  const due = new Date(`${r.dueDate}T00:00:00`)
  const now = new Date()
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  return Math.round((today.getTime() - due.getTime()) / 86400000)
}

const summary = computed(() => {
  if (failed.value) return null
  const open = records.value.filter((r) => r.status !== 'returned')
  const overdue = open.filter((r) => dueDaysOf(r) > 0)
  const todayIso = new Date().toISOString().slice(0, 10)
  const dueToday = open.filter((r) => r.dueDate === todayIso)
  const returningCount = records.value.filter((r) => r.status === 'returning').length
  return { openCount: open.length, overdueCount: overdue.length, dueTodayCount: dueToday.length, returningCount }
})

const cards = [
  { icon: '📚', title: '图书管理', text: '搜索、编辑、删除馆藏图书；可新增图书。', to: '/admin/book' },
  { icon: '🔄', title: '借阅管理', text: '查看全部借阅记录，按状态筛选，可归还或删除。', to: '/admin/lendlist' },
  { icon: '🔑', title: '修改密码', text: '修改当前管理员账号的登录密码。', to: '/admin/repassword' },
]

async function load() {
  loading.value = true
  failed.value = false
  try {
    records.value = await allLends()
  } catch {
    failed.value = true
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
    /* 忽略 */
  }
})
</script>

<style scoped>
.page { width: 100%; }
.wb-head { margin-bottom: var(--lib-sp-4); }

.wb-summary { border-radius: var(--lib-r-md); margin-bottom: var(--lib-sp-4); }
.wb-summary-loading { color: var(--lib-text-3); font-size: var(--lib-font-sub); padding: var(--lib-sp-2) 0; }
.wb-summary-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: var(--lib-sp-4); }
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
.wb-empty-tip { margin: 0 0 var(--lib-sp-2); color: var(--lib-text-3); font-size: var(--lib-font-sub); }

.intro-grid { margin-bottom: var(--lib-sp-5); }

/* 快捷入口卡网格：≥1024 3 列 / <1024 2 列 / <768 1 列 */
.cards-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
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
.rules-title {
  position: relative;
  padding-left: var(--lib-sp-3);
  display: inline-block;
  font-weight: var(--lib-w-bold);
  color: var(--lib-text-1);
  font-size: var(--lib-font-h3);
}
.rules-title::before {
  content: '';
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 4px;
  height: 16px;
  border-radius: 2px;
  background: var(--lib-primary-grad);
}
.rules-list { margin: 0; padding-left: 20px; font-size: 14px; line-height: 2; color: var(--lib-text-2); }

@media (max-width: 640px) {
  .wb-summary-grid { grid-template-columns: 1fr; gap: var(--lib-sp-3); }
}
</style>
