import { test, expect } from '@playwright/test'

test('消息中心按用户操作MASAR 待办', async ({ page }, testInfo) => {
  const unread =
    testInfo.project.name === 'desktop' ? 1 : testInfo.project.name === 'mobile' ? 28 : 120
  const item = {
    id: 7,
    appsId: 2,
    msgCode: 'Order.Masar.Documents',
    msgTypei: 3,
    priorityi: 2,
    title: '跨应用通知',
    content: '请核对内容',
    beginAt: '2026-01-03T01:00:00Z',
    routePath: '/order/sea-order?declare=88',
    bizNo: 'HY88',
    payload: JSON.stringify({ bill: 'BL88' }),
    isRead: false,
    isHandled: false
  }
  await page.route('**/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    if (
      !path.startsWith('/base/api/') &&
      !path.startsWith('/bzss/api/') &&
      !path.startsWith('/api/')
    )
      return route.continue()
    let data = {}
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.includes('/msg/message')) expect(req.headers().authorization).toBe('Bearer fixture')
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/msg/message/unread-count')) data = item.isRead ? 0 : unread
    if (path.endsWith('/msg/message')) {
      const rows = url.searchParams.get('filter') === 'todo' && item.isHandled ? [] : [item]
      data = { rows, total: rows.length }
    }
    if (path.endsWith('/msg/message/7/read') || path.endsWith('/msg/message/read-all')) {
      item.isRead = true
      data = true
    }
    if (path.endsWith('/msg/message/7/handle')) {
      item.isHandled = true
      data = true
    }
    return route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/order/sea-order')
  const bell = page.getByRole('button', { name: '消息中心' })
  await expect(bell).toBeVisible({ timeout: 30000 })
  const badge = bell.locator('.ant-badge-count')
  await expect(badge).toHaveAttribute('title', String(unread))
  const icon = await bell.locator('.anticon-bell').boundingBox()
  const box = await badge.boundingBox()
  expect(Math.abs(box.x + box.width / 2 - (icon.x + icon.width))).toBeLessThan(3)
  expect(Math.abs(box.y + box.height / 2 - icon.y)).toBeLessThan(3)
  await bell.click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByText('请补齐附件及审核')).toBeVisible()
  await panel.getByRole('button', { name: '标为已读' }).click()
  await expect.poll(() => item.isRead).toBe(true)
  await panel.getByRole('tab', { name: '待办' }).click()
  await panel.getByRole('button', { name: '标为已处理' }).click()
  await expect(panel.getByText('暂无消息')).toBeVisible()
  await panel.getByRole('tab', { name: '全部' }).click()
  await panel.getByRole('button', { name: '查看详情' }).click()
  await expect(page).toHaveURL(/sea-order\?declare=88$/)
})
