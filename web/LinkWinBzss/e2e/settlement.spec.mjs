import { test, expect } from '@playwright/test'

for (const [path, width] of [
  ['finsxs/receivable', 1280],
  ['finscg/payable', 390],
  ['finsxs/receivable', 767],
  ['finscg/payable', 768]
]) {
  test(path + ' ' + width + ' 金额调整后须先重算，审批退回保留原因', async ({ page }) => {
    await page.setViewportSize({ width, height: 850 })
    await page.emulateMedia({ colorScheme: width === 390 ? 'dark' : 'light' })
    await page.route('**/base/api/auth/**', (r) =>
      r.fulfill({
        json: {
          code: 0,
          data: r.request().url().includes('menus')
            ? []
            : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
        }
      })
    )
    let status = 1
    const calls = []
    await page.route('**/bzss/api/' + path + '/**', (r) => {
      const p = r.request().postDataJSON()
      calls.push(p)
      if (p.action === 'submit') status = 2
      if (p.action === 'reject') status = 4
      if (p.action === 'approve') status = 3
      if (p.action === 'reopen') status = 1
      if (p.action === 'config')
        return r.fulfill({
          json: {
            code: 0,
            data: {
              rules: [],
              suppliers: [],
              quotes: [
                {
                  Id: 11,
                  BjCode: 'BJ-123',
                  BjName: '测试报价',
                  Party: '客户 A',
                  BegDate: '2027-01-01',
                  EndDate: '2027-12-31',
                  Currency: 'SAR',
                  Items: [
                    {
                      Id: 1,
                      FeeName: '清关服务费',
                      Price: 100,
                      Unit: '票',
                      PriceMode: 2,
                      WithTax: false,
                      TaxRate: 0
                    }
                  ],
                  VersionCode: 'Q1',
                  Revision: 0,
                  Active: false
                }
              ]
            }
          }
        })
      const input = p.input ?? { changes: {}, quotes: {}, routes: {}, extras: [] }
      const amount = input.changes.c1?.amount ?? 100
      const data =
        p.action === 'list'
          ? {
              total: 1,
              rights: ['view', 'edit', 'approve', 'configure'],
              rows: [
                {
                  id: 10,
                  number: 'HY-123',
                  bill: 'BL-1',
                  customer: '客户 A',
                  product: '清关派送',
                  status,
                  bills: []
                }
              ]
            }
          : {
              input,
              version: 'version',
              revision: 0,
              status,
              customerId: 1,
              priceDate: '2027-01-02',
              current: {
                issues: [],
                lines: [
                  {
                    key: 'c1',
                    partyId: 1,
                    subject: 'HY-123',
                    currency: 'SAR',
                    qty: 1,
                    price: 100,
                    amount,
                    calculated: 100,
                    paid: 0,
                    fee: '清关费',
                    basis: 'bill'
                  }
                ]
              },
              quotes: [],
              suppliers: [{ Id: 1, DisplayName: '供应商 A' }],
              fees: [],
              profit: [],
              history: []
            }
      return r.fulfill({ json: { code: 0, data } })
    })
    await page.goto('/' + path)
    const button = (name) => page.getByRole('button', { name, exact: true })
    const queryButton = button('查询')
    await expect(queryButton.locator('svg')).toBeVisible({ timeout: 15000 })
    await expect(queryButton).toHaveText(width < 768 ? '' : '查询')
    const settingsButton = button('计费设置')
    await expect(settingsButton).toBeVisible()
    await expect(settingsButton).toHaveText(width < 768 ? '' : '设置')
    await expect(settingsButton).toHaveAttribute('title', '计费设置')
    await checkAlignment(queryButton, settingsButton)
    const queryBg = await queryButton.evaluate(
      (el) => globalThis.getComputedStyle(el).backgroundColor
    )
    await expect(settingsButton).not.toHaveCSS('background-color', queryBg)
    await button('编辑').first().click()
    await expect(page.getByText('清关费')).toBeVisible()
    await page.getByRole('spinbutton').first().fill('120')
    await page.getByPlaceholder('调整原因').fill('附加服务')
    await expect(button('提交审批')).toBeDisabled()
    await button('重新计算').click()
    await expect(button('提交审批')).toBeEnabled()
    await button('提交审批').click()
    await page.locator('.ant-popconfirm .ant-btn-primary').click()
    const list = page.locator('[aria-busy]').filter({ hasText: 'HY-123' }).last()
    await expect(list.getByText(/待审批$/).first()).toBeVisible()
    await button('审批').first().click()
    if (width === 1280) {
      await button('审批通过').click()
      await page.locator('.ant-popconfirm .ant-btn-primary').click()
      await expect(list.getByText(/已确认$/).first()).toBeVisible()
      await button('查看').first().click()
      await page.getByPlaceholder('反确认原因').fill('补录费用')
      await button('反确认').click()
      await page.locator('.ant-popconfirm .ant-btn-primary').click()
      await expect.poll(() => calls.find((c) => c.action === 'reopen')?.reason).toBe('补录费用')
      await button('计费设置').click()
      await page.getByRole('tab', { name: '报价审核' }).click()
      await expect(page.getByText(/清关服务费/)).toBeVisible()
      await button('审核生效').click()
      await page.locator('.ant-popconfirm .ant-btn-primary').click()
      await expect.poll(() => calls.find((c) => c.action === 'activate')?.version).toBe('Q1')
      return
    }
    await page.getByPlaceholder('退回原因').fill('请补凭证')
    await page.getByRole('button', { name: /退\s*回/ }).click()
    await expect.poll(() => calls.find((c) => c.action === 'reject')?.reason).toBe('请补凭证')
    await expect(button('编辑')).toBeVisible()
    expect(calls.find((c) => c.action === 'submit').input.changes.c1.amount).toBe(120)
  })
}

