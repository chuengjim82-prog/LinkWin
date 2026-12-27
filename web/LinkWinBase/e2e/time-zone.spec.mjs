import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow, success } from './helpers/workspace.mjs'

test.use({ timezoneId: 'Asia/Shanghai' })
test('时区切换即时更新识别记录，恢复会话和跟随系统均生效', async ({ page, context }) => {
  const { menus, user } = await installWorkspace(context)
  menus[0].children.push({
    id: 812,
    parentId: 1000,
    menuName: 'AI识别记录',
    menuUrl: '/ocrai/recognition',
    children: []
  })
  const zones = [
    { code: 'Asia/Shanghai', name: '中国 · 北京' },
    { code: 'Asia/Riyadh', name: '沙特 · 利雅得' }
  ]
  await context.route('**/api/auth/time-zones', (route) =>
    route.fulfill({ json: { code: 0, data: zones } })
  )
  await context.route('**/api/auth/time-zone', (route) => {
    expect(route.request().method()).toBe('PUT')
    user.timeZone = route.request().postDataJSON().timeZone
    return route.fulfill({ json: { code: 0, data: null } })
  })
  await context.route('**/api/ocrai/recognition*', (route) =>
    route.fulfill({
      json: success({
        total: 1,
        items: [{ id: 13, appId: 1, statusi: 2, createTime: '2026-12-27T10:52:49' }]
      })
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/ocrai/recognition')
  const clock = page.getByRole('button', { name: /^时区/ })
  const local = page.getByText('2026-12-27 18:52:49', { exact: true }).first()
  const riyadh = page.getByText('2026-12-27 13:52:49', { exact: true }).first()
  await expect(local).toBeVisible()
  await noPageOverflow(page)
  await clock.click()
  await page.getByText('沙特 · 利雅得', { exact: true }).click()
  await expect(riyadh).toBeVisible()
  expect(user.timeZone).toBe('Asia/Riyadh')
  await page.reload()
  await expect(riyadh).toBeVisible()
  await clock.click()
  await page.getByText(/^跟随系统 \(/).click()
  await expect(local).toBeVisible()
  expect(user.timeZone).toBeNull()
})
