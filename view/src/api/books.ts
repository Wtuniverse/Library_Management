// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
import client from './client'
import type { Book, BookListPage, BookPayload } from './types'

export interface BookQuery {
  /** 在 name / author / isbn 里包含匹配 */
  q?: string
  AvailableOnly?: boolean
  page?: number
  pageSize?: number
}

/**
 * GET /api/books
 * - 不传 page：后端返回全量数组（兼容旧前端）
 * - 传 page：返回 { items, total, page, pageSize }
 */
export async function listBooks(query: BookQuery = {}): Promise<Book[]> {
  const params: Record<string, string | number | boolean> = {}
  if (query.q) params.q = query.q
  if (query.AvailableOnly) params.AvailableOnly = true
  if (query.page) params.page = query.page
  if (query.pageSize) params.pageSize = query.pageSize
  const { data } = await client.get<Book[] | BookListPage>('/api/books', { params })
  return Array.isArray(data) ? data : data.items
}

/** GET /api/books/:id */
export async function getBook(id: number): Promise<Book> {
  const { data } = await client.get<Book>(`/api/books/${id}`)
  return data
}

/** POST /api/books — 201 Book；ISBN 重复 409 */
export async function createBook(payload: BookPayload): Promise<Book> {
  const { data } = await client.post<Book>('/api/books', payload)
  return data
}

/** PUT /api/books/:id — 200 Book */
export async function updateBook(id: number, payload: Partial<BookPayload>): Promise<Book> {
  const { data } = await client.put<Book>(`/api/books/${id}`, payload)
  return data
}

/** DELETE /api/books/:id — 200 { message }；有在借记录 409 */
export async function deleteBook(id: number): Promise<{ message: string }> {
  const { data } = await client.delete<{ message: string }>(`/api/books/${id}`)
  return data
}

/** GET /api/books/check-isbn?isbn= — { exists } */
export async function checkIsbn(isbn: string): Promise<boolean> {
  const { data } = await client.get<{ exists: boolean }>('/api/books/check-isbn', {
    params: { isbn },
  })
  return data.exists
}
