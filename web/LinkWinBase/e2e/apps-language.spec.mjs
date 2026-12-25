import { test, expect } from './helpers/browser.mjs'
import {
  installWorkspace,
  loginWorkspace,
  noPageOverflow,
  assertDialogFits
} from './helpers/workspace.mjs'

for (const ar of [false, true]) {
  test('应用和菜单页面国际化 ' + (ar ? 'ar' : 'en'), async ({ page, context }) => {
    await installWorkspace(context)
    await loginWorkspace(page)
    const locale = ar
      ? { language: 3, langCode: 'ar', langName: 'العربية', isFromRtl: true }
      : { language: 2, langCode: 'en', langName: 'English', isFromRtl: false }
    await page.route('**/api/auth/me', (route) =>
      route.fulfill({ json: { code: 0, data: { userName: 'ui-review', ...locale } } })
    )
    await page.route('**/api/auth/refresh', (route) =>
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
            'Page.AppsInfo': { appsCode: 'Custom code' },
            'Page.AppsMenu': { menuCode: 'Custom menu code' }
          }
        }
      })
    )
    await page.goto('/?session=localized#/auth/apps-infos')
    const edit = ar ? 'تعديل' : 'Edit'
    for (const menu of [false, true]) {
      if (menu) await page.goto('/?session=localized#/auth/apps-menus')
      const name = menu
        ? ar
          ? 'إدارة القوائم'
          : 'Manage menus'
        : ar
          ? 'إدارة التطبيقات'
          : 'Manage applications'
      const region = page.getByRole('region', { name, exact: true })
      await expect(region).toBeVisible({ timeout: 20000 })
      if (menu)
        await expect(region.getByRole('tab', { name: ar ? 'تجريبي' : 'Demo' })).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('dir', ar ? 'rtl' : 'ltr')
      await noPageOverflow(page)
      await region.getByRole('button', { name: edit, exact: true }).first().click()
      const dialog = page.getByRole('dialog').first()
      if (menu) {
        await expect(dialog.locator('.ant-drawer-header')).toBeInViewport({ ratio: 1 })
        await expect(dialog.locator('.ant-drawer-footer')).toBeInViewport({ ratio: 1 })
      } else await assertDialogFits(page, dialog)
      await expect(
        dialog.getByRole('textbox', {
          name: menu ? 'Custom menu code' : 'Custom code',
          exact: true
        })
      ).toBeVisible()
      await expect(dialog.locator('input[lang=ar]')).toHaveAttribute('dir', 'rtl')
      if (!menu) {
        await expect(
          dialog.getByPlaceholder(
            ar ? 'اتركه فارغًا للاحتفاظ بالمفتاح الحالي' : 'Leave blank to keep the current secret'
          )
        ).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(dialog).toBeHidden()
      } else {
        await dialog.getByRole('button', { name: ar ? 'الأيقونة' : 'Icon', exact: true }).click()
        const picker = page.getByRole('dialog', { name: ar ? 'اختيار أيقونة' : 'Choose an icon' })
        await assertDialogFits(page, picker)
        await expect(
          picker.getByRole('textbox', { name: ar ? 'البحث عن أيقونات' : 'Search icons' })
        ).toBeVisible()
      }
    }
  })
}
