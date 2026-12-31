// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
import client from './client'
import type { LoginResult, UserInfo } from './types'

export interface RegisterPayload {
  username: string
  password: string
  email: string
}

export interface ChangePasswordPayload {
  oldPassword: string
  newPassword: string
}

/** POST /api/auth/register — 201 { message }；用户名重复 409 */
export async function register(payload: RegisterPayload): Promise<{ message: string }> {
  const { data } = await client.post<{ message: string }>('/api/auth/register', payload)
  return data
}

/** POST /api/auth/login — 200 { token, user } */
export async function login(username: string, password: string): Promise<LoginResult> {
  const { data } = await client.post<LoginResult>('/api/auth/login', { username, password })
  return data
}

/** POST /api/auth/admin/login — 200 { token, user } */
export async function adminLogin(username: string, password: string): Promise<LoginResult> {
  const { data } = await client.post<LoginResult>('/api/auth/admin/login', { username, password })
  return data
}

/** POST /api/auth/admin/register — 201 { message }；securityCode 必须等于 ADMIN_SECURITY_CODE */
export async function adminRegister(
  username: string,
  password: string,
  securityCode: string,
): Promise<{ message: string }> {
  const { data } = await client.post<{ message: string }>('/api/auth/admin/register', {
    username,
    password,
    securityCode,
  })
  return data
}

/** GET /api/auth/me — { username, role, email?, name? } */
export async function me(): Promise<UserInfo> {
  const { data } = await client.get<UserInfo>('/api/auth/me')
  return data
}

/** POST /api/auth/change-password — 200 { message }；旧密码错 400 */
export async function changePassword(payload: ChangePasswordPayload): Promise<{ message: string }> {
  const { data } = await client.post<{ message: string }>('/api/auth/change-password', payload)
  return data
}

/** 登录成功后的本地会话写入（jwt + role 双写，退出要两个都删） */
export function saveSession(token: string, role: string) {
  localStorage.setItem('jwt', token)
  localStorage.setItem('role', role)
}

/** 退出登录：删 jwt 与 role（旧代码删 token 是 bug） */
export function clearSession() {
  localStorage.removeItem('jwt')
  localStorage.removeItem('role')
}
