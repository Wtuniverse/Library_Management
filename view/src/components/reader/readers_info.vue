<template>
  <div class="page">
    <div class="page-head page-head--sub">
      <el-button class="lib-back" text @click="goBack">← 返回工作台</el-button>
      <h2 class="page-title">个人信息</h2>
      <p class="page-hint">来自当前登录账号（GET /api/auth/me）</p>
    </div>

    <el-card v-loading="loading" shadow="never" class="info-card fx-hover-lift">
      <el-alert
        v-if="loadError"
        type="error"
        :closable="false"
        show-icon
        :title="loadError"
        class="load-error"
      >
        <el-button size="small" text @click="fetchInfo">重新加载</el-button>
      </el-alert>

      <el-descriptions v-else :column="1" border :label-width="100">
        <el-descriptions-item label="用户名">{{ info.username || '—' }}</el-descriptions-item>
        <el-descriptions-item label="角色">
          <span class="lib-tag lib-tag--borrowed">{{ roleLabel }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="姓名">{{ info.name || '—' }}</el-descriptions-item>
        <el-descriptions-item label="邮箱">{{ info.email || '—' }}</el-descriptions-item>
      </el-descriptions>

      <div class="actions">
        <el-button type="primary" @click="router.push('/reader/repassword')">修改密码</el-button>
        <el-button class="lib-btn-ghost" @click="fetchInfo">刷新</el-button>
      </div>
    </el-card>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElCard, ElDescriptions, ElDescriptionsItem, ElAlert, ElButton } from 'element-plus'
import { me } from '../../api/auth'
import { extractErrorMessage } from '../../api/client'
import type { UserInfo } from '../../api/types'

const router = useRouter()
const loading = ref(false)

function goBack() {
  if (window.history.state?.back) router.back()
  else router.push('/reader/introduce')
}
const loadError = ref('')
const info = ref<UserInfo>({ username: '', role: 'reader' })

const roleLabel = computed(() => (info.value.role === 'admin' ? '管理员' : '读者'))

async function fetchInfo() {
  loading.value = true
  loadError.value = ''
  try {
    info.value = await me()
  } catch (err) {
    loadError.value = extractErrorMessage(err, '加载个人信息失败')
  } finally {
    loading.value = false
  }
}

onMounted(fetchInfo)
</script>

<style scoped>
.page { width: 100%; max-width: 720px; margin: 0 auto; }
.info-card { border-radius: var(--lib-r-md); }
.load-error { margin-bottom: var(--lib-sp-3); }
.actions { margin-top: var(--lib-sp-4); display: flex; gap: var(--lib-sp-2); }
</style>
