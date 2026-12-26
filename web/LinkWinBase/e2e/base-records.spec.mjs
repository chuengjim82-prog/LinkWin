import { test, expect } from '@playwright/test'

const records = {
  countries: {
    code2: 'CN',
    code3: 'CHN',
    names: { zh: '中国', en: 'China' },
    sortIndex: 0
  },
  cities: { names: { zh: '上海', en: 'Shanghai' }, countryId: 1 },
  currencies: { code: 'USD', names: { zh: '美元', en: 'US dollar' }, symbol: '$' },
  companies: {
    code: 'COMPANY1',
    nameLc: '示例公司',
    nameEn: 'Demo',
    isActived: true,
    crNumber: 'CR1',
    legalName: '测试',
    regDate: null,
    expDate: '2030-01-02T00:00:00',
    countryId: 1
  }
}

test('基础资料列表切换布局保留查询，抽屉编辑保存及新增取消', async ({ page }) => {
  test.setTimeout(100000)
  const rows = Object.entries(records).map(([name, fields]) => ({
    name,
    path: '/basc/' + name,
    row: { id: 1, remark: '初始', ...fields }
  }))
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (!/^\/(base\/)?api\//.test(url.pathname)) return route.continue()
    const locale = {
      language: 1,
      langCode: 'zh',
      langName: '中文',
      isFromRtl: false,
      isDefault: true
    }
    let data = {}
    if (url.pathname.endsWith('/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试', ...locale }
    if (url.pathname.endsWith('/auth/languages'))
      data = [
        locale,
        { language: 2, langCode: 'en', langName: 'English', isFromRtl: false, isDefault: false }
      ]
    if (url.pathname.endsWith('/menus')) data = []
    if (url.pathname.endsWith('/me')) data = locale
    for (const { name, path, row } of rows) {
      if (url.pathname.endsWith(path)) data = { items: [row], total: 1 }
      if (url.pathname.endsWith(path + '/1') && req.method() === 'PUT') {
        const body = req.postDataJSON()
        if (name === 'countries') {
          expect(body).toEqual({ ...records.countries, sortIndex: 12, remark: name + '备注' })
        }
        if (name === 'cities' || name === 'currencies') {
          expect(body).toEqual({ ...records[name], remark: name + '备注' })
        }
        if (name === 'companies') {
          expect(body).toEqual({
            ...records.companies,
            expDate: '2030-01-02',
            remark: name + '备注'
          })
        }
        Object.assign(row, body)
        data = null
      }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  const mobile = page.viewportSize().width < 768
  if (mobile) await page.emulateMedia({ colorScheme: 'dark' })
  for (const { name, path, row } of rows) {
    await page.goto('/#' + path)
    const list = page
      .locator('section')
      .filter({ has: page.locator('[data-action="query"]') })
      .last()
    const entry = list.locator(mobile ? 'article' : 'tr.ant-table-row')
    await expect(entry).toHaveCount(1, { timeout: 20000 })
    await expect(entry).toContainText(row.names?.zh || row.nameLc)
    if (mobile) {
      await expect
        .poll(() => entry.evaluate((card) => card.scrollWidth - card.clientWidth))
        .toBeLessThanOrEqual(1)
    }
    const bar = list.locator('form')
    await expect
      .poll(() => bar.evaluate((f) => f.scrollWidth <= f.clientWidth + 1 && f.clientHeight <= 46))
      .toBe(true)
    await bar.getByRole('textbox').fill('保留')
    await entry.getByRole('button', { name: '编辑', exact: true }).click()
    const drawer = page.locator('.ant-drawer').getByRole('dialog')
    await expect(drawer).toBeVisible()
    await expect(drawer.getByRole('checkbox')).toHaveCount(0)
    if (name === 'countries') {
      await expect(drawer.locator('input[lang=en]')).toHaveValue('China')
      const sort = drawer.getByRole('spinbutton')
      await expect(sort).toHaveValue('0')
      await sort.fill('12')
    }
    await drawer.locator('textarea').fill(name + '备注')
    if (name === 'countries' && !mobile) {
      for (const width of [767, 768, 1440]) {
        await page.setViewportSize({ width, height: 900 })
        await expect(list.locator('article')).toHaveCount(width < 768 ? 1 : 0)
        await expect(drawer.locator('textarea')).toHaveValue(name + '备注')
      }
    }
    await drawer.getByRole('button', { name: /保\s*存/ }).click()
    await expect(drawer).toHaveCount(0)
    await expect(entry).toContainText(name + '备注')
    await expect(bar.getByRole('textbox')).toHaveValue('保留')
    await bar.locator('[data-action="create"]').click()
    await expect(drawer.getByRole('checkbox')).toBeVisible()
    await drawer.getByRole('button', { name: /取\s*消/ }).click()
    await expect(drawer).toHaveCount(0)
  }
})
