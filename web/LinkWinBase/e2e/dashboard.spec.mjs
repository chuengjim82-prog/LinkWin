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
      data = {
        buckets: [{ kind: 'access', hourOffset: 0, total }],
        recent: Array.from({ length: 6 }, (_, id) => ({
          id: id + 1,
          createTime: '2026-12-26T20:30:00',
          category: 'System.Exception',
          appsCode: 'BASE'
        }))
      }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/home')
  const count = page.locator('button').filter({ hasText: '访问次数' }).locator('strong')
  await expect(count).toHaveText('1', { timeout: 20000 })
  expect(requests).toBe(1)
  const dashboard = page.getByRole('region', { name: '首页' })
  await expect(dashboard.locator('article')).toHaveCount(6)
  const viewport = page.viewportSize()
  if (viewport.width >= 768) {
    const toolbar = dashboard.locator('header')
    await expect(toolbar).toHaveCSS('padding', '12px')
    await expect(toolbar).toHaveCSS('background-image', /linear-gradient/)
    for (const selector of ['.ant-select', '.ant-picker', '.ant-btn'])
      await expect(toolbar.locator(selector)).toHaveCSS('height', '40px')
    for (const [width, height] of [
      [1245, 1221],
      [1440, 1080],
      [1440, 900]
    ]) {
      await page.setViewportSize({ width, height })
      await expect(dashboard.locator('article time')).toHaveCount(6)
      await expect
        .poll(() => page.locator('main').evaluate((el) => el.scrollHeight - el.clientHeight))
        .toBe(0)
      await expect(dashboard.locator('article time').last()).toBeInViewport({ ratio: 1 })
    }
  }
  const widths = viewport.width >= 768 ? [viewport.width, 1398, 793] : [viewport.width]
  for (const width of widths) {
    await page.setViewportSize({ ...viewport, width })
    if (width >= 768) await expect(page.locator('main')).toHaveCSS('padding', '0px')
    await expect
      .poll(() =>
        dashboard.evaluate((el) => {
          const cards = [...el.querySelectorAll('button strong')].map((node) =>
            node.parentElement.getBoundingClientRect()
          )
          const panels = [...el.querySelectorAll('article')]
          return (
            el.scrollWidth <= el.clientWidth + 1 &&
            cards.length === 5 &&
            (el.clientWidth <= 850 ||
              panels.every(
                (panel, i) => i % 2 === 1 || panel.getBoundingClientRect().right === cards[2].right
              )) &&
            cards.every(
              (card, i) =>
                cards[i + 1]?.top === card.top ||
                Math.abs(card.right - el.getBoundingClientRect().right) < 1
            )
          )
        })
      )
      .toBe(true)
  }
  await page.setViewportSize(viewport)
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
