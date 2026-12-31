<template>
  <div class="app-layout" :class="{ 'is-admin': isAdmin }">
    <!-- 角落漂浮装饰（低透明度几何图形缓动） -->
    <div class="fx-bg-decor" aria-hidden="true">
      <span class="geo geo-a fx-drift"></span>
      <span class="geo geo-b fx-drift" style="animation-delay: -3s"></span>
      <span class="geo geo-c fx-drift" style="animation-delay: -6s"></span>
      <span class="geo geo-d fx-drift" style="animation-delay: -9s"></span>
    </div>

    <header class="topbar" :class="{ 'is-scrolled': scrolled }">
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
        <span class="topbar-sep" aria-hidden="true"></span>
        <el-button size="small" class="lib-btn-ghost-danger topbar-logout" @click="handleLogout">退出登录</el-button>
      </div>
    </header>

    <main class="page-body">
      <RouterView v-slot="{ Component, route: r }">
        <Transition name="fx-page" mode="out-in">
          <component :is="Component" :key="r.fullPath" />
        </Transition>
      </RouterView>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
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

/* 滚动感知：下滑时导航收窄 + 加阴影（rAF 节流） */
const scrolled = ref(false)
let scrollRaf: number | null = null
function onScroll() {
  if (scrollRaf != null) return
  scrollRaf = requestAnimationFrame(() => {
    scrollRaf = null
    scrolled.value = window.scrollY > 8
  })
}

onMounted(async () => {
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
  if (!localStorage.getItem('jwt')) return
  try {
    const info = await me()
    username.value = info.name || info.username
    localStorage.setItem('username', username.value)
  } catch {
    // 401 由 client 拦截器统一处理；其它错误不打断页面
  }
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  if (scrollRaf != null) cancelAnimationFrame(scrollRaf)
})
</script>

<style scoped>
.app-layout {
  position: relative;
  min-height: 100vh;
  background: #f5f7fa;
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow-x: hidden;
  box-sizing: border-box;
}

/* ---------- 角落漂浮装饰 ---------- */
.fx-bg-decor {
  position: fixed;
  inset: 0;
  pointer-events: none;
  z-index: 0;
  overflow: hidden;
}
.geo {
  position: absolute;
  display: block;
  opacity: 0.16;
  border-radius: 12px;
  background: linear-gradient(135deg, #4b8fe0, #7fd3ff);
  filter: blur(0.5px);
}
.geo-a { width: 130px; height: 130px; top: 12%; left: -30px; transform: rotate(18deg); }
.geo-b { width: 90px; height: 90px; bottom: 16%; right: -20px; border-radius: 50%; }
.geo-c { width: 70px; height: 70px; top: 62%; left: 8%; border-radius: 50%; opacity: 0.1; }
.geo-d { width: 110px; height: 110px; bottom: 6%; left: 40%; transform: rotate(-22deg); opacity: 0.09; }
.app-layout.is-admin .geo { background: linear-gradient(135deg, #d9a441, #f5d68a); }

/* ---------- 毛玻璃导航（全站唯一 backdrop-filter） ---------- */
.topbar {
  position: sticky;
  top: 0;
  z-index: 100;
  display: flex;
  align-items: center;
  gap: var(--lib-sp-5);
  height: 64px;
  padding: 0 var(--lib-sp-5);
  color: #fff;
  background: var(--lib-topbar-bg);
  backdrop-filter: blur(14px) saturate(1.35);
  -webkit-backdrop-filter: blur(14px) saturate(1.35);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
  flex-wrap: nowrap;
  overflow: hidden;
  transition: height 0.24s ease, background 0.24s ease, box-shadow 0.24s ease;
}
.topbar.is-scrolled {
  height: 50px;
  background: var(--lib-topbar-bg-scrolled);
  box-shadow: 0 6px 22px rgba(0, 0, 0, 0.28);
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
  padding: 1px 8px;
  border-radius: var(--lib-r-pill);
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
  position: relative;
  color: rgba(255, 255, 255, 0.82);
  text-decoration: none;
  font-size: 14px;
  padding: 8px 12px;
  border-radius: 6px;
  white-space: nowrap;
  transition: background 0.2s, color 0.2s;
}
.nav-link:hover { background: rgba(255, 255, 255, 0.14); color: #fff; }
.nav-link.active { background: rgba(255, 255, 255, 0.22); color: #fff; font-weight: 600; }
.nav-link.active::after {
  content: '';
  position: absolute;
  left: 12px;
  right: 12px;
  bottom: 1px;
  height: 2px;
  border-radius: 2px;
  background: linear-gradient(90deg, #8fd3ff, #fff);
  animation: nav-underline 0.35s ease-out;
}
@keyframes nav-underline {
  from { transform: scaleX(0); opacity: 0; }
  to { transform: scaleX(1); opacity: 1; }
}

.topbar-right {
  display: flex;
  align-items: center;
  gap: var(--lib-sp-3);
  flex-shrink: 0;
}
.topbar-sep {
  width: 1px;
  height: 16px;
  background: rgba(255, 255, 255, 0.25);
  flex-shrink: 0;
}
.topbar-logout { font-size: 13px; }
.username {
  font-size: 14px;
  max-width: 120px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.page-body {
  position: relative;
  z-index: 1;
  flex: 1 1 auto;
  width: 100%;
  box-sizing: border-box;
  padding: var(--lib-sp-6) var(--lib-sp-5);
  max-width: 1280px;
  margin: 0 auto;
}

@media (max-width: 768px) {
  .topbar { padding: 0 10px; gap: 8px; height: 56px; }
  .topbar.is-scrolled { height: 46px; }
  .brand-name { display: none; }
  .nav-link { padding: 6px 8px; font-size: 13px; }
  .username, .topbar-sep { display: none; }
  .page-body { padding: 16px 12px; }
  .geo { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  .geo { animation: none !important; }
  .topbar { transition: none; }
  .nav-link.active::after { animation: none; }
}
</style>

<style>
/* 路由切换转场（非 scoped：Transition 类名需全局） */
.fx-page-enter-active {
  transition: opacity 0.28s ease, transform 0.28s cubic-bezier(0.22, 1, 0.36, 1);
}
.fx-page-leave-active { transition: opacity 0.16s ease, transform 0.16s ease; }
.fx-page-enter-from { opacity: 0; transform: translateY(16px) scale(0.995); }
.fx-page-leave-to { opacity: 0; transform: translateY(-10px) scale(0.998); }

@media (prefers-reduced-motion: reduce) {
  .fx-page-enter-active,
  .fx-page-leave-active { transition: none !important; }
}
</style>
