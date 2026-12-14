import type { Filters, Notice, PostInput, Status, Ticket } from '../shared/model'

async function request<T>(path: string, method = 'GET', body?: object): Promise<T> {
  const response = await fetch('/api/notices' + path, {
    method, headers: body ? { 'Content-Type': 'application/json' } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  if (!response.ok) {
    const detail = await response.json().catch(() => null) as { error?: string } | null
    throw new Error(detail?.error ?? '请求失败，请稍后重试。')
  }
  return response.json()
}
const byId = (id: string) => '/' + encodeURIComponent(id)
export const api = {
  list(filters: Filters = {}) {
    const query = new URLSearchParams()
    for (const [key, value] of Object.entries(filters)) if (value) query.set(key, value)
    return request<Notice[]>('?' + query)
  },
  detail: (id: string) => request<Notice>(byId(id)),
  publish: (body: PostInput) => request<Ticket>('', 'POST', body),
  claim: (id: string, note: string) => request<{ status: Status }>(byId(id) + '/claims', 'POST', { note }),
  manage: (id: string, key: string) => request<{ status: Status; note: string | null }>(byId(id) + '/manage', 'POST', { key }),
  transition: (id: string, key: string, status: 'open' | 'returned') =>
    request<{ status: Status }>(byId(id) + '/transition', 'POST', { key, status }),
}
