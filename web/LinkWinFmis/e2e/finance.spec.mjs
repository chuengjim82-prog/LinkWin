import { test, expect } from '@playwright/test'
for (const [langCode, title, tab] of [
  ['zh', '往来方管理', '结算设置'],
  ['en', 'Counterparties', 'Settlement rules'],
  ['ar', 'الأطراف', 'إعدادات التسوية']
]) {
  test('财务资料与页签 ' + langCode, async ({ page }) => {
    test.setTimeout(120000)
    const menus = [
      {
        id: 1,
        menuCode: 'fmis.base',
        menuName: 'FMIS',
        menuUrl: '',
        children: [
          {
            id: 2,
            menuCode: 'fmis.party-info',
            menuName: title,
            menuUrl: '/base/party-info',
            children: []
          },
          {
            id: 3,
            menuCode: 'fmis.fund-transfer',
            menuName: '账户转账',
            menuUrl: '/fund/transfer',
            children: []
          },
          {
            id: 4,
            menuCode: 'fmis.recs-receipt',
            menuName: '收款管理',
            menuUrl: '/recs/receipt',
            children: []
          }
        ]
      }
    ]
    const data = (route, data) => route.fulfill({ json: { code: 0, data } })
    await page.route('**/base/api/auth/**', (route) => {
      const key = new URL(route.request().url()).pathname.split('/').at(-1)
      return data(
        route,
        {
          menus,
          languages: [
            {
              language: 1,
              langCode,
              langName: langCode,
              isDefault: true,
              isFromRtl: langCode === 'ar'
            }
          ],
          'language-resources': {}
        }[key] ?? {
          userName: 'test',
          nickName: 'demo',
          token: 'mock',
          expiresIn: 3600,
          langName: langCode,
          isFromRtl: langCode === 'ar',
          langCode,
          language: 1
        }
      )
    })
    await page.route('**/fmis/api/base/**', (route) =>
      data(
        route,
        route.request().url().endsWith('/choices')
          ? []
          : {
              total: 1,
              items: [
                { id: 1, partyType: 1, sourceId: 11, code: 'C001', name: 'ABC', isActived: true }
              ]
            }
      )
    )
    await page.route('**/base/api/msg/**', (route) => data(route, 0))
    await page.goto('/base/party-info')
    await expect(page.getByText('C001').first()).toBeVisible({ timeout: 60000 })
    const syncLabel = { zh: '同步往来方', en: 'Sync parties', ar: 'مزامنة الأطراف' }[langCode]
    const sync = page.locator('.ant-tabs-nav').getByRole('button', { name: syncLabel })
    await expect(sync).toBeVisible()
    const panel = page.getByRole('tab', { name: tab, exact: true })
    await expect(panel).toBeAttached()
    if (langCode === 'ar')
      expect(
        await panel.evaluate((e) => e.ownerDocument.defaultView.getComputedStyle(e).direction)
      ).toBe('rtl')
    await panel.click()
    await expect(panel).toHaveAttribute('aria-selected', 'true')
    const account = { zh: '收付款账户', en: 'Payment accounts', ar: 'حسابات الدفع' }[langCode]
    const accountTab = page.getByRole('tab', { name: account, exact: true })
    await expect(async () => {
      await accountTab.click({ timeout: 3000 })
      await expect(accountTab).toHaveAttribute('aria-selected', 'true', { timeout: 1000 })
    }).toPass({ timeout: 10000 })
    await expect(sync).toBeVisible()
    const create = page.locator('button[data-action="create"]')
    await create.click()
    const dialog = page.getByRole('dialog', { name: account })
    await expect(dialog).toBeVisible()
    await expect(
      page.locator(langCode === 'ar' ? '.ant-drawer-left' : '.ant-drawer-right')
    ).toBeVisible()
    const width = page.viewportSize().width
    await expect
      .poll(async () => Math.round((await dialog.boundingBox())?.width ?? 0))
      .toBe(width < 768 ? width : 520)
    await expect(dialog.locator('form')).toHaveCount(1)
    await dialog.locator('button[type="submit"]').click()
    await expect(dialog.locator('.ant-form-item-has-error').first()).toBeVisible()
    await dialog.locator('.ant-drawer-footer button[type="button"]').last().click()
    await expect(dialog).toBeHidden()
    if (langCode === 'zh') {
      await create.click()
      await dialog.locator('input#bank').fill('demo')
      await page.keyboard.press('Escape')
      const prompt = page.locator('.ant-modal-confirm')
      await expect(prompt).toBeVisible()
      await prompt.locator('button.ant-btn-primary').click()
      await expect(dialog).toBeHidden()
      await page.route('**/fmis/api/{fund,recs}/**', (route) =>
        data(route, route.request().url().endsWith('/choices') ? [] : { total: 0, items: [] })
      )
      for (const [url, button, title] of [
        ['/fund/transfer', '新增账户转账', '账户转账'],
        ['/recs/receipt', '登记收款', '登记收款']
      ]) {
        await page.goto(url)
        await page.getByRole('button', { name: button, exact: true }).click({ timeout: 15000 })
        const operation = page.getByRole('dialog', { name: title })
        await expect(operation).toBeVisible()
        await operation.locator('button[type="submit"]').click()
        await expect(operation.locator('.ant-form-item-has-error').first()).toBeVisible()
        await page.keyboard.press('Escape')
        await expect(operation).toBeHidden()
      }
    }
  })
}
