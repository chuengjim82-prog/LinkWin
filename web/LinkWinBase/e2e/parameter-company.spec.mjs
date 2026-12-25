import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

for (const [index, langCode] of ['zh', 'en', 'ar'].entries()) {
  test('系统参数与公司主体国际化 ' + langCode, async ({ page, context }) => {
    await installWorkspace(context)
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
            'Page.Company': { cnName: 'Custom company name' },
            'Page.Parameter': { Code: 'Custom parameter code' }
          }
        }
      })
    )
    const reply = (data) => (route) => route.fulfill({ json: { code: 0, data } })
    await page.route('**/language-catalog*', reply({ apps: [{ id: 0, name: '公共模块' }] }))
    await page.route(
      '**/basc/parameters*',
      reply({
        items: [
          {
            id: 1,
            appsId: 0,
            paramCode: 'PageSize',
            paramName: '分页大小',
            paramValue: '20',
            sortIndex: 0,
            isSysParam: true
          }
        ],
        total: 1
      })
    )
    await page.goto('/?session=settings#/basc/parameters')
    const region = page.getByRole('region', {
      name: ['系统参数', 'System parameters', 'معلمات النظام'][index]
    })
    await expect(region).toBeVisible({ timeout: 20000 })
    await expect(page.locator('html')).toHaveAttribute('dir', index === 2 ? 'rtl' : 'ltr')
    await noPageOverflow(page)
    await region
      .getByRole('button', { name: ['编辑参数', 'Edit parameter', 'تعديل معلمة'][index] })
      .click()
    const dialog = page.getByRole('dialog').first()
    await expect(dialog.locator('.ant-drawer-footer')).toBeInViewport({ ratio: 0.99 })
    await noPageOverflow(page)
    await expect(dialog.getByLabel('Custom parameter code')).toBeDisabled()
    await expect(dialog.getByRole('switch')).toBeDisabled()
    await expect(
      dialog.getByLabel(['参数值', 'Parameter value', 'قيمة المعلمة'][index])
    ).toHaveValue('20')
    await page.keyboard.press('Escape')
    await page.goto('/?session=settings#/base/company')
    const company = page.getByRole('region', {
      name: ['公司管理', 'Manage companies', 'إدارة الشركات'][index]
    })
    await expect(company).toBeVisible()
    await noPageOverflow(page)
    await company
      .getByRole('button', { name: ['编辑', 'Edit', 'تعديل'][index], exact: true })
      .first()
      .click()
    await expect(dialog.locator('.ant-drawer-footer')).toBeInViewport({ ratio: 0.99 })
    await noPageOverflow(page)
    await expect(dialog.getByLabel('Custom company name')).toHaveValue('演示公司')
    await expect(
      dialog.getByLabel(['英文名', 'English name', 'الاسم بالإنجليزية'][index])
    ).toHaveValue('Demo')
  })
}
