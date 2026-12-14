import { z } from 'zod'

export const kinds = ['found', 'lost'] as const
export const categories = ['数码设备', '随身物品', '证件卡类', '书籍文具', '其他'] as const
export const statuses = ['open', 'pending', 'returned'] as const
export const statusLabels = { open: '待认领', pending: '待交接', returned: '已归还' } as const
export const kindLabels = { found: '捡到物品', lost: '寻找物品' } as const

export const postSchema = z.object({
  kind: z.enum(kinds),
  category: z.enum(categories),
  title: z.string().trim().min(2).max(32),
  location: z.string().trim().min(2).max(40),
  eventDate: z.iso.date(),
  description: z.string().trim().min(8).max(320),
}).strict()

export type PostInput = z.infer<typeof postSchema>
export type Status = typeof statuses[number]
export type Notice = PostInput & { id: string; status: Status; createdAt: string; photo: string | null }
export type Ticket = { id: string; key: string; title: string }
export const claimSchema = z.object({ note: z.string().trim().min(8).max(240) }).strict()
export const keySchema = z.object({ key: z.uuid() }).strict()
export const transitionSchema = keySchema.extend({ status: z.enum(['open', 'returned']) })
export const filterSchema = z.object({
  kind: z.enum(kinds).optional(),
  category: z.enum(categories).optional(),
  status: z.enum(statuses).optional(),
  q: z.string().trim().max(50).optional(),
})
export type Filters = z.infer<typeof filterSchema>
