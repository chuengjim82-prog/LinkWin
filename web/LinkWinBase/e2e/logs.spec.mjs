import { test, expect } from '@playwright/test'

test('系统日志查询、详情、字段差异与追踪号关联', async ({ page }) => {
  const kinds = {
    login: '登录日志',
    access: '访问日志',
    operation: '操作日志',
    exception: '异常日志',
    'data-change': '数据变更日志'
  }
  const row = {
    id: 1,
    createTime: '2026-12-15T07:00:00Z',
    traceId: 'trace-sample',
    appsCode: 'BASE',
    userName: 'audit-demo',
    category: 'Update',
    summary: '信息',
    source: 'Base',
    isSuccess: true,
    elapsedMs: 1350
  }
  await page.route('**/api/**', async (route) => {
    const path = new URL(route.request().url()).pathname
    if (!/^\/(base\/)?api\//.test(path)) return route.continue()
    let data
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    else if (path.endsWith('/auth/menus')) data = []
    else if (path.endsWith('/1'))
      data = {
        ...row,
        beforeData: '{"Name":"旧值"}',
        afterData: '{"Name":"新值"}',
        changedFields: '["Name"]'
      }
    else if (path.includes('/logs/')) data = { items: [row], total: 1 }
    else data = {}
    await route.fulfill({ json: { code: 0, data } })
  })
  for (const [kind, label] of Object.entries(kinds)) {
    await page.goto('/#/logs/' + kind)
    const list = page.getByRole('region', { name: label, exact: true })
    await expect(list.getByText('audit-demo', { exact: true })).toBeVisible({ timeout: 20000 })
    await list.getByRole('button', { name: /详\s*情/ }).click()
    const drawer = page.getByRole('dialog')
    await expect(drawer.getByText('trace-sample')).toBeVisible()
    const back = drawer.getByRole('button', { name: '返回', exact: true })
    await expect(back).toBeVisible()
    if (kind === 'data-change') {
      await expect(drawer.getByRole('cell', { name: '旧值', exact: true })).toBeVisible({
        timeout: 20000
      })
      await drawer.getByRole('button', { name: '访问日志' }).click()
      await expect(page).toHaveURL(/logs\/access\?traceId=trace-sample/)
      await expect(page.getByLabel('TraceId')).toHaveValue('trace-sample')
    } else {
      if (kind === 'login') await back.click()
      else await page.keyboard.press('Escape')
      await expect(drawer).toBeHidden()
    }
  }
})
