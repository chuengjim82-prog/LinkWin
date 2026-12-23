import { expect, test } from '@playwright/test'

test('切回业务页发现会话失效时从站点入口返回登录页', async ({ page }) => {
  let expired = false
  const documents = []
  await page.route(/\/(?:home$|$|base\/api\/|bzss\/api\/)/, (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (request.isNavigationRequest()) {
      documents.push(path)
      if (expired && path !== '/') return route.fulfill({ status: 404 })
    }
    if (path.startsWith('/base/api/auth/')) {
      if (expired) return route.fulfill({ status: 401, json: { code: 401 } })
      const data = path.endsWith('/refresh')
        ? { userName: 'demo', nickName: '测试', token: 'mock', expiresIn: 3600 }
        : []
      return route.fulfill({ json: { code: 0, data } })
    }
    if (path.startsWith('/bzss/api/')) return route.fulfill({ json: { code: 0, data: [] } })
    return route.continue()
  })
  await page.goto('/home')
  await expect(page.locator('main')).toBeVisible({ timeout: 15000 })
  expired = true
  await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
  await expect(page).toHaveURL(/\/login$/)
  await expect(page.locator('input[autocomplete="current-password"]')).toBeVisible()
  expect(documents).toEqual(['/home', '/'])
})
