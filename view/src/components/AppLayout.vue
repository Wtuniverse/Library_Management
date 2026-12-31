<template>
  <div class="app-layout">
    <header class="topbar">
      <div class="brand" @click="goHome">
        <span class="brand-mark">📚</span>
        <span class="brand-name">图书管理系统</span>
        <span class="brand-tag">{{ isAdmin ? '管理端' : '读者端' }}</span>
      </div>

      <nav class="nav-links">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="nav-link"
          :class="{ active: isActive(item.to) }"
        >{{ item.label }}</RouterLink>
      </nav>

      <div class="topbar-right">
        <span class="username" :title="username">{{ username || '—' }}</span>
        <el-button size="small" type="danger" plain @click="handleLogout">退出登录</el-button>
      </div>
    </header>

    <main class="page-body">
      <RouterView />
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { RouterLink, RouterView, useRoute, useRouter } from 'vue-router'
import { ElButton } from 'element-plus'
import { me } from '../api/auth'
import { clearSession } from '../api/auth'

const route = useRoute()
const router = useRouter()

const isAdmin = computed(() => route.path.startsWith('/admin'))
const username = ref(localStorage.getItem('username') || '')

const navItems = computed(() =>
  isAdmin.value
    ? [
        { to: '/admin/introduce', label: '系统介绍' },
        { to: '/admin/book', label: '图书管理' },
        { to: '/admin/bookadd', label: '新增图书' },
        { to: '/admin/lendlist', label: '借阅管理' },
        { to: '/admin/repassword', label: '修改密码' },
      ]
    : [
        { to: '/reader/introduce', label: '首页' },
        { to: '/reader/book', label: '图书借阅' },
        { to: '/reader/lendlist', label: '我的借阅' },
        { to: '/reader/info', label: '个人信息' },
        { to: '/reader/repassword', label: '修改密码' },
      ],
)

function isActive(to: string) {
  return route.path === to || route.path.startsWith(to + '/')
}

function goHome() {
  router.push(isAdmin.value ? '/admin/introduce' : '/reader/introduce')
}

function handleLogout() {
  clearSession()
  localStorage.removeItem('username')
  router.push(isAdmin.value ? '/admin_login' : '/')
}

onMounted(async () => {
  if (!localStorage.getItem('jwt')) return
  try {
    const info = await me()
    username.value = info.name || info.username
    localStorage.setItem('username', username.value)
  } catch {
    // 401 由 client 拦截器统一处理；其它错误不打断页面
  }
})
</script>

<style scoped>
.app-layout {
  min-height: 100vh;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow-x: hidden;
  box-sizing: border-box;
}

.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: 16px;
  height: 56px;
  padding: 0 20px;
  background: #1f3d7a;
  color: #fff;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.15);
  flex-wrap: nowrap;
  overflow: hidden;
}

.brand {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
  white-space: nowrap;
  flex-shrink: 0;
}
.brand-mark { font-size: 20px; }
.brand-name { font-size: 16px; font-weight: 600; }
.brand-tag {
  font-size: 11px;
  padding: 1px 6px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.2);
}

.nav-links {
  display: flex;
  align-items: center;
  gap: 4px;
  flex: 1 1 auto;
  overflow-x: auto;
  white-space: nowrap;
  scrollbar-width: none;
}
.nav-links::-webkit-scrollbar { display: none; }

.nav-link {
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 14px;
  padding: 6px 10px;
  border-radius: 6px;
  white-space: nowrap;
  transition: background 0.2s, color 0.2s;
}
.nav-link:hover { background: rgba(255, 255, 255, 0.14); color: #fff; }
.nav-link.active { background: rgba(255, 255, 255, 0.22); color: #fff; font-weight: 600; }

.topbar-right {
  display: flex;
  align-items: center;
  gap: 10px;
  flex-shrink: 0;
}
.username {
  font-size: 14px;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-body {
  flex: 1 1 auto;
  width: 100%;
  box-sizing: border-box;
  padding: 20px;
  max-width: 1280px;
  margin: 0 auto;
}

@media (max-width: 768px) {
  .topbar { padding: 0 10px; gap: 8px; }
  .brand-name { display: none; }
  .nav-link { padding: 6px 6px; font-size: 13px; }
  .username { display: none; }
  .page-body { padding: 12px; }
}
</style>
