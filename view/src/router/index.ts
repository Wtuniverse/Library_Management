// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
import { createRouter, createWebHistory } from 'vue-router'
import type { RouteLocationNormalized } from 'vue-router'

/**
 * 路由约定（保留原有 6 组路径，不改名）：
 *   /                            读者登录 / 注册
 *   /admin_login                 管理员登录 / 注册
 *   /reader/{introduce,book,lendlist,info,repassword}
 *   /admin/{introduce,book,bookadd,lendlist,repassword}
 *
 * 守卫约定：
 *   未登录访问 /reader/* 或 /admin/*  -> 跳对应登录页
 *   role 不匹配                       -> 跳对应登录页
 */
const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/',
      name: 'index',
      meta: { public: true, guestOnly: true },
      component: () => import('../views/index.vue'),
    },
    {
      path: '/admin_login',
      name: 'admin_login',
      meta: { public: true, guestOnly: true },
      component: () => import('../views/admin_login.vue'),
    },
    {
      path: '/reader',
      name: 'reader',
      component: () => import('../views/reader_main.vue'),
      meta: { requiresAuth: true, role: 'reader' },
      redirect: '/reader/introduce',
      children: [
        { path: 'introduce', name: 'reader_introduce', component: () => import('../components/reader/readers_introduce.vue') },
        { path: 'book', name: 'reader_book', component: () => import('../components/reader/readers_books.vue') },
        { path: 'book/:id', name: 'reader_book_detail', props: { mode: 'reader' }, component: () => import('../components/book_detail.vue') },
        { path: 'lendlist', name: 'reader_lendlist', component: () => import('../components/reader/readers_lend_list.vue') },
        { path: 'info', name: 'reader_info', component: () => import('../components/reader/readers_info.vue') },
        { path: 'repassword', name: 'reader_repassword', component: () => import('../components/repasswd.vue') },
      ],
    },
    {
      path: '/admin',
      name: 'admin',
      component: () => import('../views/admin_main.vue'),
      meta: { requiresAuth: true, role: 'admin' },
      redirect: '/admin/introduce',
      children: [
        { path: 'introduce', name: 'admin_introduce', component: () => import('../components/admin/admins_introduce.vue') },
        { path: 'book', name: 'admin_book', component: () => import('../components/admin/admins_books.vue') },
        { path: 'book/:id', name: 'admin_book_detail', props: { mode: 'admin' }, component: () => import('../components/book_detail.vue') },
        { path: 'bookadd', name: 'admin_bookadd', component: () => import('../components/admin/admins_books_add.vue') },
        { path: 'lendlist', name: 'admin_lendlist', component: () => import('../components/admin/admins_lend_list.vue') },
        { path: 'repassword', name: 'admin_repassword', component: () => import('../components/repasswd.vue') },
      ],
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
})

function isLoggedIn(): boolean {
  return !!localStorage.getItem('jwt')
}

function currentRole(): string {
  return localStorage.getItem('role') || ''
}

function requiredRole(to: RouteLocationNormalized): string | undefined {
  const matched = to.matched
  for (let i = matched.length - 1; i >= 0; i--) {
    const role = matched[i].meta?.role as string | undefined
    if (role) return role
  }
  return undefined
}

router.beforeEach((to) => {
  const role = requiredRole(to)
  const loggedIn = isLoggedIn()

  if (role) {
    // 未登录 -> 对应登录页
    if (!loggedIn) {
      const target = role === 'admin' ? '/admin_login' : '/'
      return { path: target, query: { redirect: to.fullPath } }
    }
    // 已登录但 role 不匹配 -> 跳该角色自己的登录页
    if (currentRole() !== role) {
      const target = role === 'admin' ? '/admin_login' : '/'
      return { path: target }
    }
  }

  // 已登录的人访问登录页，直接送进各自的首页
  if (to.meta?.guestOnly && loggedIn) {
    const r = currentRole()
    if (to.path === '/admin_login' && r === 'admin') return { path: '/admin/introduce' }
    if (to.path === '/' && r === 'reader') return { path: '/reader/introduce' }
  }

  return true
})

/**
 * 主题皮肤（design-spec §0 / §1.2）：把 theme-reader / theme-admin 挂到 <html>。
 * 按「目标路由」判断（不看登录态）：/admin* 与 /admin_login → 金调；其余（/ 与 /reader*）→ 蓝调。
 * 登录页本身也有主题：读者登录 `/` 蓝、管理员登录 /admin_login 金。
 */
export function applyThemeClass(path: string) {
  if (typeof document === 'undefined') return
  const isAdminTheme = path.startsWith('/admin')
  const cls = document.documentElement.classList
  cls.toggle('theme-admin', isAdminTheme)
  cls.toggle('theme-reader', !isAdminTheme)
}

router.afterEach((to) => {
  applyThemeClass(to.path)
})

// 首次进入时立即挂上一套（beforeEach 之后 afterEach 之前可能无主题，先兜底）
applyThemeClass(window.location.pathname || '/')

export default router
