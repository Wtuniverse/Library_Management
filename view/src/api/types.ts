// @author Kang zeyu (Wtuniverse) · https://github.com/Wtuniverse/Lib-management #57b6e50af8fa76f2
// 契约类型：唯一事实源 docs/api-contract.md

/** 角色：契约统一用 reader | admin（旧 'user' 已弃用） */
export type Role = 'reader' | 'admin'

export interface Book {
  bookId: number
  name: string
  author: string
  publish: string
  isbn: string
  price: number
  /** 在馆可借册数（非负整数） */
  number: number
  category?: string
  description?: string
  /** 封面相对路径（covers/{isbn}.jpg）；空串 = 前端生成封面兜底 */
  cover?: string
}

/** 新增/编辑书的表单载荷 */
export interface BookPayload {
  name: string
  author: string
  publish: string
  isbn: string
  price: number
  number: number
  category?: string
  description?: string
  cover?: string
}

/** 三态（business-rules v1）：borrowed → returning → returned */
export type LendStatus = 'borrowed' | 'returning' | 'returned'

export interface LendRecord {
  /** 借阅记录主键（自增整数） */
  id: number
  bookId: number
  bookname: string
  username: string
  lendDate: string
  /** 应还日期（旧字段名 returnDate 已统一改名 dueDate） */
  dueDate: string
  status: LendStatus
  /** 实际归还日期，未还为 null */
  returnedAt: string | null
  renewCount: number
  /** 后端可选返回的逾期天数 */
  overdueDays?: number
}

export interface UserInfo {
  username: string
  role: Role
  email?: string
  name?: string
}

export interface LoginResult {
  token: string
  user: { username: string; role: Role }
}

/** GET /api/books 无 page 参数时的全量数组；带 page 时为分页对象 */
export interface BookListPage {
  items: Book[]
  total: number
  page: number
  pageSize: number
}
