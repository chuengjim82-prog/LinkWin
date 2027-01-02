import { test, expect } from '@playwright/test'

const languages = ['zh', 'en', 'ar'].map((langCode, i) => ({
  langCode,
  language: i + 1,
  langName: ['中文', 'English', 'العربية'][i],
  isDefault: i === 0,
  isFromRtl: i === 2
}))
const names = { zh: '吉达港', en: 'Jeddah Port', ar: 'ميناء جدة' }
const port = {
  id: 7,
  nameLtId: 77,
  code: 'SAJED',
  names,
  displayName: names.zh,
  cityId: 3,
  cityNames: { zh: '吉达', en: 'Jeddah', ar: 'جدة' },
  sortIndex: 0,
  isActived: true,
  countryId: 1
}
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
            menuCode: 'bzss.pod-ports',
            menuName: '卸货港口',
            names: { zh: '卸货港口', en: 'Ports of discharge', ar: 'موانئ التفريغ' },
            menuUrl: '/base/pod-port',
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
      },
      { id: 2, code2: 'CN', code3: 'CHN', names: { zh: '中国', en: 'China', ar: 'الصين' } }
    ])
  )
  const cityQueries = []
  await page.route('**/base/api/basc/city?*', (route) => {
    const params = new URL(route.request().url()).searchParams
    cityQueries.push(params)
    const country = params.get('countryId')
    const keyword = params.get('keyword')
    const cities =
      country === '1'
        ? [{ id: 3, countryId: 1, names: port.cityNames }]
        : [{ id: 4, countryId: 2, names: { zh: '上海' } }]
    return list(
      route,
      cities.filter(
        (city) => keyword && Object.values(city.names).some((name) => name.includes(keyword))
      )
    )
  })
  let rows = language === 'zh' ? [] : [port]
  const queries = []
  const writes = []
  let reject = true
  await page.route('**/bzss/api/base/pod-port**', (route) => {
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
    rows = [
      { ...input, cityNames: port.cityNames, id: 7, nameLtId: 77, displayName: input.names.zh }
    ]
    return data(route, req.method() === 'POST' ? 7 : null)
  })
  await page.goto('/base/pod-port')
  return { queries, writes, cityQueries }
}

test('卸货港口按国家筛选并联动城市，保存失败保留输入，增改删局部更新', async ({
  page
}, testInfo) => {
  const { queries, writes, cityQueries } = await setup(page)
  const search = page.getByRole('textbox', { name: '卸货港口关键字' })
  await expect(search).toBeVisible({ timeout: 20000 })
  await search.fill('SAJED')
  const choose = async (scope, name, label) => {
    await scope.getByRole('combobox', { name }).click()
    await page.locator('.ant-select-dropdown:visible').getByText(label).click()
  }
  await choose(page.locator('main'), '所在国家', /沙特/)
  await expect.poll(() => queries.at(-1)?.get('countryId')).toBe('1')
  await expect.poll(() => queries.at(-1)?.get('keyword')).toBe('SAJED')
  await page.getByRole('button', { name: '新增卸货港口' }).click()
  const form = page.locator('#pod-port-editor')
  await expect(form.getByText(/沙特/)).toBeVisible()
  await form.getByRole('textbox', { name: '编码' }).fill('SAJED')
  for (const lang of languages)
    await form.getByLabel('港口名称 · ' + lang.langName).fill(names[lang.langCode])
  const city = form.getByRole('combobox', { name: '所在城市' })
  const chooseCity = async (keyword, label) => {
    await city.click()
    await city.fill(keyword)
    await page.locator('.ant-select-dropdown:visible').getByText(label, { exact: true }).click()
    await expect(form.getByTitle(label, { exact: true })).toBeVisible()
  }
  expect(cityQueries).toHaveLength(0)
  await chooseCity('Jeddah', '吉达')
  await choose(form, '所在国家', /中国/)
  await expect(form.getByTitle('吉达', { exact: true })).toHaveCount(0)
  await chooseCity('上', '上海')
  await choose(form, '所在国家', /沙特/)
  await chooseCity('جدة', '吉达')
  expect(
    cityQueries.map((p) => [p.get('countryId'), p.get('keyword'), p.get('page'), p.get('size')])
  ).toEqual([
    ['1', 'Jeddah', '1', '30'],
    ['2', '上', '1', '30'],
    ['1', 'جدة', '1', '30']
  ])
  const save = page.getByRole('button', { name: /^保\s*存$/ })
  await save.click()
  await expect(page.getByText('保存失败，请重试')).toBeVisible()
  await expect(form.getByRole('textbox', { name: '编码' })).toHaveValue('SAJED')
  await save.click()
  await expect(page.getByText(names.zh, { exact: true })).toBeVisible()
  expect(writes[0]).toMatchObject({
    method: 'POST',
    input: {
      code: 'SAJED',
      names,
      countryId: 1,
      cityId: 3,
      isActived: true,
      sortIndex: 0
    }
  })
  expect(writes[0].input).not.toHaveProperty('nameLtId')
  await expect(search).toHaveValue('SAJED')
  await expect(page.locator('.ant-message-notice')).toHaveCount(0)
  await page.screenshot({
    path: testInfo.outputPath('pod-port-' + testInfo.project.name + '.png')
  })
  if (testInfo.project.name === 'desktop') {
    await expect(page.locator('aside').getByText('卸货港口', { exact: true })).toBeVisible()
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
  await expect(form.getByLabel('港口名称 · العربية')).toHaveValue(names.ar)
  await expect(form.getByTitle('吉达', { exact: true })).toBeVisible()
  expect(cityQueries).toHaveLength(3)
  await city.click()
  await city.fill('无匹配')
  await expect(page.getByText('未找到匹配的城市')).toBeVisible()
  await city.press('Escape')
  await expect(form.getByTitle('吉达', { exact: true })).toBeVisible()
  await form.getByLabel('港口名称 · 中文').fill('吉达伊斯兰港')
  await save.click()
  await expect(page.getByText('吉达伊斯兰港', { exact: true })).toBeVisible()
  expect(writes[1]).toMatchObject({
    method: 'PUT',
    input: { cityId: 3, names: { en: names.en, ar: names.ar } }
  })
  await page.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('吉达伊斯兰港', { exact: true })).toHaveCount(0)
  expect(queries.at(-1).get('countryId')).toBe('1')
  expect(queries.at(-1).get('keyword')).toBe('SAJED')
})

