import { test, expect } from '@playwright/test'
import { noPageOverflow, selectTheme } from './helpers/workspace.mjs'

test('语言配置、模块树、翻译编辑及窗口切换', async ({ page }) => {
  const languages = ['zh', 'en', 'ar'].map((langCode, i) => ({
    id: i + 1,
    langCode,
    lngNameCn: ['中文', '英语', '阿拉伯语'][i],
    lngNameNl: ['中文', 'English', 'العربية'][i],
    isActived: true,
    isDefault: i === 0,
    isFromRtl: i === 2,
    sortIndex: i + 1
  }))
  const areas = [
    {
      id: 7,
      appsId: 0,
      areaType: 1,
      hasTexts: true,
      parentId: 0,
      areaName: '通用操作',
      areaCode: 'Common',
      sortIndex: 0
    }
  ]
  let row = {
    id: 9,
    areaId: 7,
    textName: '保存按钮',
    textCode: 'Save',
    defaultVal: '保存',
    sortIndex: 1,
    translations: { 2: 'Save' }
  }
  let rtl = false
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (!/^\/(base\/)?api\//.test(path)) return route.continue()
    let data = {}
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me'))
      data = rtl
        ? { language: 3, langCode: 'ar', langName: 'العربية', isFromRtl: true }
        : { language: 1, langCode: 'zh', langName: '中文', isFromRtl: false }
    if (path.endsWith('/language-catalog'))
      data = {
        apps: [
          { id: 0, name: '公共模块' },
          { id: 1, name: '测试应用' }
        ],
        languages,
        areas
      }
    if (path.endsWith('/lang-texts')) data = { total: 1, items: [row] }
    if (path.endsWith('/lang-texts/9')) {
      row = { ...row, ...request.postDataJSON() }
      data = 9
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/languages')
  await expect(page.getByText('العربية', { exact: true })).toBeVisible({ timeout: 20000 })
  await noPageOverflow(page)
  await selectTheme(page, '深色主题')
  await page.goto('/#/lang-texts')
  await expect(page.getByText('未翻译', { exact: true })).toBeVisible()
  await noPageOverflow(page)
  if (page.viewportSize().width < 768)
    await page
      .getByRole('button', { name: /模\s*块/, exact: true })
      .first()
      .click()
  await page.getByLabel('筛选应用').click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: '测试应用' }).click()
  await expect(page.getByText('新增顶级模块', { exact: true })).toBeAttached()
  await page.getByLabel('筛选应用').click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: '公共模块' }).click()
  await page.getByRole('button', { name: '在通用操作下新增模块' }).click()
  await expect(page.getByLabel('模块编码')).toBeVisible()
  await page.keyboard.press('Escape')
  if (page.viewportSize().width < 768) await page.keyboard.press('Escape')
  await page
    .getByRole('button', { name: /^编\s*辑$/ })
    .first()
    .click()
  const arabic = page.locator('textarea[lang="ar"]')
  await expect(arabic).toHaveAttribute('dir', 'rtl')
  await arabic.fill('حفظ')
  for (const dir of ['rtl', 'ltr']) {
    rtl = dir === 'rtl'
    await page.evaluate(() => globalThis.dispatchEvent(new Event('focus')))
    await expect(page.locator('html')).toHaveAttribute('dir', dir)
    await expect(arabic).toHaveValue('حفظ')
  }
  for (const width of [767, 768]) {
    await page.setViewportSize({ width, height: 820 })
    await expect(arabic).toHaveValue('حفظ')
  }
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /保\s*存/ })
    .click()
  await expect(page.getByText('حفظ', { exact: true })).toBeVisible()
  expect(row.translations).toEqual({ 2: 'Save', 3: 'حفظ' })
})
