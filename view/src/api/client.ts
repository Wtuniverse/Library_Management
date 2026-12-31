// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
import axios, { AxiosError } from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

/**
 * 全站唯一 axios 实例。
 * baseURL 解析优先级：
 *   1. VITE_API_BASE_URL（分离部署时显式指定后端地址）
 *   2. 空串（默认）—— 同端口部署：页面由后端托管，API 走相对路径，天然同源
 * 禁止在任何组件里直接写死后端地址。
 */
const client = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || '',
  timeout: 15000,
  headers: { 'Content-Type': 'application/json' },
})

/** 请求拦截器：自动带上 Authorization: Bearer <jwt> */
client.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const jwt = localStorage.getItem('jwt')
  if (jwt) {
    config.headers.Authorization = `Bearer ${jwt}`
  }
  return config
})

/** 401 时清 token 并跳登录页（读者登录页即为 `/`） */
let redirectingToLogin = false
function handleUnauthorized() {
  if (redirectingToLogin) return
  redirectingToLogin = true
  localStorage.removeItem('jwt')
  localStorage.removeItem('role')
  // 用 hash 变化做落点判断：admin 路由回 admin_login，其它回读者登录页
  const isAdminPath = window.location.pathname.startsWith('/admin')
  const target = isAdminPath ? '/admin_login' : '/'
  if (window.location.pathname !== target) {
    window.location.replace(target)
  }
  setTimeout(() => (redirectingToLogin = false), 500)
}

client.interceptors.response.use(
  (response) => response,
  (error: AxiosError) => {
    if (error.response?.status === 401) {
      handleUnauthorized()
    }
    return Promise.reject(error)
  },
)

/** 统一从 axios 错误里提取后端的 { error } 中文说明 */
export function extractErrorMessage(err: unknown, fallback = '操作失败'): string {
  if (axios.isAxiosError(err)) {
    const data = err.response?.data as { error?: string } | string | undefined
    if (typeof data === 'string' && data) return data
    if (data && typeof data === 'object' && typeof data.error === 'string' && data.error) {
      return data.error
    }
    if (err.code === 'ECONNABORTED') return '请求超时，请稍后重试'
    if (!err.response) return '网络异常，请检查后端服务是否已启动'
  }
  if (err instanceof Error && err.message) return err.message
  return fallback
}

export default client
