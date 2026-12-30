import { test, expect } from '@playwright/test'
import { noPageOverflow, selectTheme } from './helpers/workspace.mjs'

async function mockLanguages(page, locale = 'zh') {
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
  let rtl = locale === 'ar'
  await page.route('**/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    if (!/^\/(base\/)?api\//.test(path)) return route.continue()
    let data = {}
    const current = languages.find(
      (l) => l.langCode === (rtl ? 'ar' : locale === 'en' ? 'en' : 'zh')
    )
    const profile = {
      language: current.id,
      langCode: current.langCode,
      langName: current.lngNameNl,
      isFromRtl: current.isFromRtl
    }
    if (path.endsWith('/auth/refresh'))
      data = { ...profile, token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me')) data = profile
    if (path.endsWith('/auth/language-resources') && locale !== 'zh')
      data = {
        'Page.Language': { Code: 'Custom code' },
        'Page.LangArea': { Type: 'Custom type' },
        'Page.LangText': { Code: 'Custom text code' }
      }
    if (path.endsWith('/language'))
      data = {
        apps: [
          { id: 0, name: '公共模块' },
          { id: 1, name: '测试应用' }
        ],
        languages,
        areas
      }
    if (path.endsWith('/lang-text')) data = { total: 1, items: [row] }
    if (path.endsWith('/lang-text/9')) {
      row = { ...row, ...request.postDataJSON() }
      data = 9
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  return {
    setRtl(value) {
      rtl = value
    },
    getRow: () => row
  }
}
test('语言配置、模块树、翻译编辑及窗口切换', async ({ page }) => {
  const fixture = await mockLanguages(page)
  await page.goto('/#/basc/language')
  await expect(page.getByText('العربية', { exact: true })).toBeVisible({ timeout: 20000 })
  await noPageOverflow(page)
  await selectTheme(page, '深色主题')
  await page.goto('/#/basc/lang-text')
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
    fixture.setRtl(dir === 'rtl')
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
  expect(fixture.getRow().translations).toEqual({ 2: 'Save', 3: 'حفظ' })
})

for (const locale of ['en', 'ar']) {
  test('语言管理界面与资源覆盖 ' + locale, async ({ page }) => {
    const ar = locale === 'ar'
    await mockLanguages(page, locale)
    await page.goto('/#/basc/language')
    await expect(
      page.getByRole('region', { name: ar ? 'إعدادات اللغات' : 'Language settings' })
    ).toBeVisible({ timeout: 20000 })
    await expect(page.locator('html')).toHaveAttribute('dir', ar ? 'rtl' : 'ltr')
    const edit = page.getByRole('button', { name: ar ? 'تعديل' : 'Edit', exact: true }).first()
    await edit.click()
    await expect(page.getByRole('dialog').getByLabel('Custom code')).toBeDisabled()
    await page.keyboard.press('Escape')
    await page.goto('/#/basc/lang-text')
    await expect(
      page.getByRole('region', { name: ar ? 'إدارة الترجمات' : 'Translation management' })
    ).toBeVisible()
    await noPageOverflow(page)
    const mobile = page.viewportSize().width < 768
    if (mobile)
      await page
        .getByRole('button', { name: ar ? 'الوحدة' : 'Module', exact: true })
        .first()
        .click()
    await page.getByLabel(ar ? 'تعديل وحدة 通用操作' : 'Edit module 通用操作').click()
    await expect(page.getByRole('dialog').getByLabel('Custom type')).toBeDisabled()
    await page.keyboard.press('Escape')
    if (mobile) await page.keyboard.press('Escape')
    await edit.click()
    await expect(page.getByRole('dialog').getByLabel('Custom text code')).toHaveValue('Save')
    await expect(page.locator('textarea[lang="zh"]')).toHaveValue('保存')
    await expect(page.locator('textarea[lang="ar"]')).toHaveAttribute('dir', 'rtl')
    await noPageOverflow(page)
  })
}

test('语言配置手动重复查询刷新目录，输入时仅本地筛选', async ({ page }) => {
  await mockLanguages(page)
  let reads = 0
  page.on('request', (request) => {
    if (new URL(request.url()).pathname.endsWith('/language')) reads++
  })
  await page.goto('/#/basc/language')
  const arabic = page.getByText('العربية', { exact: true })
  await expect(arabic).toBeVisible({ timeout: 20000 })
  const before = reads
  const button = page.locator('[data-action="query"]')
  await button.click()
  await expect.poll(() => reads).toBe(before + 1)
  const input = button.locator('xpath=ancestor::form').getByRole('textbox')
  await input.fill('zh')
  await expect(arabic).toBeHidden()
  expect(reads).toBe(before + 1)
  await input.press('Enter')
  await expect.poll(() => reads).toBe(before + 2)
  await button.click()
  await expect.poll(() => reads).toBe(before + 3)
  await expect(input).toHaveValue('zh')
})
