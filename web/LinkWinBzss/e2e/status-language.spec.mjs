import { test, expect } from '@playwright/test'
for (const langCode of ['en', 'ar']) {
  test('状态页面国际化 ' + langCode, async ({ page }) => {
    const ar = langCode === 'ar'
    const languages = ['zh', 'en', 'ar'].map((langCode, i) => ({
      langCode,
      language: i + 1,
      langName: ['中文', 'English', 'العربية'][i],
      isFromRtl: i === 2,
      isDefault: i === 0
    }))
    await page.route('**/base/api/auth/**', (route) => {
      const key = new URL(route.request().url()).pathname.split('/').at(-1)
      const response = {
        menus: [],
        languages,
        'language-resources': {
          'Page.OrderStatus': { Level: 'Custom level' },
          'Page.ServiceStatus': { Business: 'Custom business status' }
        }
      }
      return route.fulfill({
        json: {
          code: 0,
          data: response[key] ?? {
            userName: 'test',
            nickName: 'demo',
            token: 'mock',
            expiresIn: 3600,
            ...languages[ar ? 2 : 1]
          }
        }
      })
    })
    const names = { zh: '到港', en: 'Arrived', ar: 'وصل' }
    const status = {
      id: 7,
      names,
      displayName: names.zh,
      statuss: 'Sea.Arrived',
      statusi: 256,
      servKindId: 1,
      statusLevel: 2,
      objectType: 2,
      isActived: true,
      sortIndex: 0
    }
    const link = {
      id: 42,
      servItemId: 10,
      servKindId: 1,
      defStatusId: 7,
      defStatusDisplayName: names.zh,
      defStatusNames: names,
      statuss: status.statuss,
      statusi: 256,
      objectType: 2,
      isActived: true
    }
    await page.route('**/bzss/api/**', (route) => {
      const key = new URL(route.request().url()).pathname.split('/').at(-1)
      const items =
        {
          'serv1-kind': [
            {
              id: 1,
              displayName: '海运',
              code: 'HY',
              names: { en: 'Sea', ar: 'بحري' },
              isActived: true
            }
          ],
          'serv4-item': [
            {
              id: 10,
              servKindId: 1,
              displayName: '清关',
              code: 'HY1',
              names: { en: 'Clearance', ar: 'تخليص' },
              isActived: true
            }
          ],
          'def-status': [status],
          'serv4-item-status': [link],
          'serv4-item-status-view': [link]
        }[key] ?? []
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/order-statuses')
    await expect(page.getByRole('combobox', { name: 'Custom level' })).toBeVisible({
      timeout: 20000
    })
    await expect(page.locator('html')).toHaveAttribute('dir', ar ? 'rtl' : 'ltr')
    await expect(page.getByText(names[langCode], { exact: true }).first()).toBeVisible()
    await expect(
      page.getByText(ar ? 'الحاوية' : 'Container', { exact: false }).first()
    ).toBeVisible()
    await page
      .getByRole('button', { name: ar ? /تعديل/ : /Edit/ })
      .first()
      .click()
    const dialog = page.locator('#status-editor, #service-status-form')
    await expect(
      dialog.getByRole('textbox', { name: ar ? 'رمز الحالة' : 'Status code', exact: true })
    ).toHaveValue('Sea.Arrived')
    await expect(dialog.getByRole('combobox', { name: 'Custom level' })).toBeVisible()
    await page.getByRole('button', { name: ar ? 'رجوع' : 'Back', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await page.goto('/serv4-item-statuses')
    await expect(
      page.getByRole('region', { name: ar ? 'حالات خدمات المنتجات' : 'Product service statuses' })
    ).toBeVisible()
    await page.getByRole('button', { name: ar ? /تعديل.*وصل/ : /Edit.*Arrived/ }).click()
    await expect(dialog.getByRole('combobox', { name: 'Custom business status' })).toBeEnabled()
    await expect(dialog.getByText(new RegExp(names[langCode] + '.*Sea.Arrived'))).toBeVisible()
    await page.getByRole('button', { name: ar ? 'رجوع' : 'Back', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await page.getByRole('button', { name: ar ? /حذف.*وصل/ : /Delete.*Arrived/ }).click()
    await expect(page.locator('.ant-popconfirm')).toContainText(names[langCode])
    await expect
      .poll(() =>
        page.evaluate(
          () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1
        )
      )
      .toBe(true)
  })
}
