import { test, expect } from '@playwright/test'

test('默认语言显示本名，编辑时只提交语言 ID，跟随系统提交 null', async ({ page }) => {
  const options = [
    { language: 8, langCode: 'en', langName: 'English', isFromRtl: false, isDefault: true },
    { language: 11, langCode: 'ar', langName: 'العربية', isFromRtl: true, isDefault: false }
  ]
  const user = {
    id: 7,
    userName: 'demo',
    nickName: '演示用户',
    language: 8,
    languageName: 'English',
    email: 'user@example.test',
    isActived: true,
    isAdmin: false
  }
  const writes = []
  await page.route(
    (url) => /^\/(base\/)?api\//.test(url.pathname),
    (route) => {
      const req = route.request()
      const path = new URL(req.url()).pathname
      let data = []
      if (path.endsWith('/refresh'))
        data = { token: 'mock', userName: 'test', nickName: '测试', expiresIn: 3600, ...options[0] }
      if (path.endsWith('/auth/languages')) data = options
      if (path.endsWith('/auth/users')) data = { items: [user], total: 1 }
      if (path.endsWith('/auth/users/7')) {
        data = user
        if (req.method() === 'PUT') {
          const body = req.postDataJSON()
          writes.push(body)
          user.language = body.language
          user.languageName = options.find((o) => o.language === body.language)?.langName ?? null
          data = null
        }
      }
      return route.fulfill({ json: { code: 0, data } })
    }
  )
  await page.goto('/#/auth/users')
  const users = page.getByRole('region', { name: 'Manage users' })
  await expect(users).toBeVisible({ timeout: 20000 })
  const desktop = page.viewportSize().width >= 768
  if (desktop) await expect(users.getByText('English', { exact: true })).toBeVisible()
  for (const [label, expected] of [
    ['العربية', 11],
    ['Use the system default language', null]
  ]) {
    await users.getByRole('button', { name: 'Edit', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(expected ? 'English' : 'العربية', { exact: true })).toBeVisible()
    await dialog.getByRole('combobox', { name: 'Default language' }).click()
    await page.locator('.ant-select-item-option-content').filter({ hasText: label }).click()
    await dialog.locator('.ant-drawer-footer .ant-btn-primary').click()
    await expect(dialog).toBeHidden()
    expect(writes.at(-1).language).toBe(expected)
    expect(writes.at(-1)).not.toHaveProperty('password')
    if (desktop)
      await expect(
        users.getByText(expected ? label : 'System default', { exact: true })
      ).toBeVisible()
  }
})
