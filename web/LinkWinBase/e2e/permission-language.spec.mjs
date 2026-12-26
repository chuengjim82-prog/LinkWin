import { test, expect } from './helpers/browser.mjs'
import {
  installWorkspace,
  loginWorkspace,
  noPageOverflow,
  assertDialogFits
} from './helpers/workspace.mjs'

const pages = [
  ['crud-infos', '功能管理', 'Manage features', 'إدارة الوظائف', 'crudCode'],
  ['crud-items', '功能管理', 'Manage features', 'إدارة الوظائف', 'apiPath'],
  ['data-infos', '数据资源管理', 'Manage data resources', 'إدارة موارد البيانات', 'dataCode']
]

for (const [index, langCode] of ['zh', 'en', 'ar'].entries()) {
  test('权限页面国际化 ' + langCode, async ({ page, context }) => {
    const { data } = await installWorkspace(context)
    Object.assign(data.get('/auth/crud-items')[0], {
      crudInfoId: 1,
      method: 'GET',
      action: 'query',
      apiPath: '/api/orders/{id}'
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
            'Page.CrudInfo': { crudCode: 'Custom feature code' },
            'Page.CrudItem': { apiPath: 'Custom path' },
            'Page.DataInfo': { dataCode: 'Custom resource code' }
          }
        }
      })
    )
    for (const [path, zh, en, ar, field] of pages) {
      await page.goto('/?session=permissions#/auth/' + path)
      const region = page.getByRole('region', { name: [zh, en, ar][index], exact: true })
      await expect(region).toBeVisible({ timeout: 20000 })
      await expect(page.locator('html')).toHaveAttribute('dir', index === 2 ? 'rtl' : 'ltr')
      await noPageOverflow(page)
      await region
        .getByRole('button', {
          name: (path === 'crud-items'
            ? ['编辑接口', 'Edit endpoint', 'تعديل الواجهة']
            : ['编辑', 'Edit', 'تعديل'])[index],
          exact: true
        })
        .first()
        .click()
      const dialog = page.getByRole('dialog').first()
      await assertDialogFits(page, dialog)
      const input = dialog.getByRole('textbox', {
        name: {
          crudCode: 'Custom feature code',
          apiPath: 'Custom path',
          dataCode: 'Custom resource code'
        }[field],
        exact: true
      })
      await expect(input).toBeVisible()
      if (path === 'crud-items') {
        await expect(input).toHaveValue('/api/orders/{id}')
        await expect(dialog.getByText(/\/api\/basc\/companies\/\{id\}/)).toBeVisible()
        await expect(
          dialog.getByRole('combobox', {
            name: ['方法', 'HTTP method', 'طريقة HTTP'][index],
            exact: true
          })
        ).toBeVisible()
      } else {
        await expect(dialog.locator('input[lang=ar]')).toHaveAttribute('dir', 'rtl')
        if (path === 'crud-infos')
          await expect(
            dialog.getByText(
              [
                '无业务数据资源时留空。',
                'Leave blank if no data resource applies.',
                'اترك الحقل فارغًا إذا لم ينطبق أي مورد بيانات.'
              ][index]
            )
          ).toBeVisible()
        else
          await expect(
            dialog.getByText(['目录', 'Directory', 'مجلد'][index], { exact: true })
          ).toBeVisible()
      }
      await page.keyboard.press('Escape')
      await expect(dialog).toBeHidden()
    }
  })
}