test('城市输入按需请求，丢弃过期结果，支持原地重试和滚动翻页', async ({ page }) => {
  await setup(page)
  const requests = []
  let release
  const delayed = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/base/api/basc/city?*', async (route) => {
    const params = new URL(route.request().url()).searchParams
    const keyword = params.get('keyword')
    const current = Number(params.get('page'))
    requests.push([keyword, current])
    if (keyword === '旧') {
      await delayed
      return route.fulfill({
        json: {
          code: 0,
          data: { total: 1, items: [{ id: 99, countryId: 1, names: { zh: '旧城市' } }] }
        }
      })
    }
    if (requests.length === 2) return route.fulfill({ json: { code: 500, message: '查询失败' } })
    const items = Array.from({ length: current === 1 ? 30 : 1 }, (_, i) => {
      const id = (current - 1) * 30 + i + 1
      return { id, countryId: 1, names: { zh: '城市' + id } }
    })
    return route.fulfill({ json: { code: 0, data: { items, total: 31 } } })
  })
  await page.getByRole('button', { name: '新增卸货港口' }).click({ timeout: 20000 })
  const form = page.locator('#pod-port-editor')
  const city = form.getByRole('combobox', { name: '所在城市' })
  await expect(city).toBeDisabled()
  await form.getByRole('combobox', { name: '所在国家' }).click()
  const popup = page.locator('.ant-select-dropdown:visible')
  await popup.getByText(/沙特/).click()
  await city.click()
  await expect(popup.getByText('搜索城市名称或译名')).toBeVisible()
  await city.fill('旧')
  await expect.poll(() => requests).toEqual([['旧', 1]])
  await city.fill('城')
  await city.fill('城市')
  await popup.getByRole('button', { name: /重\s*试/ }).click()
  await expect(popup.getByText('城市1', { exact: true })).toBeVisible()
  release()
  const list = popup.locator('.ant-select-dropdown-list-holder')
  await list.evaluate((element) => {
    element.scrollTop = element.scrollHeight
  })
  await expect
    .poll(() => requests)
    .toEqual([
      ['旧', 1],
      ['城市', 1],
      ['城市', 1],
      ['城市', 2]
    ])
  await expect(popup.getByText('旧城市')).toHaveCount(0)
  await popup.getByText('城市31', { exact: true }).click()
  await expect(form.getByTitle('城市31', { exact: true })).toBeVisible()
})

for (const lang of ['en', 'ar']) {
  test('卸货港口多语言显示 ' + lang, async ({ page }) => {
    await page.emulateMedia({ colorScheme: 'dark' })
    const { cityQueries } = await setup(page, lang)
    await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
    await expect(page.locator('main').getByRole('combobox').first()).toBeVisible({ timeout: 20000 })
    await expect(page.getByText(names[lang], { exact: true }).first()).toBeVisible()
    await expect(page.getByText(port.cityNames[lang], { exact: true }).first()).toBeVisible()
    await page
      .getByRole('button', { name: lang === 'ar' ? /تعديل/ : /Edit/ })
      .first()
      .click()
    await expect(page.locator('#pod-port-editor input[lang=ar]')).toHaveValue(names.ar)
    await expect(
      page.locator('#pod-port-editor').getByText(port.cityNames[lang], { exact: true })
    ).toBeVisible()
    expect(cityQueries).toHaveLength(0)
  })
}
