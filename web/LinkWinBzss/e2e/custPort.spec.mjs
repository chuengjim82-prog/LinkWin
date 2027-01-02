import { test, expect } from '@playwright/test'

const languages = ['zh', 'en', 'ar'].map((langCode, i) => ({
  langCode,
  language: i + 1,
  langName: ['中文', 'English', 'العربية'][i],
  isDefault: i === 0,
  isFromRtl: i === 2
}))
const names = { zh: '利雅得机场', en: 'Riyadh Airport', ar: 'مطار الرياض' }
const port = {
  id: 7,
  nameLtId: 77,
  num: 8,
  code: 'RUH',
  names,
  displayName: names.zh,
  portType: 'AirPort',
  sortIndex: 0,
  isActived: true,
  countryId: 1
}
const types = [
  ['SeaPort', '海运港口', 'Seaport', 'ميناء بحري'],
  ['AirPort', '空运机场', 'Airport', 'مطار'],
  ['LandPort', '陆运口岸', 'Land border crossing', 'منفذ بري']
].map(([itemCode, zh, en, ar], i) => ({
  id: i + 1,
  itemCode,
  names: { zh, en, ar },
  displayName: zh
}))

async function setup(page, language = 'zh') {
  const data = (route, data) => route.fulfill({ json: { code: 0, data } })
  const list = (route, items) => data(route, { items, total: items.length })
  await page.route('**/base/api/auth/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').at(-1)
    const menus = [
      {
        id: 24,
        menuCode: 'bzss.base',
        menuName: '基础资料',
        names: { zh: '基础资料', en: 'Master data', ar: 'البيانات الأساسية' },
        menuUrl: '',
        children: [
          {
            id: 109,
            menuCode: 'bzss.cust-ports',
            menuName: '清关口岸',
            names: { zh: '清关口岸', en: 'Customs ports', ar: 'منافذ التخليص الجمركي' },
            menuUrl: '/base/cust-port',
            children: []
          }
        ]
      }
    ]
    const responses = { menus, languages, 'language-resources': {} }
    return data(
      route,
      responses[key] ?? {
        userName: 'test',
        nickName: 'demo',
        token: 'mock',
        expiresIn: 3600,
        ...languages.find((x) => x.langCode === language)
      }
    )
  })
  await page.route('**/base/api/basc/country?*', (route) =>
    list(route, [
      {
        id: 1,
        code2: 'SA',
        code3: 'SAU',
        names: { zh: '沙特', en: 'Saudi Arabia', ar: 'السعودية' }
      }
    ])
  )
  await page.route('**/base/api/basc/option/PortType?*', (route) => list(route, types))
  let rows = language === 'zh' ? [] : [port]
  const queries = []
  const writes = []
  let reject = true
  await page.route('**/bzss/api/base/cust-port**', (route) => {
    const req = route.request()
    if (req.method() === 'GET') {
      queries.push(new URL(req.url()).searchParams)
      return list(route, rows)
    }
    if (req.method() === 'DELETE') {
      rows = []
      return data(route, null)
    }
    if (reject) {
      reject = false
      return route.fulfill({ json: { code: 400, message: '保存失败，请重试' } })
    }
    const input = req.postDataJSON()
    writes.push({ method: req.method(), input })
    rows = [{ ...input, id: 7, nameLtId: 77, displayName: input.names.zh }]
    return data(route, req.method() === 'POST' ? 7 : null)
  })
  await page.goto('/base/cust-port')
  return { queries, writes }
}

