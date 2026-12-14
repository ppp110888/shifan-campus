import { expect, test, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'

const record = Boolean(process.env.SCREENSHOTS)
const output = '.qa/demo'
async function capture(page: Page, name: string) {
  if (!record) return
  await mkdir(output, { recursive: true })
  await page.screenshot({ path: output + '/' + name + '.png', animations: 'disabled' })
}
test('发布并筛选公告、模拟另一个访问者认领、管理者确认归还', async ({ page, browser }) => {
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  const title = '演示用深绿色保温杯'
  await page.goto('/')
  await expect(page.getByRole('heading', { name: '校园公告', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: '白色无线耳机' })).toBeVisible()
  await capture(page, '01-home')

  const search = page.getByRole('searchbox')
  await search.fill('图书馆')
  await expect(page.getByRole('button', { name: '白色无线耳机' })).toBeVisible()
  await expect(page.getByRole('button', { name: '深色折叠雨伞' })).toHaveCount(0)
  await capture(page, '02-search')
  await search.fill('不存在的搜索项')
  await expect(page.getByText('没有符合条件的公告')).toBeVisible()
  await page.getByRole('button', { name: '清除筛选' }).click()

  await page.getByRole('button', { name: '发布公告', exact: true }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.getByLabel('物品名称').fill(title)
  await dialog.getByLabel('发生日期').fill('2026-12-14')
  await dialog.getByLabel('发现或遗失地点').fill('图书馆三楼服务台')
  await dialog.getByLabel('物品说明').fill('晚自习后在座位旁拾到绿色保温杯，已交服务台。')
  await capture(page, '03-publish')
  await dialog.getByRole('button', { name: '确认发布' }).click()
  await expect(dialog.getByRole('heading', { name: '公告已发布' })).toBeVisible()
  await dialog.getByRole('button', { name: '查看公告' }).click()
  await expect(dialog.getByRole('region', { name: '认领进度' })).toBeVisible()

  const guest = await browser.newPage({ baseURL: 'http://127.0.0.1:18787', viewport: { width: 1366, height: 900 } })
  try {
    await guest.goto('/')
    await guest.getByRole('button', { name: title, exact: true }).click()
    const guestDialog = guest.getByRole('dialog')
    await guestDialog.getByRole('button', { name: '了解流程' }).click()
    await capture(guest, '04-progress')
    await guestDialog.getByRole('button', { name: '提交认领线索' }).click()
    await guestDialog.getByLabel('认领说明').fill('杯盖内侧刻有字母 M，杯底贴着一枚小贴纸。')
    await capture(guest, '05-claim')
    await guestDialog.getByRole('button', { name: '提交登记' }).click()
    await expect(guestDialog.getByText('登记已提交，等待发布者核对。')).toBeVisible()
    await expect(guestDialog.locator('[aria-current=step]')).toContainText('核对交接')
    await capture(guest, '06-pending')
  } finally { await guest.close() }

  await page.reload()
  await page.getByRole('button', { name: '我的发布' }).click()
  await dialog.getByRole('button', { name: title }).click()
  await dialog.getByRole('button', { name: '发布者管理' }).click()
  await dialog.getByRole('button', { name: '校验管理码' }).click()
  await expect(dialog.getByText('杯盖内侧刻有字母 M，杯底贴着一枚小贴纸。')).toBeVisible()
  await capture(page, '07-manage')
  await dialog.getByRole('button', { name: '确认已归还' }).click()
  await expect(dialog.locator('[aria-current=step]')).toContainText('物品归还')
  await expect(dialog.getByText('已确认归还。')).toBeVisible()
  await capture(page, '08-returned')
  expect(errors).toEqual([])
})
test('移动端可筛选和打开详情，页面没有横向溢出', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.getByRole('button', { name: '寻找物品' }).click()
  await expect(page.getByRole('button', { name: '深色折叠雨伞' })).toBeVisible()
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
  await capture(page, '09-mobile')
  await page.getByRole('button', { name: '深色折叠雨伞' }).click()
  await expect(page.getByRole('dialog').getByText('第二教学楼 · 一楼大厅')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})
test('拒绝错误管理码，并发登记仅成功一次，重新开放后可再登记', async ({ request }) => {
  const publish = await request.post('/api/notices', { data: {
    kind: 'found', category: '其他', title: '接口验收测试物品', location: '校内测试点', eventDate: '2020-01-01', description: '这是一条专门验证并发接口的测试记录。',
  }})
  expect(publish.status()).toBe(201)
  const { id, key } = await publish.json()
  const path = '/api/notices/' + id
  const claim = () => request.post(path + '/claims', { data: { note: '补充物品内部不公开的若干核对特征。' } })
  const claims = await Promise.all([claim(), claim()])
  expect(claims.map(response => response.status()).sort()).toEqual([201, 409])
  const denied = await request.post(path + '/manage', { data: { key: crypto.randomUUID() } })
  expect(denied.status()).toBe(403)
  const detail = await (await request.get(path)).json()
  expect(detail.status).toBe('pending')
  expect(detail).not.toHaveProperty('note')
  expect(detail).not.toHaveProperty('owner_hash')
  const reopened = await request.post(path + '/transition', { data: { key, status: 'open' } })
  expect(reopened.status()).toBe(200)
  expect((await claim()).status()).toBe(201)
})
