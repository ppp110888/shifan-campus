import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { mount } from '@vue/test-utils'
import { createElement } from 'react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import type { Notice } from '../../shared/model'
import FilterPanel from './FilterPanel.vue'
import ItemArt from './ItemArt.vue'
import ItemCard from './ItemCard.vue'
import ModalShell from './ModalShell.vue'
import { Progress } from './Progress'
import PublishForm from './PublishForm.vue'
import ReactProgress from './ReactProgress.vue'
import NoticeDetail from './NoticeDetail.vue'

const item: Notice = { id: 'one', kind: 'found', category: '数码设备', title: '无线耳机', location: '图书馆',
  eventDate: '2026-12-13', createdAt: '2026-12-13T08:00:00Z', description: '在一楼发现一个浅色耳机盒。', status: 'open', photo: 'earbuds' }
afterEach(() => cleanup())

describe('显示与筛选', () => {
  it('卡片输出状态、日期和查看事件', async () => {
    const card = mount(ItemCard, { props: { item } })
    expect(card.text()).toContain('待认领')
    expect(card.get('time').attributes('datetime')).toBe(item.eventDate)
    await card.get('.item-link').trigger('click')
    expect(card.emitted('open')).toEqual([[item.id]])
  })
  it('按已知图片类型渲染，未知值使用分类图示', () => {
    expect(mount(ItemArt, { props: { item } }).attributes('data-art')).toBe('earbuds')
    expect(mount(ItemArt, { props: { item: { ...item, photo: 'unknown' } } }).attributes('data-art')).toBe('generic')
  })
  it('类型、关键词和分类筛选分别发出补丁', async () => {
    const panel = mount(FilterPanel, { props: { filters: {} } })
    expect(panel.get('button').attributes('aria-pressed')).toBe('true')
    await panel.findAll('button')[1].trigger('click')
    await panel.get('input').setValue('图书馆')
    await panel.findAll('select')[0].setValue('数码设备')
    expect(panel.emitted('change')).toEqual([[{ kind: 'found' }], [{ q: '图书馆' }], [{ category: '数码设备' }]])
  })
})
describe('发布与详情', () => {
  it('无效草稿显示错误，有效草稿传出规范化数据', async () => {
    const form = mount(PublishForm, { props: { busy: false } })
    await form.trigger('submit')
    expect(form.find('[role=alert]').exists()).toBe(true)
    const [title, location] = form.findAll('input[type=text], input:not([type])')
    await title.setValue(' 无线耳机 ')
    await location.setValue('图书馆')
    await form.get('textarea').setValue('在图书馆入口发现一个耳机盒。')
    await form.trigger('submit')
    expect(form.emitted('publish')?.[0]?.[0]).toMatchObject({ title: '无线耳机', location: '图书馆' })
    await form.setProps({ busy: true })
    expect(form.get('button').attributes('disabled')).toBeDefined()
  })
  it('对话框提供关闭按钮和 Escape 取消通道', async () => {
    const showModal = vi.fn()
    Object.defineProperty(HTMLDialogElement.prototype, 'showModal', { configurable: true, value: showModal })
    const dialog = mount(ModalShell, { props: { title: '发布公告' }, slots: { default: '内容' } })
    await dialog.get('button').trigger('click')
    await dialog.trigger('cancel')
    expect(dialog.emitted('close')).toHaveLength(2)
    expect(showModal).toHaveBeenCalledOnce()
  })
  it('成功登记后发出状态并显示确认文案', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => Response.json({ status: 'pending' })))
    const wrapper = mount(NoticeDetail, { props: { item } })
    try {
      await wrapper.findAll('.action-row button')[0].trigger('click')
      await wrapper.get('textarea').setValue('耳机盒内有一枚浅绿色贴纸')
      await wrapper.get('form').trigger('submit')
      await vi.waitFor(() => expect(wrapper.emitted('status')).toEqual([['pending']]))
      expect(wrapper.text()).toContain('等待发布者核对')
    } finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })
})
describe('React 微组件', () => {
  it('同步当前阶段并提供说明展开开关', () => {
    const tree = render(createElement(Progress, { status: 'pending' }))
    expect(document.querySelector('[aria-current=step]')?.textContent).toContain('核对交接')
    fireEvent.click(screen.getByRole('button', { name: '了解流程' }))
    expect(screen.getByText('完成线下交接后，发布者确认归还。')).toBeTruthy()
    tree.rerender(createElement(Progress, { status: 'returned' }))
    expect(document.querySelector('[aria-current=step]')?.textContent).toContain('物品归还')
    expect(screen.getByRole('button', { name: '收起说明' }).getAttribute('aria-expanded')).toBe('true')
  })
  it('适配器响应 Vue 属性更新并在卸载时清理 React 根', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const wrapper = mount(ReactProgress, { attachTo: host, props: { status: 'open' } })
    await vi.waitFor(() => expect(host.querySelector('[aria-current=step]')?.textContent).toContain('公告发布'))
    await wrapper.setProps({ status: 'returned' })
    await vi.waitFor(() => expect(host.querySelector('[aria-current=step]')?.textContent).toContain('物品归还'))
    wrapper.unmount()
    expect(host.textContent).toBe('')
    host.remove()
  })
})
