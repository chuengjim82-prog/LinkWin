import { test, expect } from './helpers/browser.mjs'
import {
  installWorkspace,
  loginWorkspace,
  noPageOverflow,
  assertDrawerFits,
  assertDialogFits
} from './helpers/workspace.mjs'

for (const [index, langCode] of ['zh', 'en', 'ar'].entries()) {
  test('用户与授权国际化 ' + langCode, async ({ page, context }) => {
    const workspace = await installWorkspace(context)
    Object.assign(workspace.data.get('/auth/user')[0], {
      language: 99,
      languageName: '已停用（跟随系统）'
    })
    await loginWorkspace(page)
    const locale = {
      language: index + 1,
      langCode,
      langName: ['中文', 'English', 'العربية'][index],
      isFromRtl: index === 2
    }
    await page.route(new RegExp('/api/auth/(me|refresh)$'), (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: { userName: 'ui-review', token: 'mock-ui-token', expiresIn: 3600, ...locale }
        }
      })
    )
    await page.route('**/api/auth/language-resources*', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            'Page.User': { userName: 'Custom login' },
            'Page.AppsUser': { Edit: 'Custom access' }
          }
        }
      })
    )
    const ok = (data) => ({ json: { code: 0, data } })
    await page.route('**/auth/user/app-options*', (route) =>
      route.fulfill(ok([{ id: 7, appsName: 'Demo', granted: false }]))
    )
    await page.route('**/auth/app-access', (route) =>
      route.fulfill(ok([{ id: 7, name: 'Demo', canDelegate: true }]))
    )
    await page.route('**/auth/app-access/7', (route) =>
      route.fulfill(
        ok([
          {
            id: 11,
            userName: 'tester',
            nickName: 'Sample',
            isActived: true,
            granted: true,
            isAdmin: true,
            begDate: '2026-02-01',
            endDate: null,
            editable: true
          }
        ])
      )
    )
    const writes = []
    await page.route('**/auth/app-access/7/users/11', (route) => {
      writes.push(route.request().postDataJSON())
      return route.fulfill(ok(null))
    })
    await page.goto('/?session=ua#/auth/user')
    const users = page.getByRole('region', {
      name: ['用户管理', 'Manage users', 'إدارة المستخدمين'][index],
      exact: true
    })
    await expect(users).toBeVisible({ timeout: 20000 })
    if (page.viewportSize().width >= 768) {
      const inactive = [
        '已停用（跟随系统）',
        'Disabled (using system default)',
        'معطّلة (تُستخدم لغة النظام)'
      ]
      await expect(users.getByText(inactive[index], { exact: true })).toBeVisible()
    }
    await expect(page.locator('html')).toHaveAttribute('dir', index === 2 ? 'rtl' : 'ltr')
    await noPageOverflow(page)
    await users.getByRole('button', { name: ['新增', 'Add', 'إضافة'][index], exact: true }).click()
    const dialog = page.getByRole('dialog')
    await assertDrawerFits(dialog)
    await expect(dialog.getByRole('textbox', { name: 'Custom login', exact: true })).toBeVisible()
    await expect(
      dialog.getByRole('combobox', {
        name: ['默认语言', 'Default language', 'اللغة الافتراضية'][index]
      })
    ).toBeVisible()
    await dialog
      .getByRole('button', { name: ['系统授权', 'Application access', 'صلاحيات التطبيقات'][index] })
      .click()
    await dialog.getByRole('checkbox', { name: 'Demo' }).check()
    await expect(
      dialog.getByRole('checkbox', {
        name: ['应用管理员', 'Application administrator', 'مسؤول التطبيق'][index]
      })
    ).toBeVisible()
    await page.keyboard.press('Escape')
    await page
      .getByRole('button', { name: [/^放\s*弃$/, 'Discard', 'تجاهل'][index], exact: true })
      .click()
    await expect(dialog).toBeHidden()
    await page.goto('/?session=ua#/auth/app-access?app=7')
    await page.getByRole('button', { name: 'Custom access' }).click()
    await assertDialogFits(page, dialog)
    const date = dialog.locator('input[type=date]').last()
    await date.fill('2026-01-01')
    await dialog.locator('.ant-btn-primary').click()
    await expect(
      page.getByText(
        [
          '结束日期不能早于开始日期',
          'The end date cannot be earlier than the start date.',
          'لا يمكن أن يكون تاريخ الانتهاء قبل تاريخ البدء.'
        ][index]
      )
    ).toBeVisible()
    expect(writes).toHaveLength(0)
    await date.fill('2026-03-01')
    const allow = dialog.getByRole('checkbox', {
      name: ['允许访问', 'Allow access', 'السماح بالوصول'][index]
    })
    await allow.uncheck()
    await expect(dialog.locator('strong')).toContainText(['撤销', 'revoke', 'إلغاء'][index])
    await allow.check()
    await dialog.locator('.ant-btn-primary').click()
    await expect(dialog).toBeHidden()
    expect(writes).toEqual([
      { granted: true, isAdmin: true, begDate: '2026-02-01', endDate: '2026-03-01' }
    ])
    await noPageOverflow(page)
  })
}
