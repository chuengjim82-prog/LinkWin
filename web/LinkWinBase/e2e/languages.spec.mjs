import { test, expect } from '@playwright/test'
import { readFile } from 'node:fs/promises'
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
        'Page.LangItem': { Code: 'Custom text code' }
      }
    if (path.endsWith('/language'))
      data = {
        apps: [
          { id: 0, name: '公共模块' },
          { id: 1, name: '测试应用' },
          { id: 2, name: '业务系统' },
          { id: 3, name: '财务系统' }
        ],
        languages,
        areas
      }
    if (path.endsWith('/lang-item')) data = { total: 1, items: [row] }
    if (path.endsWith('/lang-item/9')) {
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
test('批量补译复用、粘贴、预览确认及冲突重试', async ({ page }) => {
  await mockLanguages(page)
  const requests = []
  await page.route('**/basc/lang-item/health', async (route) => {
    const data = ['保存', '提交', '返回', '名称{name}'].map((original, i) => ({
      kind: 'Missing',
      itemId: i + 1,
      textCode: 'Item' + i,
      original,
      appsId: 0,
      areaCode: 'Common',
      langCode: 'ar',
      suggestion: i < 2 ? 'حفظ' : null
    }))
    await route.fulfill({ json: { code: 0, data: requests.length === 2 ? [] : data } })
  })
  await page.route('**/basc/lang-item/missing', async (route) => {
    expect(route.request().method()).toBe('PUT')
    requests.push(route.request().postDataJSON())
    await route.fulfill({
      json: requests.length === 1 ? { code: 400, message: '冲突' } : { code: 0, data: 4 }
    })
  })
  await page.goto('/#/basc/lang-item')
  await page.getByRole('button', { name: '数据检查' }).click()
  await page.getByRole('button', { name: '批量补译' }).click()
  const dialog = page.getByRole('dialog', { name: '批量补译' })
  const field = (n) => dialog.getByRole('textbox', { name: '译文 ' + n, exact: true })
  await field(2).fill('إرسال')
  await dialog.getByRole('button', { name: /复用本地译文/ }).click()
  await expect(field(1)).toHaveValue('حفظ')
  await expect(field(2)).toHaveValue('إرسال')
  await expect(field(1)).toHaveAttribute('dir', 'rtl')
  const paste = dialog.getByRole('textbox', { name: '批量粘贴' })
  await paste.fill('رجوع')
  const apply = dialog.getByRole('button', { name: '填入空白项' })
  await expect(apply).toBeDisabled()
  await paste.fill('رجوع\nالاسم')
  await apply.click()
  const review = dialog.getByRole('button', { name: '预览 4 条译文' })
  await expect(review).toBeDisabled()
  await field(4).fill('الاسم {name}')
  await review.click()
  await noPageOverflow(page)
  expect(requests).toHaveLength(0)
  const save = dialog.getByRole('button', { name: '确认保存 4 条' })
  await save.click()
  await expect(dialog.getByText(/未能保存本批译文/)).toBeVisible()
  await expect(dialog.getByText('الاسم {name}', { exact: true })).toBeVisible()
  await save.click()
  await expect(page.getByText('未发现异常')).toBeVisible()
  expect(requests[1]).toEqual(requests[0])
  expect(requests[1][1]).toEqual({
    itemId: 2,
    original: '提交',
    languageId: 3,
    langCode: 'ar',
    translation: 'إرسال'
  })
})

test('数据检查只读筛选、导出和刷新', async ({ page }) => {
  await mockLanguages(page)
  let checks = 0
  await page.route('**/basc/lang-item/health', async (route) => {
    expect(route.request().method()).toBe('GET')
    checks++
    const data = Array.from({ length: 22 }, (_, i) => ({
      kind: 'Missing',
      itemId: i + 1,
      textCode: i === 0 ? '=SUM(1)' : 'Item' + i,
      original: '名称',
      appsId: 0,
      areaCode: 'Common',
      langCode: i === 21 ? 'ar' : 'en'
    }))
    await route.fulfill({ json: { code: 0, data: checks === 1 ? data : [] } })
  })
  await page.goto('/#/basc/lang-item')
  await page.getByRole('button', { name: '数据检查' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText('共 22 项，筛选后 22 项')).toBeVisible()
  await drawer.getByRole('combobox', { name: '目标语言' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '英语' }).click()
  await expect(drawer.getByText('共 22 项，筛选后 21 项')).toBeVisible()
  const download = page.waitForEvent('download')
  await drawer.getByRole('button', { name: '导出筛选结果' }).click()
  const csv = await readFile(await (await download).path(), 'utf8')
  expect(csv).toContain("'=SUM(1)")
  expect(csv).toContain('Item20')
  expect(csv).not.toContain('Item21')
  await noPageOverflow(page)
  await drawer.getByRole('button', { name: '重新检查' }).click()
  await expect(drawer.getByText('未发现异常')).toBeVisible()
})

test('语言配置、模块树、翻译编辑及窗口切换', async ({ page }, testInfo) => {
  const fixture = await mockLanguages(page)
  await page.goto('/#/basc/language')
  await expect(page.getByText('العربية', { exact: true })).toBeVisible({ timeout: 20000 })
  await noPageOverflow(page)
  await page.goto('/#/basc/lang-item')
  await expect(page.getByText('未翻译', { exact: true })).toBeVisible()
  await noPageOverflow(page)
  const all = page.getByRole('tab', { name: '全部应用', exact: true })
  const shared = page.getByRole('tab', { name: '公共模块', exact: true })
  await expect(all).toHaveAttribute('aria-selected', 'true')
  const types = page.getByRole('tab', { name: '全部类型', exact: true })
  const frontend = page.getByRole('tab', { name: '前端', exact: true })
  await expect(types).toHaveAttribute('aria-selected', 'true')
  const appBox = await all.boundingBox()
  const typeBox = await types.boundingBox()
  if (page.viewportSize().width < 768) {
    expect(typeBox.y).toBeGreaterThan(appBox.y)
  } else {
    const appCenter = appBox.y + appBox.height / 2
    const typeCenter = typeBox.y + typeBox.height / 2
    expect(Math.abs(typeCenter - appCenter)).toBeLessThan(1)
    expect(typeBox.x).toBeGreaterThan(appBox.x + appBox.width)
  }
  await page.screenshot({ path: testInfo.outputPath('language-filter-tabs.png') })
  await selectTheme(page, '深色主题')
  await noPageOverflow(page)
  const controls = page
    .getByRole('region', { name: '语言维护' })
    .locator('[class*="controlsPanel"]')
  await expect(controls).toHaveCSS('background-image', 'none')
  const filterColor = await controls.evaluate(
    (el) => globalThis.getComputedStyle(el).backgroundColor
  )
  await page.screenshot({ path: testInfo.outputPath('language-filters-dark.png') })
  await frontend.click()
  await page.getByRole('tab', { name: '测试应用', exact: true }).click()
  await expect(page.getByText('新增顶级模块', { exact: true })).toBeVisible()
  await expect(page.locator('[class*="emptyTools"]')).toHaveCSS('background-color', filterColor)
  await expect(page.getByRole('button', { name: '数据检查', exact: true })).toBeVisible()
  if (page.viewportSize().width < 768)
    await expect(page.getByRole('button', { name: '模块', exact: true })).toBeVisible()
  await shared.click()
  await expect(shared).toHaveAttribute('aria-selected', 'true')
  await expect(frontend).toHaveAttribute('aria-selected', 'true')
  await types.click()
  await expect(shared).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('未翻译', { exact: true })).toBeVisible()
  if (page.viewportSize().width < 768)
    await page
      .getByRole('button', { name: /模\s*块/, exact: true })
      .first()
      .click()
  await expect(page.getByRole('combobox', { name: '筛选应用' })).toHaveCount(0)
  await expect(page.getByRole('combobox', { name: '筛选模块类型' })).toHaveCount(0)
  const treeFilters = page.locator('aside > div').filter({
    has: page.getByRole('textbox', { name: '搜索模块' })
  })
  await expect(treeFilters).toHaveCSS('background-color', filterColor)
  await page.getByRole('button', { name: '全部展开', exact: true }).click()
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
    await expect(shared).toHaveAttribute('aria-selected', 'true')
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
    await page.goto('/#/basc/lang-item')
    await expect(
      page.getByRole('region', { name: ar ? 'إدارة الترجمات' : 'Translation management' })
    ).toBeVisible()
    await expect(
      page.getByRole('tab', { name: ar ? 'كل التطبيقات' : 'All applications' })
    ).toHaveAttribute('aria-selected', 'true')
    await expect(page.getByRole('tab', { name: ar ? 'كل الأنواع' : 'All types' })).toHaveAttribute(
      'aria-selected',
      'true'
    )
    await noPageOverflow(page)
    const mobile = page.viewportSize().width < 768
    if (mobile)
      await page
        .getByRole('button', { name: ar ? 'الوحدة' : 'Module', exact: true })
        .first()
        .click()
    await page.getByRole('button', { name: ar ? 'توسيع الكل' : 'Expand all', exact: true }).click()
    await expect(page.getByRole('button', { name: ar ? 'طي الكل' : 'Collapse all' })).toBeVisible()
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
