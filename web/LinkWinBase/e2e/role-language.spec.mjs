import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, success } from './helpers/workspace.mjs'

for (const langCode of ['en', 'ar']) {
  test('角色授权与权限诊断使用当前语言 ' + langCode, async ({ context, page }, info) => {
    test.skip(info.project.name !== 'desktop')
    const ar = langCode === 'ar'
    const { data } = await installWorkspace(context, {
      language: ar ? 3 : 2,
      langCode,
      langName: ar ? 'العربية' : 'English',
      isFromRtl: ar
    })
    for (const code of ['crud-role', 'data-role']) {
      Object.assign(data.get('/auth/' + code)[0], {
        roleName: code,
        names: { zh: code, en: code, ar: code },
        isActived: true,
        parentId: 0,
        sortIndex: 1
      })
    }
    await loginWorkspace(page)
    const mock = (path, value) =>
      page.route('**/auth/' + path + '*', (r) => r.fulfill({ json: success(value) }))
    await mock('crud-role/1/grants', {
      isActived: true,
      members: [],
      selected: [],
      features: [],
      menus: [],
      users: []
    })
    await mock('data-role/1/grants', {
      members: [],
      rules: [{ id: 1, dataInfoId: 1, scopeType: 3, isActived: true, targets: [] }],
      resources: [{ value: 1, label: 'Test', parentId: 0 }],
      directories: [],
      users: [],
      companies: [],
      departments: [],
      employees: []
    })
    await mock('user/*/permissions', {
      apps: [{ id: 1, allowed: true, status: '已授权', name: 'Test', code: 'TEST' }],
      selected: 1,
      local: true,
      menus: [],
      features: [],
      roles: [{ id: 1, status: '生效中', data: true, rules: [] }],
      scopes: []
    })
    await expect(page.locator('html')).toHaveAttribute('lang', langCode)
    const button = (name) => page.getByRole('button', { name, exact: true }).first()
    const dialog = page.getByRole('dialog')
    for (const code of ['crud-role', 'data-role']) {
      await page.goto('/#/auth/' + code)
      await button(code).click()
      await expect(dialog).toContainText(
        code === 'crud-role'
          ? ar
            ? 'كل الوظائف'
            : 'All functions'
          : ar
            ? 'قسمي والأقسام التابعة له'
            : 'My department and subdepartments'
      )
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
    await page.goto('/#/auth/user')
    await button(ar ? 'فحص الصلاحيات' : 'Check access').click()
    await dialog
      .getByRole('tab', { name: ar ? 'الأدوار وفترات الصلاحية' : 'Roles and validity periods' })
      .click()
    await expect(dialog).toContainText(ar ? 'ساري المفعول' : 'Active')
  })
}
