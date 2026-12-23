import { test, expect } from '@playwright/test'

test('首页只发一次初始统计请求，切换日期取消旧请求且不弹网络错误', async ({ page }) => {
  let requests = 0
  let release
  const slow = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (!/^\/(base\/)?api\//.test(path)) return route.continue()
    let data = []
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/auth/menus'))
      data = [
        {
          id: 1,
          parentId: 0,
          menuIcon: '',
          menuName: '访问日志',
          menuUrl: '/logs/access',
          children: []
        }
      ]
    if (path.endsWith('/logs/dashboard')) {
      const total = ++requests
      if (total === 2) await slow
      data = { buckets: [{ kind: 'access', hourOffset: 0, total }], recent: [] }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/home')
  const count = page.locator('button').filter({ hasText: '访问次数' }).locator('strong')
  await expect(count).toHaveText('1', { timeout: 20000 })
  expect(requests).toBe(1)
  try {
    await page.getByText('今日', { exact: true }).click()
    await expect.poll(() => requests).toBe(2)
    const cancelled = page.waitForEvent('requestfailed', (req) =>
      req.url().includes('/logs/dashboard')
    )
    await page.getByText('近 30 天', { exact: true }).click()
    await cancelled
    await expect(count).toHaveText('3')
    await expect(page.getByText('网络错误')).toHaveCount(0)
  } finally {
    release()
  }
})
