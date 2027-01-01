import { test, expect } from '@playwright/test'

test('后台任务保留版本，启用后可立即执行', async ({ page }) => {
  const job = {
    id: 1,
    code: 'Order.MasarPoll',
    name: 'MASAR',
    env: 'Test',
    active: false,
    running: false,
    result: 0,
    version: 'AAAAAAABAAA=',
    batch: 20,
    seconds: 60,
    timeout: 300
  }
  const writes = []
  await page.route('**/api/**', (route) => {
    const req = route.request(),
      path = new URL(req.url()).pathname
    if (!path.startsWith('/api/') && !path.startsWith('/base/api/')) return route.continue()
    let data = {}
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/jobs/bg-service')) data = { items: [job], total: 1 }
    if (path.includes('/jobs/bg-service/')) {
      const body = req.postDataJSON()
      writes.push({ path, body })
      Object.assign(job, body)
      data = true
    }
    return route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/jobs/bg-service')
  const edit = page.getByRole('button', { name: '修改设置' })
  await expect(edit).toBeVisible({ timeout: 20000 })
  await edit.click()
  const modal = page.getByRole('dialog')
  await modal.getByRole('switch').click()
  await modal.locator('button[type=submit]').click()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0].body).toMatchObject({ active: true, seconds: 60, version: job.version })
  await page.getByRole('button', { name: '立即执行' }).click()
  await expect.poll(() => writes.length).toBe(2)
  expect(writes[1].path).toMatch(/bg-service\/1\/run$/)
})