test('清关口岸按选项编码筛选，保存失败保留输入，增改删局部更新', async ({ page }, testInfo) => {
  const { queries, writes } = await setup(page)
  const search = page.getByRole('textbox', { name: '清关口岸关键字' })
  await expect(search).toBeVisible({ timeout: 20000 })
  await search.fill('RUH')
  const tabs = page.getByRole('group', { name: '口岸类型' })
  await expect(tabs.getByRole('tab').first()).toHaveAttribute('aria-selected', 'true')
  await tabs.getByText('空运机场', { exact: true }).click()
  await expect(tabs.getByRole('tab', { name: '空运机场' })).toHaveAttribute('aria-selected', 'true')
  await expect.poll(() => queries.at(-1)?.get('portType')).toBe('AirPort')
  await expect.poll(() => queries.at(-1)?.get('keyword')).toBe('RUH')
  await page.getByRole('button', { name: '新增清关口岸' }).click()
  const form = page.locator('#cust-port-editor')
  await expect(form.getByText('空运机场', { exact: true })).toBeVisible()
  await form.getByRole('spinbutton', { name: '编号' }).fill('8')
  await form.getByRole('textbox', { name: '编码' }).fill('RUH')
  for (const lang of languages)
    await form.getByLabel('口岸名称 · ' + lang.langName).fill(names[lang.langCode])
  await form.getByRole('combobox', { name: '所在国家' }).click()
  await page.locator('.ant-select-dropdown:visible').getByText(/沙特/).click()
  const save = page.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await expect(form.getByRole('textbox', { name: '编码' })).toHaveValue('RUH')
  await save.click()
  await expect(page.getByText(names.zh, { exact: true })).toBeVisible()
  expect(writes[0]).toMatchObject({
    method: 'POST',
    input: {
      num: 8,
      code: 'RUH',
      names,
      countryId: 1,
      portType: 'AirPort',
      isActived: true,
      sortIndex: 0
    }
  })
  expect(writes[0].input).not.toHaveProperty('nameLtId')
  await expect(search).toHaveValue('RUH')
  await expect(page.locator('.ant-message-notice')).toHaveCount(0)
  await page.screenshot({
    path: testInfo.outputPath('cust-port-' + testInfo.project.name + '.png')
  })
  if (testInfo.project.name === 'desktop') {
    await expect(page.locator('aside').getByText('清关口岸', { exact: true })).toBeVisible()
    const reads = queries.length
    for (const width of [767, 768]) {
      await page.setViewportSize({ width, height: 860 })
      await expect(
        page.locator(width === 767 ? 'article' : 'tbody').getByText(names.zh, { exact: true })
      ).toBeVisible()
    }
    expect(queries.length).toBe(reads)
  } else {
    const card = page.locator('main article').first()
    expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  }
  await page.getByRole('button', { name: '编辑' }).click()
  await expect(form.getByLabel('口岸名称 · العربية')).toHaveValue(names.ar)
  await form.getByLabel('口岸名称 · 中文').fill('利雅得国际机场')
  await save.click()
  await expect(page.getByText('利雅得国际机场', { exact: true })).toBeVisible()
  expect(writes[1]).toMatchObject({
    method: 'PUT',
    input: { portType: 'AirPort', names: { en: names.en, ar: names.ar } }
  })
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('利雅得国际机场', { exact: true })).toHaveCount(0)
  expect(queries.at(-1).get('portType')).toBe('AirPort')
  expect(queries.at(-1).get('keyword')).toBe('RUH')
})

for (const lang of ['en', 'ar']) {
  test('清关口岸多语言显示 ' + lang, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    await setup(page, lang)
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(
      page.getByRole('group', { name: lang === 'ar' ? 'نوع المنفذ' : 'Port type' })
    ).toBeVisible({ timeout: 20000 })
    await expect(page.getByText(names[lang], { exact: true }).first()).toBeVisible()
    await expect(page.getByText(types[1].names[lang], { exact: true }).first()).toBeVisible()
    await page
      .getByRole('button', { name: lang === 'ar' ? /تعديل/ : /Edit/ })
      .first()
      .click()
    await expect(page.locator('#cust-port-editor input[lang=ar]')).toHaveValue(names.ar)
  })
}

test('单元格快捷复制开关即时控制口岸列表', async ({ page }) => {
  await setup(page, 'en')
  await expect(page.getByText(names.en, { exact: true }).first()).toBeVisible({ timeout: 20000 })
  const toggle = page.getByRole('button', { name: /quick cell copy/ })
  if (page.viewportSize().width < 768) {
    await expect(toggle).toHaveCount(0)
    return
  }
  const cell = page.locator('tbody td').filter({ hasText: 'RUH' }).first()
  await cell.hover()
  await expect(cell.locator('[data-cell-copy]')).toBeVisible()
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-pressed', 'false')
  await cell.hover()
  await expect(cell.locator('[data-cell-copy]')).toHaveCount(0)
  await toggle.click()
  await cell.hover()
  await expect(cell.locator('[data-cell-copy]')).toBeVisible()
})

test('清关口岸重复查询保留类型，每次提交只请求一次', async ({ page }) => {
  const { queries } = await setup(page)
  const button = page.locator('[data-action="query"]')
  await expect.poll(() => queries.length, { timeout: 20000 }).toBeGreaterThan(0)
  await expect(button).toBeEnabled()
  const before = queries.length
  await button.click()
  await expect.poll(() => queries.length).toBe(before + 1)
  await expect(button).toBeEnabled()
  const tabs = page.getByRole('group', { name: '口岸类型' })
  await tabs.getByText('空运机场', { exact: true }).click()
  await expect.poll(() => queries.at(-1)?.get('portType')).toBe('AirPort')
  await expect(button).toBeEnabled()
  expect(queries.length).toBe(before + 2)
  await button.click()
  await expect.poll(() => queries.length).toBe(before + 3)
  expect(queries.at(-1).get('portType')).toBe('AirPort')
})