async function checkAlignment(query, settings) {
  await expect
    .poll(async () => {
      const a = await query.boundingBox()
      const b = await settings.boundingBox()
      return a && b && [a.x - b.x, a.width - b.width, a.height - b.height]
    })
    .toEqual([0, 0, 0])
}

for (const [langCode, short, full] of [
  ['en', 'Settings', 'Pricing settings'],
  ['ar', 'الإعدادات', 'إعدادات التسعير']
]) {
  test('计费设置多语言及对齐 ' + langCode, async ({ page }) => {
    const languages = ['zh', 'en', 'ar'].map((code, i) => ({
      langCode: code,
      language: i + 1,
      langName: ['中文', 'English', 'العربية'][i],
      isFromRtl: i === 2,
      isDefault: i === 0
    }))
    await page.route('**/base/api/auth/**', (r) => {
      const key = new URL(r.request().url()).pathname.split('/').at(-1)
      const data = { menus: [], languages, 'language-resources': {} }[key] ?? {
        userName: 'test',
        nickName: 'test',
        token: 'mock',
        expiresIn: 3600,
        ...languages.find((l) => l.langCode === langCode)
      }
      return r.fulfill({ json: { code: 0, data } })
    })
    const rows = [1, 2, 3, 4].map((status) => ({
      id: status,
      number: 'TEST-' + status,
      status,
      bills: []
    }))
    let rights = ['view', 'configure']
    await page.route('**/bzss/api/**/view', (r) =>
      r.fulfill({ json: { code: 0, data: { total: rows.length, rights, rows } } })
    )
    for (const path of ['finsxs/receivable', 'finscg/payable']) {
      rights = ['view', 'configure', 'edit', 'approve']
      await page.goto('/' + path)
      const settings = page.getByRole('button', { name: full, exact: true })
      await expect(settings).toHaveText(short, { timeout: 15000 })
      await expect(settings).toHaveAttribute('title', full)
      await checkAlignment(page.locator('button[data-action="query"]'), settings)
      const action = (en, ar) =>
        page.getByRole('button', { name: langCode === 'ar' ? ar : en, exact: true })
      const edit = action('Edit', 'تعديل')
      const review = action('Review', 'مراجعة')
      const view = action('View', 'عرض')
      await expect(edit).toHaveCount(2)
      await expect(review).toHaveCount(1)
      await expect(view).toHaveCount(1)
      rights = ['view']
      await page.locator('button[data-action="query"]').click()
      await expect(view).toHaveCount(4)
      await expect(edit).toHaveCount(0)
      await expect(review).toHaveCount(0)
    }
  })
}

async function mockLogin(page) {
  await page.route('**/base/api/auth/**', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: r.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
}

test('销售应收确认切换状态页签保留关键词并回到首页', async ({ page }) => {
  await mockLogin(page)
  const calls = []
  await page.route('**/bzss/api/finsxs/receivable/view', (r) => {
    const query = r.request().postDataJSON()
    calls.push(query)
    const rows = query.status ? [] : [{ id: 1, number: 'TEST-' + query.page, status: 1, bills: [] }]
    return r.fulfill({
      json: { code: 0, data: { total: rows.length ? 21 : 0, rights: ['view'], rows } }
    })
  })
  await page.goto('/finsxs/receivable')
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  await expect(tab('全部')).toHaveAttribute('aria-selected', 'true', { timeout: 15000 })
  await page.getByPlaceholder('关键字').fill('TEST')
  await page.getByPlaceholder('关键字').press('Enter')
  await expect.poll(() => calls.at(-1)?.keyword).toBe('TEST')
  await page.locator('.ant-pagination-item-2').click()
  await expect(page.getByText('TEST-2')).toBeVisible()
  for (const [status, name] of ['全部', '待确认', '待审批', '已确认', '已退回'].entries()) {
    if (!status) continue
    await tab(name).click()
    await expect.poll(() => calls.at(-1)).toMatchObject({ keyword: 'TEST', page: 1, status })
    await expect(page.getByText('TEST-2')).toHaveCount(0)
  }
  await tab('全部').click()
  await expect(page.getByText('TEST-1')).toBeVisible()
})

test('列表短时断连可恢复，持续失败仅手动重载，保留查询条件', async ({ page }) => {
  await mockLogin(page)
  const calls = []
  let unavailable = false
  await page.route('**/bzss/api/finsxs/receivable/view', (r) => {
    const request = r.request().postDataJSON()
    calls.push(request)
    if (calls.length === 1 || unavailable) return r.fulfill({ status: 503, body: '' })
    return r.fulfill({
      json: {
        code: 0,
        data: {
          total: 1,
          rights: ['view'],
          rows: [{ id: 1, number: 'TEST-001', status: 1, bills: [] }]
        }
      }
    })
  })
  await page.goto('/finsxs/receivable')
  await expect(page.getByText('TEST-001', { exact: false }).first()).toBeVisible({ timeout: 15000 })
  unavailable = true
  const start = calls.length
  await page.getByPlaceholder('关键字').fill('TEST')
  await page.getByPlaceholder('关键字').press('Enter')
  const alert = page.getByRole('alert').filter({ hasText: 'HTTP 503' })
  await expect(alert).toBeVisible({ timeout: 12000 })
  expect(calls.length - start).toBe(3)
  unavailable = false
  await alert.getByRole('button').click()
  await expect(alert).toHaveCount(0)
  await expect.poll(() => calls.length - start).toBe(4)
  expect(calls.at(-1)).toEqual(calls[start])
  expect(calls.at(-1).keyword).toBe('TEST')
})
