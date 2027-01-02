import { test, expect } from '@playwright/test'
test('资金账户下拉分类与提交编码', async ({ page }) => {
  const data = (route, data) => route.fulfill({ json: { code: 0, data } })
  const menus = [
    {
      id: 1,
      menuCode: 'fmis.base',
      menuName: '基础数据',
      menuUrl: '',
      children: [
        {
          id: 2,
          menuCode: 'fmis.account-fund',
          menuName: '资金账户',
          menuUrl: '/bzss/account-fund',
          children: []
        }
      ]
    }
  ]
  await page.route('**/base/api/auth/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').at(-1)
    return data(
      route,
      { menus, languages: [], 'language-resources': {} }[key] ?? {
        userName: 'test',
        nickName: 'demo',
        token: 'mock',
        expiresIn: 3600,
        langCode: 'zh',
        language: 1
      }
    )
  })
  const choices = [
    ['FundAcctType', '4', '员工备用金'],
    ['FundAprvType', '2', '无需登录'],
    ['company', '8', '测试结算主体'],
    ['country', '9', '中国'],
    ['currency', 'CNY', '人民币'],
    ['user', '5', '测试用户']
  ].map(([kind, code, label]) => ({ kind, code, label }))
  const queries = []
  let saved
  await page.route('**/fmis/api/bzss/account-fund**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      saved = req.postDataJSON()
      return data(route, 1)
    }
    if (!req.url().endsWith('/choices')) queries.push(new URL(req.url()).searchParams)
    return data(route, req.url().endsWith('/choices') ? choices : { items: [], total: 0 })
  })
  await page.goto('/bzss/account-fund')
  await page.getByRole('tab', { name: '员工备用金' }).click()
  await expect.poll(() => queries.at(-1)?.get('accountType')).toBe('4')
  expect(queries.at(-1).get('page')).toBe('1')
  await page.getByRole('tab', { name: '全部', exact: true }).click()
  await expect.poll(() => queries.at(-1)?.has('accountType')).toBe(false)
  await page.getByRole('button', { name: '新增资金账户' }).click()
  const form = page.locator('form#account-fund-editor')
  for (const [key, value] of Object.entries({
    shortName: '测试',
    accountName: '测试账户',
    accountNum: '0012',
    accountBank: '测试银行'
  }))
    await form.locator('#' + key).fill(value)
  for (const [key, label] of Object.entries({
    statusi: '正常',
    companyId: '测试结算主体',
    accountType: '员工备用金',
    approveType: '无需登录',
    countryId: '中国',
    currency: '人民币',
    makerId: '测试用户',
    approverId: '测试用户',
    reconcilerId: '测试用户'
  })) {
    await form.locator('#' + key).click()
    await page
      .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
      .filter({ hasText: label })
      .click()
  }
  const date = form.locator('#openDate')
  await date.fill('2027-01-02')
  await date.press('Enter')
  await form.locator('#openAmount').fill('999999999999999999.99')
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect
    .poll(() => saved)
    .toMatchObject({
      statusi: 1,
      companyId: 8,
      openDate: '2027-01-02',
      openAmount: '999999999999999999.99',
      accountType: 4,
      approveType: 2,
      countryId: 9,
      currency: 'CNY',
      accountNum: '0012'
    })
})
