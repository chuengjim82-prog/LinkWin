import { test, expect } from './helpers/browser.mjs'
import { noPageOverflow } from './helpers/workspace.mjs'

test('登录前切换语言保留账号输入和页面方向', async ({ page }) => {
  await page.route('**/api/auth/refresh', (route) =>
    route.fulfill({ status: 401, json: { code: 401, data: null } })
  )
  await page.goto('/#/login')
  await page.getByLabel('用户名', { exact: true }).fill('demo')
  for (const [option, title, user, dir] of [
    ['English', 'Administration', 'Username', 'ltr'],
    ['العربية', 'لوحة الإدارة', 'اسم المستخدم', 'rtl'],
    ['中文', '管理后台', '用户名', 'ltr']
  ]) {
    await page.locator('header').getByRole('button').first().click()
    await page.getByRole('menuitem', { name: option, exact: true }).click()
    await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
    await expect(page.getByLabel(user, { exact: true })).toHaveValue('demo')
    await expect(page.locator('html')).toHaveAttribute('dir', dir)
    await noPageOverflow(page)
  }
})
for (const langCode of ['en', 'ar']) {
  test('首页统计与日志三语资源 ' + langCode, async ({ page }) => {
    const ar = langCode === 'ar'
    const profile = {
      language: ar ? 3 : 2,
      langCode,
      langName: ar ? 'العربية' : 'English',
      isFromRtl: ar
    }
    const row = {
      id: 1,
      createTime: '2026-12-15T07:00:00Z',
      traceId: 'abc-123',
      appsCode: 'BASE',
      userName: 'demo',
      category: 'GET',
      summary: '/api/orders',
      source: 'Base',
      isSuccess: true
    }
    await page.route(
      (url) => /^\/(base\/)?api\//.test(url.pathname),
      (route) => {
        const path = new URL(route.request().url()).pathname
        let data = []
        if (path.endsWith('/auth/refresh'))
          data = { token: 'mock', userName: 'demo', nickName: 'demo', expiresIn: 900, ...profile }
        if (path.endsWith('/auth/me')) data = profile
        if (path.endsWith('/auth/menus'))
          data = [
            {
              id: 1,
              parentId: 0,
              menuIcon: '',
              menuName: 'Access',
              menuUrl: '/logs/access',
              children: []
            }
          ]
        if (path.endsWith('/auth/language-resources'))
          data = {
            'Page.Home': { Title: 'Custom home' },
            'Page.LogDashboard': { Title: 'Custom overview' },
            'Page.Log': { traceId: 'Custom trace' }
          }
        if (path.endsWith('/logs/dashboard'))
          data = { buckets: [{ kind: 'access', hourOffset: 0, total: 2 }], recent: [] }
        if (path.endsWith('/logs/access')) data = { items: [row], total: 1 }
        if (path.endsWith('/access/1')) data = { ...row, requestBody: '原始内容' }
        return route.fulfill({ json: { code: 0, data } })
      }
    )
    await page.goto('/#/home')
    const home = page.getByRole('region', { name: 'Custom home' })
    await expect(home.getByText('Custom overview')).toBeVisible({ timeout: 20000 })
    await expect(
      home.getByRole('img', { name: ar ? 'الطلبات حسب التطبيق' : 'Requests by application' })
    ).toBeVisible()
    await expect.poll(() => home.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    await home
      .getByRole('button', { name: ar ? /الطلبات/ : /Requests/ })
      .first()
      .click()
    await expect(page).toHaveURL(/logs\/access/)
    await page.getByRole('button', { name: ar ? 'التفاصيل' : 'Details', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText('Custom trace')).toBeVisible()
    await expect(dialog.getByText('原始内容')).toBeVisible()
    await expect(dialog.getByText(ar ? 'محتوى الطلب' : 'Request body')).toBeVisible()
    await noPageOverflow(page)
  })
}
