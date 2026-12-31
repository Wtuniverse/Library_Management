import client from './client'
import type { LendRecord } from './types'

export type LendStatusFilter = 'borrowed' | 'returned' | 'overdue'

export interface LendQuery {
  q?: string
  status?: LendStatusFilter | ''
  page?: number
  pageSize?: number
}

/** 逾期判定必须以这为准：status==='borrowed' && dueDate < today(ISO) */
export function todayISO(): string {
  const d = new Date()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** 逾期天数 = today - dueDate（仅 status==='borrowed' 且已过期时 > 0） */
export function overdueDays(record: LendRecord): number {
  if (record.status !== 'borrowed' || !record.dueDate) return 0
  const due = new Date(`${record.dueDate}T00:00:00`)
  const today = new Date(`${todayISO()}T00:00:00`)
  const diff = Math.round((today.getTime() - due.getTime()) / 86400000)
  return diff > 0 ? diff : 0
}

/** 记录的状态标签：在借 / 已归还 / 逾期 */
export function recordState(record: LendRecord): LendStatusFilter {
  if (record.status === 'returned') return 'returned'
  return overdueDays(record) > 0 ? 'overdue' : 'borrowed'
}

/** 今天 + n 天的 ISO 日期（本地时区） */
export function isoDatePlus(days: number): string {
  const d = new Date()
  d.setDate(d.getDate() + days)
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${d.getFullYear()}-${m}-${day}`
}

/** POST /api/lends — 201 { record }；409 已借过 / 400 参数或规则不满足 */
export async function createLend(bookId: number, dueDate?: string): Promise<{ record: LendRecord }> {
  const payload: { bookId: number; dueDate?: string } = { bookId }
  if (dueDate) payload.dueDate = dueDate
  const { data } = await client.post<{ record: LendRecord }>('/api/lends', payload)
  return data
}

/** GET /api/lends/my — 当前登录用户的全部借阅记录（倒序）；可 status 筛选 */
export async function myLends(status?: LendStatusFilter | ''): Promise<LendRecord[]> {
  const params = status ? { status } : undefined
  const { data } = await client.get<LendRecord[]>('/api/lends/my', { params })
  return data
}

/** GET /api/lends — 管理员全量借阅记录，可 q / status / page / pageSize */
export async function allLends(query: LendQuery = {}): Promise<LendRecord[]> {
  const params: Record<string, string | number> = {}
  if (query.q) params.q = query.q
  if (query.status) params.status = query.status
  if (query.page) params.page = query.page
  if (query.pageSize) params.pageSize = query.pageSize
  const { data } = await client.get<LendRecord[] | { items: LendRecord[] }>('/api/lends', { params })
  return Array.isArray(data) ? data : (data.items ?? [])
}

/** POST /api/lends/:id/return — 本人 or admin；归还后 book.number += 1 */
export async function returnLend(id: number): Promise<{ message?: string }> {
  const { data } = await client.post(`/api/lends/${id}/return`)
  return data
}

/** POST /api/lends/:id/renew — 本人；dueDate += 14 天，上限 2 次 */
export async function renewLend(id: number): Promise<{ message?: string }> {
  const { data } = await client.post(`/api/lends/${id}/renew`)
  return data
}

/** DELETE /api/lends/:id — admin */
export async function deleteLend(id: number): Promise<{ message?: string }> {
  const { data } = await client.delete(`/api/lends/${id}`)
  return data
}
