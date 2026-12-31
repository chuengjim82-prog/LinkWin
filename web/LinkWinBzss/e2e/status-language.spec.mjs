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
          'Common.Form': { Serv6Status: 'Custom status title' },
          'Page.Serv6Status': { Level: 'Custom level', Service: 'Custom base service' }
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
      servItemId: 10,
      statusLevel: 2,
      objectType: 2,
      isActived: true,
      sortIndex: 0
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
          'serv2-type': [
            {
              id: 7,
              servKindId: 1,
              displayName: '散装船',
              names: { en: 'Bulk carrier', ar: 'ناقلة بضائع' }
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
          'serv6-status': [status]
        }[key] ?? []
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/base/serv6-status')
    await expect(page.getByRole('region', { name: 'Custom status title' })).toBeVisible({
      timeout: 20000
    })
    await expect(page.getByRole('combobox', { name: 'Custom level' })).toBeVisible()
    const subtype = page.getByRole('combobox', {
      name: ar ? 'النوع الفرعي للنشاط' : 'Business subtype'
    })
    await subtype.click()
    await expect(
      page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
    ).toHaveText(
      ar
        ? ['كل الأنواع الفرعية للنشاط', 'عام', 'ناقلة بضائع']
        : ['All business subtypes', 'General', 'Bulk carrier']
    )
    await subtype.press('Escape')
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
    await expect(dialog.getByRole('combobox', { name: 'Custom base service' })).toBeEnabled()
    await expect(dialog.getByText(ar ? 'تخليص' : 'Clearance', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: ar ? 'رجوع' : 'Back', exact: true }).click()
    await expect(dialog).toHaveCount(0)
    await expect
      .poll(() =>
        page.evaluate(
          () => globalThis.document.documentElement.scrollWidth <= globalThis.innerWidth + 1
        )
      )
      .toBe(true)
  })
}
