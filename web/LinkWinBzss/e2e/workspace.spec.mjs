import { pricingOptions } from './pricingOptions.mjs'
import { test, expect } from '@playwright/test'

async function mockPayTypes(page) {
  await page.route('**/base/api/basc/option/PayFeeType**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: {
          total: 2,
          items: [
            { id: 11, itemCode: '1', displayName: '测试缴费', names: { zh: '测试缴费' } },
            { id: 12, itemCode: '2', displayName: '其他缴费', names: { zh: '其他缴费' } }
          ]
        }
      }
    })
  )
}

test.beforeEach(async ({ page }) => {
  await page.route('**/base/api/basc/option/SuppType**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: {
          total: 2,
          items: [
            { id: 2, itemCode: 'TRUCK', names: { zh: '运输公司', en: 'Transport company' } },
            { id: 3, itemCode: 'CustAgent', names: { zh: '清关代理', en: 'Agent' } }
          ]
        }
      }
    })
  )
  await page.route('**/base/api/auth/**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: route.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
})
test('清关授权码错误重试、授权函和空列表', async ({ page }, testInfo) => {
  let failed = true
  const rows = [
    {
      id: 8,
      authzNo: 'SA-2026-008',
      consigneeName: '海湾贸易有限公司',
      custPortName: '吉达港',
      authzTypes: 'IMPORT',
      authzExps: 'Multi Time',
      isActived: true,
      begDate: '2026-06-01',
      endDate: '2027-05-31',
      formFileId: 3,
      fileNameO: '进口清关授权函.pdf'
    },
    {
      id: 9,
      authzNo: 'SA-2026-009',
      consigneeName: '远航物流有限公司',
      custPortName: '达曼港',
      authzTypes: 'EXPORT',
      authzExps: 'Single Time',
      isActived: false,
      begDate: '2026-10-01',
      endDate: '2026-12-31'
    }
  ]
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  await page.route('**/bzss/api/base/consignee-no**', (route) => {
    if (failed) {
      failed = false
      return route.fulfill({ json: { code: 500, message: '模拟查询失败' } })
    }
    const items = new URL(route.request().url()).searchParams.has('keyword') ? [] : rows
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/consignee-no')
  await page.getByRole('alert').getByRole('button').click()
  await expect(page.getByText('SA-2026-008')).toBeVisible()
  await expect(page.getByRole('button', { name: '删除授权函' })).toBeAttached()
  if (process.env.LW_SCREENSHOTS) {
    await page.screenshot({
      path: process.env.LW_SCREENSHOTS + '/' + testInfo.project.name + '.png'
    })
  }
  const picker = page.waitForEvent('filechooser')
  await page.getByRole('button', { name: '上传授权函' }).click()
  await (
    await picker
  ).setFiles({ name: 'letter.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test') })
  await expect(page.getByRole('dialog')).toContainText('letter.pdf')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toBeHidden()
  await page.locator('main form input').first().fill('no match')
  await page.locator('[data-action="query"]').click()
  await expect(page.locator('main .ant-empty')).toBeVisible()
  await page.getByRole('button', { name: /重\s*置/ }).click()
  await expect(page.getByText('SA-2026-009')).toBeVisible()
})

test('清关授权码跨屏切换保留筛选、分页和编辑草稿', async ({ page }, testInfo) => {
  const reads = []
  let row = {
    id: 41,
    authzNo: 'AUTH-41',
    consigneeId: 2,
    custPortId: 2,
    consigneeName: 'Consignee'.repeat(9),
    custPortName: 'Port',
    authzTypei: 1,
    authzExpi: 2,
    authzTypes: 'IMPORT',
    authzExps: 'Multi Time',
    begDate: '2026-01-01',
    endDate: '2027-01-01',
    isActived: true
  }
  await page.emulateMedia({ colorScheme: testInfo.project.name === 'narrow' ? 'dark' : 'light' })
  await page.route('**/bzss/api/base/**', (route) => {
    const url = new URL(route.request().url())
    if (route.request().method() === 'PUT') {
      row = { ...row, ...route.request().postDataJSON() }
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    if (!url.pathname.endsWith('/consignee-no'))
      return route.fulfill({
        json: { code: 0, data: { items: [{ id: 2, code: 'A', nameEn: 'test' }], total: 1 } }
      })
    reads.push(url.searchParams)
    const second = url.searchParams.get('page') === '2'
    const items = [second ? row : { ...row, id: 1, authzNo: 'AUTH-1' }]
    return route.fulfill({ json: { code: 0, data: { items, total: 21 } } })
  })
  const mobile = { width: Math.min(767, page.viewportSize().width), height: 900 }
  await page.setViewportSize({ width: 768, height: 900 })
  await page.goto('/base/consignee-no')
  await expect(page.getByText('AUTH-1', { exact: true })).toBeVisible()
  await expect(page.getByRole('main')).toHaveCSS('padding', '0px')
  await expect(page.locator('[data-action="create"]')).toHaveCSS(
    'background-color',
    testInfo.project.name === 'narrow' ? 'rgb(182, 205, 177)' : 'rgb(70, 115, 232)'
  )
  await expect(page.getByRole('columnheader').first()).toHaveText('ID')
  await page.locator('main form input').first().fill('AUTH')
  await page.locator('[data-action="query"]').click()
  await expect.poll(() => reads.at(-1)?.get('keyword')).toBe('AUTH')
  await page.locator('.ant-pagination-next').click()
  await expect(page.getByText('AUTH-41', { exact: true })).toBeVisible()
  const count = reads.length
  await page.setViewportSize(mobile)
  const card = page.getByRole('article', { name: 'AUTH-41' })
  await expect(card).toBeVisible()
  await expect(page.getByRole('main')).toHaveCSS('padding', '0px')
  await expect(page.locator('main table')).toHaveCount(0)
  await expect(card.getByRole('button', { name: '上传授权函' })).toBeVisible()
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await card.getByRole('button', { name: /编辑/ }).click()
  const drawer = page.getByRole('dialog')
  await drawer.locator('#authzNo').fill('AUTH-42')
  await page.setViewportSize({ width: 768, height: 900 })
  await expect(drawer.locator('#authzNo')).toHaveValue('AUTH-42')
  expect(reads).toHaveLength(count)
  await drawer.getByRole('button', { name: /保\s*存/ }).click()
  await expect(page.getByText('AUTH-42', { exact: true })).toBeVisible()
  expect(reads.at(-1).get('page')).toBe('2')
  expect(reads.at(-1).get('keyword')).toBe('AUTH')
})

test('清关授权码新增抽屉支持返回、校验和保存', async ({ page }) => {
  const records = []
  await page.route('**/bzss/api/base/**', (route) => {
    const key = new URL(route.request().url()).pathname.split('/').at(-1)
    if (key === 'consignee-no' && route.request().method() === 'POST') {
      records.push({ ...route.request().postDataJSON(), id: 1 })
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    const items = key === 'consignee-no' ? records : [{ id: 2, code: 'A', nameEn: key }]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/consignee-no')
  const add = page.locator('main [data-action="create"]')
  const drawer = page.locator('.ant-drawer').getByRole('dialog')
  await add.click()
  await drawer.getByRole('button', { name: '返回' }).click()
  await expect(drawer).toBeHidden()
  await add.click()
  const save = drawer.getByRole('button', { name: /保\s*存/, exact: true }).last()
  await save.click()
  await expect(drawer.getByText('请填写授权码')).toBeVisible()
  for (const index of [0, 1]) {
    await drawer.locator('.ant-select').nth(index).click()
    await page.locator('.ant-select-item-option:visible').first().click()
  }
  await drawer.locator('#authzNo').fill('AUTH-123')
  await save.click()
  await expect(drawer).toBeHidden()
  await expect(page.getByText('AUTH-123', { exact: true })).toBeVisible()
  expect(records).toHaveLength(1)
})

test('提单收件人新增抽屉取消后清空，保存后刷新列表', async ({ page }, testInfo) => {
  if (testInfo.project.name === 'notebook') await page.setViewportSize({ width: 982, height: 1221 })
  const items = []
  const country = { id: 8, names: { zh: '沙特', en: 'Saudi' }, code2: 'SA', code3: 'KSA' }
  await page.route('**/api/basc/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [country], total: 1 } } })
  )
  await page.route('**/api/base/consignee**', (route) => {
    if (route.request().method() === 'POST') {
      items.push({ ...route.request().postDataJSON(), id: 1 })
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/consignee')
  const add = page.locator('main [data-action="create"]')
  const drawer = page.locator('.ant-drawer').getByRole('dialog')
  const keyword = page.locator('main form input').first()
  await keyword.fill('C001')
  await add.click()
  await drawer.locator('.ant-drawer-header').getByRole('button', { name: '返回' }).click()
  await expect(drawer).toBeHidden()
  await expect(keyword).toHaveValue('C001')
  expect(items).toHaveLength(0)
  await add.click()
  const viewport = page.viewportSize()
  const width = viewport.width >= 768 ? 640 : viewport.width
  const panel = page.locator('.ant-drawer-content-wrapper')
  await expect(panel).toHaveCSS('width', width + 'px')
  await expect
    .poll(async () => Math.round((await panel.boundingBox())?.x))
    .toBe(viewport.width - width)
  await drawer.getByLabel('编码').fill('temp')
  await drawer.getByRole('button', { name: /取\s*消/ }).click()
  await page
    .locator('.ant-modal-confirm')
    .getByRole('button', { name: /放\s*弃/ })
    .click()
  await expect(drawer).toBeHidden()
  await add.click()
  await expect(drawer.getByLabel('编码')).toHaveValue('')
  await drawer.getByLabel('编码').fill('C001')
  await drawer.getByLabel('英文名称').fill('Consignee One')
  await drawer.getByLabel('本地名称').fill('收件人一')
  const address = 'Riyadh\nBuilding 12'
  await drawer.locator('textarea#address').fill(address)
  await drawer.locator('.ant-select').click()
  await page.locator('.ant-select-item-option').filter({ hasText: 'Saudi' }).click()
  await drawer.locator('textarea#address').press('Meta+s')
  await expect(drawer).toBeHidden()
  await expect(page.locator(listRow(page)).getByText('Consignee One')).toBeVisible()
  expect(items).toHaveLength(1)
  expect(items[0].address).toBe(address)
  await page.locator(listRow(page)).getByRole('button', { name: /编辑/ }).click()
  await expect(page.getByRole('dialog').locator('textarea#address')).toHaveValue(address)
})

test('提单收件人手机卡片合并同名字段并保留文件操作', async ({ page }) => {
  if (page.viewportSize().width >= 768) await page.setViewportSize({ width: 686, height: 900 })
  if (page.viewportSize().width === 320) await page.emulateMedia({ colorScheme: 'dark' })
  const row = {
    id: 1,
    code: 'C001',
    nameEn: '收件人一',
    nameLc: '收件人一',
    isActived: true,
    custRegNo: 'CR1',
    custVatNo: 'VAT1',
    contact: 'Test Contact',
    phone: '12345678',
    address: 'Riyadh'.repeat(18),
    files: [
      { id: 1, attnType: 'ConsigneeCR' },
      { id: 2, attnType: 'VATCertificate', formFileId: 3 }
    ]
  }
  await page.route('**/api/basc/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/api/base/consignee**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [row], total: 1 } } })
  )
  await page.goto('/base/consignee')
  const card = page.locator('article[data-resource="consignees"]')
  await expect(card.getByText('收件人一', { exact: true })).toHaveCount(1)
  await expect(card).not.toContainText(/联系人|电话|地址|Test Contact|12345678|Riyadh/)
  await expect(card).toContainText('CR1')
  await expect(card).toContainText('VAT1')
  await expect(card.getByText('1 / 2')).toBeVisible()
  const files = card.getByRole('button', { name: /相关文件/ })
  await expect(files).toHaveAttribute('aria-expanded', 'false')
  await expect(card.getByText('商业登记证')).toBeHidden()
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await files.click()
  await expect(files).toHaveAttribute('aria-expanded', 'true')
  await expect(card.getByRole('button', { name: '打开增值税登记证' })).toBeVisible()
  await expect(card.getByRole('button', { name: '删除增值税登记证' })).toBeVisible()
  await expect(card.getByText('商业登记证')).toBeVisible()
  const firstFile = await card.getByText('商业登记证').boundingBox()
  const secondFile = await card.getByText('增值税登记证').boundingBox()
  expect(secondFile.y).toBeGreaterThanOrEqual(firstFile.y + firstFile.height)
  expect(secondFile.x).toBeCloseTo(firstFile.x, 0)
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  const bounds = await card.boundingBox()
  const search = await page
    .locator('main form')
    .filter({ has: page.locator('[data-action="query"]') })
    .boundingBox()
  expect(bounds.x).toBeCloseTo(search.x, 0)
  expect(bounds.width).toBeCloseTo(search.width, 0)
  expect(bounds.y - search.y - search.height).toBeLessThanOrEqual(16)
  const picker = page.waitForEvent('filechooser')
  await card.getByText('商业登记证').click()
  const chooser = await picker
  await chooser.setFiles({
    name: 'proof.pdf',
    mimeType: 'application/pdf',
    buffer: Buffer.from('test')
  })
  await expect(page.getByRole('dialog')).toContainText('proof.pdf')
})

test('提单收件人查询框填满按钮左侧空间并保持单行', async ({ page }) => {
  await page.route('**/api/{base/consignee,basc/country}**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.goto('/base/consignee')
  const bar = page.locator('main form').filter({ has: page.locator('[data-action="query"]') })
  await expect(bar.getByRole('button')).toHaveCount(3)
  const input = await bar.locator('.ant-input-affix-wrapper').boundingBox()
  expect(input.height).toBe(page.viewportSize().width < 768 ? 44 : 40)
  const buttons = await bar.getByRole('button').all()
  for (const button of buttons) {
    const box = await button.boundingBox()
    expect(box.height).toBe(input.height)
    await expect(button).toHaveCSS('border-radius', '10px')
    expect(box.y).toBeCloseTo(input.y, 0)
  }
  const query = await buttons[0].boundingBox()
  expect(query.x - input.x - input.width).toBeLessThanOrEqual(9)
  expect(await bar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('查询失败可重试，删除末页唯一行后回退', async ({ page }) => {
  let failed = true,
    deleted = false
  let release
  const refresh = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/base/api/basc/currency**', async (route) => {
    if (failed) {
      failed = false
      return route.fulfill({ json: { code: 500, message: '模拟查询失败' } })
    }
    if (route.request().method() === 'DELETE') {
      deleted = true
      return route.fulfill({ json: { code: 0 } })
    }
    const second = new URL(route.request().url()).searchParams.get('page') === '2'
    if (second && deleted) await refresh
    const items = second ? (deleted ? [] : [{ id: 21, code: 'LAST' }]) : [{ id: 1, code: 'FIRST' }]
    return route.fulfill({ json: { code: 0, data: { items, total: deleted ? 20 : 21 } } })
  })
  await page.goto('/basc/currency')
  await page.getByRole('button', { name: '重新加载' }).click()
  await expect(page.getByText('FIRST')).toBeVisible()
  await page.locator('.ant-pagination-next button').click()
  await expect(page.getByText('LAST')).toBeVisible()
  await page.getByRole('button', { name: '删除' }).click()
  const reloading = page.waitForRequest((request) => {
    const url = new URL(request.url())
    return (
      deleted && url.pathname.endsWith('/basc/currency') && url.searchParams.get('page') === '2'
    )
  })
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  try {
    await reloading
    await expect(page.getByText('LAST')).toBeVisible()
  } finally {
    release()
  }
  await expect(page.getByText('FIRST')).toBeVisible()
  await page.getByRole('button', { name: /新\s*增/ }).click()
  await expect(page.getByRole('dialog').locator('textarea')).toHaveAttribute('rows', '3')
})
test('业务侧栏按目录配置展开，保留空值和旧接口的默认展开行为', async ({ page }) => {
  await page.route('**/base/api/msg/message/unread-count', (route) =>
    route.fulfill({ json: { code: 0, data: 0 } })
  )
  const menus = [false, true, null, undefined].map((isExpand, i) => ({
    id: i + 1,
    menuName: '分组' + i,
    menuUrl: '',
    isExpand,
    children: [{ id: i + 10, menuName: '子项' + i, menuUrl: '/base/item' + i, children: [] }]
  }))
  await page.route('**/base/api/auth/menus**', (route) =>
    route.fulfill({ json: { code: 0, data: menus } })
  )
  await page.goto('/home')
  if (page.viewportSize().width < 768)
    await page.getByRole('button', { name: '打开导航菜单' }).click()
  const group = (i) => page.getByRole('menuitem', { name: '分组' + i })
  await expect(group(0)).toHaveAttribute('aria-expanded', 'false', { timeout: 15000 })
  for (const i of [1, 2, 3]) await expect(group(i)).toHaveAttribute('aria-expanded', 'true')
  await group(0).click()
  await expect(page.getByRole('menuitem', { name: '子项0' })).toBeVisible()
  await group(1).click()
  await expect(group(1)).toHaveAttribute('aria-expanded', 'false')
})

test('业务侧栏按菜单配置显示目录和子项图标', async ({ page }) => {
  await page.setViewportSize({ width: 980, height: 900 })
  const menus = ['UserOutlined', 'User', 'HeartTwoTone'].map((menuIcon, index) => ({
    id: index + 1,
    menuIcon,
    menuName: ['客户管理', '供应商管理', '产品服务'][index],
    menuUrl: '',
    children: [
      {
        id: index + 10,
        menuName: '子项' + index,
        menuIcon: 'StarFilled',
        menuUrl: ['/home', '/base/supplier', '/base/services'][index],
        children: []
      }
    ]
  }))
  await page.route('**/base/api/auth/menus**', (route) =>
    route.fulfill({ json: { code: 0, data: menus } })
  )
  await page.goto('/home')
  const groups = page.locator('.ant-menu-submenu-title')
  await expect(groups.locator('[data-icon-name="UserOutlined"] .anticon-user')).toHaveCount(2)
  await expect(groups.locator('[data-icon-name="HeartTwoTone"] .anticon-heart')).toBeVisible()
  await expect(page.locator('.ant-menu-item .anticon-star').first()).toBeVisible()
})

test('登录页不请求业务页面模块', async ({ page }) => {
  const requests = []
  page.on('request', (r) => requests.push(r.url()))
  await page.route('**/base/api/auth/refresh', (r) =>
    r.fulfill({ status: 401, json: { code: 401 } })
  )
  await page.goto('/login')
  await expect(page.getByPlaceholder('请输入密码')).toBeVisible()
  expect(requests.some((url) => /\/(Shell|ResourcePage|CgBjQuotePage\/index)\.tsx/.test(url))).toBe(
    false
  )
})

test('公司主体回填注册国家，注册日期可空，重复打开复用国家字典', async ({ page }) => {
  let calls = 0
  await page.route('**/base/api/basc/country**', (route) => {
    calls++
    const items = [{ id: 8, names: { zh: '中国', en: 'China' }, code2: 'CN', code3: 'CHN' }]
    return route.fulfill({ json: { code: 0, data: { items, total: 1 } } })
  })
  await page.route('**/base/api/basc/company**', (route) => {
    const items = [
      { id: 1, countryId: 8, nameLc: '示例公司', regDate: null, expDate: '2030-01-02T00:00:00' }
    ]
    return route.fulfill({ json: { code: 0, data: { items, total: 1 } } })
  })
  await page.goto('/basc/company')
  for (let i = 0; i < 2; i++) {
    await page.getByRole('button', { name: /^编辑公司 / }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog.getByText(/China/).first()).toBeVisible()
    await expect(dialog.getByLabel('注册日期')).toHaveValue('')
    await expect(dialog.getByLabel('有效期至')).toHaveValue('2030-01-02')
    await page.keyboard.press('Escape')
    await expect(dialog).toBeHidden()
  }
  expect(calls).toBe(1)
})
test('采购报价按当前页回显供应商，支持远程搜索', async ({ page }) => {
  const requests = []
  await page.route(
    (url) => /^\/(base\/|bzss\/)?api\//.test(url.pathname),
    async (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/auth/')) return route.fallback()
      let items = []
      if (url.pathname.endsWith('/search')) items = [{ id: 1, supplierId: 23, bjCode: 'BJ-001' }]
      if (url.pathname.endsWith('/supplier')) {
        requests.push(url.searchParams)
        items = url.searchParams.has('ids')
          ? [{ id: 23, code: 'S23', displayName: '回显供应商' }]
          : url.searchParams.get('keyword')
            ? [{ id: 24, code: 'S24', displayName: '远程结果' }]
            : []
      }
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    }
  )
  await page.goto('/finscg/bj-info')
  await expect(page.getByText('S23-回显供应商').first()).toBeVisible()
  expect(requests.some((q) => q.get('ids') === '23')).toBeTruthy()
  const search = page.getByRole('combobox', { name: '供应商' })
  await search.click()
  await search.fill('远程')
  await expect(page.getByText('S24-远程结果').first()).toBeVisible()
  expect(requests.some((q) => q.get('keyword') === '远程')).toBeTruthy()
})

function sheetEditor(page, name) {
  return page.getByRole(page.viewportSize().width >= 768 ? 'dialog' : 'region', {
    name,
    exact: true
  })
}

function listRow(page) {
  return page.viewportSize().width >= 768 ? 'tbody tr[data-row-key]' : 'article'
}

test('按业务类型独立切换产品、子类型和基础服务', async ({ page }) => {
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    const servKindId = Number(url.searchParams.get('servKindId'))
    const items =
      path === 'serv1-kind'
        ? [
            { id: 1, code: 'SEA', displayName: '海运', names: { zh: '海运' } },
            { id: 2, code: 'ROAD', displayName: '陆运', names: { zh: '陆运' } }
          ]
        : [
            {
              id: 11,
              servKindId,
              code: 'TEST',
              displayName: path + '-' + servKindId,
              names: { zh: path + '-' + servKindId }
            },
            {
              id: 12,
              servKindId,
              code: 'OTHER',
              displayName: '其他服务',
              names: { zh: '其他服务' }
            }
          ]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  async function switchCatalog(name) {
    await page.getByText(name, { exact: true }).filter({ visible: true }).click()
  }
  await page.goto('/base/services')
  await expect(page.locator(listRow(page)).getByText('serv3-name-1')).toBeVisible({
    timeout: 20000
  })
  if (page.viewportSize().width >= 768) {
    const table = page.locator('#service-catalog .ant-table-content')
    const rows = table.locator('tr[data-row-key]')
    await rows.first().getByText('TEST', { exact: true }).click()
    await expect(rows.first()).toHaveAttribute('aria-selected', 'true')
    await expect(rows.first().locator('td').first()).not.toHaveCSS('box-shadow', 'none')
    await rows.last().getByText('OTHER', { exact: true }).click()
    await expect(rows.first()).toHaveAttribute('aria-selected', 'false')
    await expect(rows.last()).toHaveAttribute('aria-selected', 'true')
    await expect(table).toHaveCSS('scrollbar-width', 'none')
    if (await table.evaluate((el) => el.scrollWidth > el.clientWidth + 1)) {
      const scrollbar = page.getByRole('region', { name: '表格横向滚动' })
      await expect(scrollbar).toBeVisible()
      await scrollbar.evaluate((el) => (el.scrollLeft = 20))
      await expect.poll(() => table.evaluate((el) => el.scrollLeft)).toBeGreaterThan(0)
    }
  }
  const categories = page.locator('#service-catalog > [aria-label="服务分类"]')
  await expect(categories).toBeVisible()
  const bar = await categories.boundingBox()
  const search = await page.getByRole('textbox', { name: '产品服务关键字' }).boundingBox()
  expect(bar.y + bar.height).toBeLessThanOrEqual(search.y)
  expect(bar.width).toBeCloseTo((await page.locator('#service-catalog').boundingBox()).width, 0)
  const help = page.getByRole('button', { name: '配置说明' })
  const manage = page.getByRole('button', { name: '管理业务类型' })
  const gear = await manage.locator('svg').boundingBox()
  const question = await help.locator('svg').boundingBox()
  expect(gear.height).toBe(16)
  expect(question.height).toBe(16)
  expect(Math.abs(gear.y - question.y)).toBeLessThan(1)
  const picker = page.getByRole('tab', { name: '海运' })
  const top = await picker.boundingBox()
  const link = await help.boundingBox()
  expect(Math.abs(link.y + link.height / 2 - top.y - top.height / 2)).toBeLessThan(2)
  const cards = page.locator(listRow(page))
  await expect(cards).toHaveCount(2)
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(second.y).toBeGreaterThanOrEqual(first.y + first.height)
  expect(second.x).toBe(first.x)
  expect(first.width).toBeGreaterThan((await page.getByRole('main').boundingBox()).width * 0.8)
  async function checkGuide(title, text) {
    await help.click()
    const guide = page.getByRole('dialog', { name: title + '配置说明', exact: true })
    await expect(guide.getByText(text)).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(guide).toBeHidden()
  }
  await checkGuide('产品服务', /集装箱和散装船都能使用/)
  await switchCatalog('业务子类')
  await expect(page.locator(listRow(page)).getByText('serv2-type-1')).toBeVisible()
  await checkGuide('业务子类', '如何新增业务子类')
  await page.getByRole('button', { name: '新增业务子类' }).click()
  const subtype = sheetEditor(page, '新增业务子类')
  await expect(subtype.getByRole('button', { name: /更多设置/ })).toHaveCount(0)
  await expect(subtype.getByRole('switch')).toBeVisible()
  await expect(subtype.locator('textarea')).toBeVisible()
  await subtype.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(picker).toHaveAttribute('aria-selected', 'true')
  const road = page.getByRole('tab', { name: '陆运' })
  await road.click()
  await expect(road).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('serv2-type-2')).toBeVisible()
  await switchCatalog('基础服务')
  await expect(page.locator(listRow(page)).getByText('serv4-item-2')).toBeVisible()
  await checkGuide('基础服务', '如何添加并复用基础服务')
  await page.getByRole('button', { name: '新增基础服务' }).click()
  const service = sheetEditor(page, '新增基础服务')
  await expect(service.getByText(/陆运/)).toBeVisible()
  await expect(service.getByRole('button', { name: /更多设置/ })).toHaveCount(0)
  await expect(service.getByRole('switch')).toBeVisible()
  await expect(service.locator('textarea')).toBeVisible()
})

test('产品组成一次追加多项基础服务并保留已有组成', async ({ page }) => {
  const requests = []
  const parts = [
    {
      id: 32,
      servNameId: 7,
      servItemId: 8,
      servItemDisplayName: '头程',
      sortIndex: 4,
      isActived: true
    }
  ]
  await page.route('**/bzss/api/base/serv**', (route) => {
    const url = new URL(route.request().url())
    const path = url.pathname.split('/').at(-1)
    if (route.request().method() === 'PUT' && url.pathname.endsWith('/services/39'))
      return route.fulfill({ json: { code: 0 } })
    if (url.pathname.endsWith('/services/append/7') && route.request().method() === 'POST') {
      const ids = route.request().postDataJSON()
      requests.push(ids)
      if (requests.length === 1)
        return route.fulfill({ json: { code: 400, message: '模拟保存失败' } })
      for (const id of ids)
        parts.push({
          id: id + 30,
          servNameId: 7,
          servItemId: id,
          servItemDisplayName: id === 9 ? '清关' : '派送',
          sortIndex: id - 4,
          isActived: true
        })
      return route.fulfill({ json: { code: 0, data: null } })
    }
    const items =
      path === 'serv1-kind'
        ? [{ id: 1, displayName: '海运', names: { zh: '海运' }, code: 'SEA' }]
        : path === 'serv3-name'
          ? [
              {
                id: 7,
                servKindId: 1,
                displayName: '清派',
                names: { zh: '清派' },
                code: 'CD',

                isActived: true,
                isSale: true,
                isBuy: true,
                sortIndex: 1
              }
            ]
          : path === 'serv4-item' && url.searchParams.get('servKindId') === '1'
            ? [
                {
                  id: 8,
                  servKindId: 1,
                  displayName: '头程',
                  names: { zh: '头程' },
                  code: 'FT',
                  isActived: true
                },
                {
                  id: 9,
                  servKindId: 1,
                  displayName: '清关',
                  names: { zh: '清关' },
                  code: 'CC',
                  isActived: true
                },
                {
                  id: 10,
                  servKindId: 1,
                  displayName: '派送',
                  names: { zh: '派送' },
                  code: 'DL',
                  isActived: true
                },
                {
                  id: 11,
                  servKindId: 1,
                  displayName: '暂存',
                  names: { zh: '暂存' },
                  code: 'ST',
                  isActived: false
                }
              ]
            : path === 'services-view' && url.searchParams.get('servNameId') === '7'
              ? parts
              : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/services')
  const compose = page.getByRole('button', { name: /^组\s*成$/ })
  await expect(compose).toBeInViewport({ ratio: 1 })
  await expect(page.getByRole('button', { name: '删除产品服务 清派' })).toBeInViewport({ ratio: 1 })
  await compose.click()
  const partsView = sheetEditor(page, '清派 · 产品服务组成')
  await expect(partsView).toBeVisible()
  const desktop = page.viewportSize().width >= 768
  if (desktop) {
    await expect(partsView).toHaveCSS('width', '640px')
    await expect(compose).toBeVisible()
    await page.mouse.click(60, 180)
    await expect(partsView).toBeVisible()
  } else {
    await expect(compose).toBeHidden()
  }
  await partsView.getByRole('button', { name: '新增组成' }).click()
  const editor = sheetEditor(page, '新增产品服务组成')
  const submit = editor.getByRole('button', { name: /添\s*加/ })
  await expect(submit).toBeDisabled()
  await expect(editor.getByRole('checkbox', { name: /清关|派送/ })).toHaveCount(2)
  await editor.getByText('清关（CC）').click()
  await editor.getByText('派送（DL）').click()
  await submit.click()
  await expect(editor.getByText('模拟保存失败')).toBeVisible()
  await expect(editor.getByRole('checkbox', { checked: true })).toHaveCount(2)
  await editor.getByRole('checkbox', { name: '保存后继续新增' }).check()
  await submit.click()
  await expect(editor).toBeHidden()
  const cards = partsView.getByRole('article')
  await expect(cards).toHaveCount(3)
  await expect(cards.first()).toContainText('执行顺序 4')
  await expect(cards.first()).toContainText('启用')
  await expect(partsView.getByRole('table')).toHaveCount(0)
  await expect(page.getByText('头程', { exact: true })).toBeVisible()
  await expect(page.getByText('清关', { exact: true })).toBeVisible()
  await expect(page.getByText('派送', { exact: true })).toBeVisible()
  expect(requests).toEqual([
    [9, 10],
    [9, 10]
  ])
  await expect(page.getByRole('button', { name: '新增组成' })).toBeDisabled()
  await page.getByRole('button', { name: '编辑产品服务组成 清关' }).click()
  await expect(sheetEditor(page, '编辑产品服务组成').getByRole('spinbutton')).toHaveValue('5')
  await sheetEditor(page, '编辑产品服务组成')
    .getByRole('button', { name: /更多设置/ })
    .click()
  await sheetEditor(page, '编辑产品服务组成').locator('textarea').fill('组成已修改')
  await sheetEditor(page, '编辑产品服务组成')
    .getByRole('button', { name: /^保\s*存$/ })
    .click()
  await expect(partsView.getByText('组成已修改')).toBeVisible()
  await expect(partsView).toBeVisible()
  if (desktop) await partsView.locator('.ant-drawer-close').click()
  else await partsView.getByRole('button', { name: /^返\s*回$/ }).click()
  await expect(partsView).toBeHidden()
  await expect(compose).toBeVisible()
})

for (const [title, routePath, parentKey] of [
  ['销售报价模板', 'finsxs/bj-tpl-info', 'xsBjTplId'],
  ['采购报价模板', 'finscg/bj-tpl-info', 'cgBjTplId'],
  ['销售报价单', 'finsxs/bj-info', 'xsBjInfoId'],
  ['采购报价单', 'finscg/bj-info', 'cgBjInfoId']
]) {
  const purchase = parentKey.startsWith('cg')
  const quote = parentKey.endsWith('InfoId')
  const itemPath = quote ? 'bj-item' : 'bj-tpl-item'
  const infoPath = quote ? 'bj-info' : 'bj-tpl-info'
  test(title + '返回原页保留筛选且不重查', async ({ page }) => {
    const reads = []
    const row = {
      id: 7,
      bjName: title,
      bjCode: 'T7',
      servKindId: 1,
      servTypeId: 11,
      servNameId: 21,
      isActived: true,
      statusi: 1
    }
    await page.route('**/{bzss,base}/api/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/auth/')) return route.fallback()
      const search = path.endsWith('/search')
      const info = path.endsWith('/' + infoPath + '/7')
      if (search || info || path.endsWith('/' + itemPath)) reads.push(path)
      if (path.endsWith('/' + itemPath)) {
        const items = Array.from({ length: 30 }, (_, i) => ({
          id: i + 1,
          [parentKey]: 7,
          unit: '票',
          price: i
        }))
        return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
      }
      return route.fulfill({
        json: { code: 0, data: info ? row : { items: search ? [row] : [], total: search ? 1 : 0 } }
      })
    })
    await page.goto('/' + routePath)
    const inline = purchase && page.viewportSize().width >= 768
    const edit = page.getByRole('button', { name: '编辑', exact: true })
    await expect(edit).toBeVisible({ timeout: 20000 })
    await expect(edit.locator('.anticon-edit')).toBeVisible()
    const draft = page.getByRole('textbox', { name: quote ? '报价名称' : '模板名称' })
    const filtered = page.waitForResponse(
      (res) => res.url().endsWith('/search') && res.request().postDataJSON()?.bjName === '筛选草稿'
    )
    await draft.fill('筛选草稿')
    await filtered
    const initial = reads.length
    const back = page.getByRole('button', { name: '返回列表' })
    await page.locator('[data-action="create"]').click()
    const create = sheetEditor(page, '新增' + title)
    await expect(create).toBeVisible()
    if (page.viewportSize().width >= 768) {
      await expect(create).toHaveCSS('width', '520px')
      await expect(edit).toBeVisible()
    } else await expect(edit).toBeHidden()
    await create.getByRole('button', { name: /取\s*消/ }).click()
    await expect(create).toBeHidden()
    await expect(draft).toHaveValue('筛选草稿')
    await edit.click()
    const add = page.getByRole('button', { name: '新增报价明细' })
    await expect(add).toBeEnabled()
    const loaded = reads.length
    await add.click()
    await page
      .getByRole('dialog', { name: '选择收支项目' })
      .getByRole('button', { name: /取\s*消/ })
      .click()
    await expect(add).toBeEnabled()
    const last = page.getByRole('button', { name: inline ? '编辑备注' : '编辑明细' }).last()
    await expect(page.getByRole('list', { name: '报价明细' })).toBeVisible()
    if (inline) await page.getByRole('button', { name: '表格编辑' }).click()
    await last.scrollIntoViewIfNeeded()
    const scroll = () =>
      inline
        ? page
            .getByRole('region', { name: '编辑' + title })
            .locator('.ant-table-wrapper')
            .evaluate((el) => el.parentElement.scrollTop)
        : page.getByRole('list', { name: '报价明细' }).evaluate((el) => el.scrollTop)
    const top = await scroll()
    expect(top).toBeGreaterThan(0)
    await expect(back).toBeInViewport()
    await expect(add).toBeInViewport()
    expect(
      await page.locator('main').evaluate((el) => el.scrollHeight - el.clientHeight)
    ).toBeLessThanOrEqual(1)
    await last.click()
    const editor = sheetEditor(page, inline ? '编辑备注' : '编辑报价明细')
    await expect(editor).toBeVisible()
    if (page.viewportSize().width >= 768) expect(await scroll()).toBe(top)
    await editor.getByRole('button', { name: /取\s*消/ }).click()
    await expect(editor).toBeHidden()
    await expect.poll(scroll).toBe(top)
    await back.click()
    await expect(draft).toHaveValue('筛选草稿')
    await expect(edit).toBeVisible()
    expect(reads.filter((p) => p.endsWith('/search'))).toHaveLength(initial)
    expect(reads).toHaveLength(loaded)
  })
  test(title + '新增主表联动业务子类', async ({ page }) => {
    const writes = []
    const lists = {
      'serv1-kind': [
        { id: 1, displayName: '海运', names: { zh: '海运' }, code: 'HY' },
        { id: 2, displayName: '陆运', names: { zh: '陆运' }, code: 'LY' }
      ],
      'serv2-type': [
        { id: 11, servKindId: 1, displayName: '集装箱', names: { zh: '集装箱' }, isActived: true },
        { id: 12, servKindId: 2, displayName: '整车', names: { zh: '整车' }, isActived: true }
      ],
      'serv3-name': [
        {
          id: 21,
          displayName: '清派',
          servKindId: 1,
          isActived: true,
          isSale: !purchase,
          isBuy: purchase
        },
        {
          id: 22,
          displayName: '快运',
          servKindId: 2,
          isActived: true,
          isSale: !purchase,
          isBuy: purchase
        }
      ],
      'bj-tpl-info': [{ id: 3, bjName: '海运模板', servKindId: 1, servTypeId: 11, servNameId: 21 }],
      [purchase ? 'supplier' : 'customer']: [
        { id: 2, [purchase ? 'displayName' : 'nameCn']: '测试公司', code: 'TEST' }
      ]
    }
    await page.route('**/{bzss,base}/api/**', (route) => {
      const path = new URL(route.request().url()).pathname
      if (path.includes('/auth/')) return route.fallback()
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (path.endsWith('/' + infoPath) && route.request().method() === 'POST') {
        writes.push(route.request().postDataJSON())
        return ok(7)
      }
      if (path.endsWith('/' + infoPath + '/7')) return ok({ ...writes[0], id: 7 })
      const items = lists[path.split('/').at(-1)] ?? []
      return ok({ items, total: items.length })
    })
    await page.goto('/' + routePath + '/new')
    const form = sheetEditor(page, '新增' + title)
    async function choose(label, text) {
      await form.getByRole('combobox', { name: label }).click()
      await page
        .locator('.ant-select-dropdown:visible .ant-select-item-option-content')
        .filter({ hasText: text })
        .click()
    }
    if (quote) {
      await choose(purchase ? '供应商' : '客户', '测试公司')
      await choose('报价模板', '海运模板')
    } else {
      await form.getByLabel('模板单号').fill('T7')
      await form.getByLabel('模板名称').fill('模板测试')
      await choose('业务类型', '海运')
      await choose('业务子类', '集装箱')
      await choose('产品服务', '清派')
    }
    await expect(form.getByTitle('集装箱')).toBeVisible()
    if (!quote) {
      await choose('业务类型', '陆运')
      await expect(form.getByTitle('集装箱')).toHaveCount(0)
      await choose('业务子类', '整车')
      await expect(form.getByTitle('清派')).toHaveCount(0)
      await choose('产品服务', '快运')
    }
    await form.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(page).toHaveURL('/' + routePath + '/7')
    expect(writes).toMatchObject([
      { servKindId: quote ? 1 : 2, servTypeId: quote ? 11 : 12, servNameId: quote ? 21 : 22 }
    ])
  })
  test(title + '编辑报价信息取消、刷新和保存', async ({ page }) => {
    const path = '/' + routePath + '/7'
    const record = {
      id: 7,
      bjCode: 'T7',
      bjName: title,
      servKindId: 1,
      servTypeId: 11,
      isActived: true,
      [purchase ? 'supplierId' : 'customerId']: 2,
      [purchase ? 'cgBjTplId' : 'xsBjTplId']: 3,
      currency: 'CNY',
      settType: 'Ticket',
      statusi: 1,
      statuss: '草稿',
      quoDate: '2026-12-01',
      begDate: '2026-12-01',
      endDate: '2026-12-31'
    }
    const writes = []
    const reads = []
    await page.route('**/{bzss,base}/api/**', (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/auth/')) return route.fallback()
      if (
        route.request().method() === 'GET' &&
        (url.pathname.endsWith('/' + infoPath + '/7') || url.pathname.endsWith('/' + itemPath))
      )
        reads.push(url.pathname)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (url.pathname.endsWith('/' + infoPath + '/7')) {
        if (route.request().method() === 'PUT') {
          const body = route.request().postDataJSON()
          writes.push(body)
          Object.assign(record, body, { servTypeId: body.servTypeId ?? 0 })
        }
        return ok(record)
      }
      if (url.pathname.endsWith('/serv3-name'))
        return ok({
          items: [
            {
              id: 21,
              displayName: '清派',
              servKindId: 1,
              isActived: true,
              isSale: !purchase,
              isBuy: purchase
            }
          ],
          total: 1
        })
      if (url.pathname.endsWith('/serv2-type'))
        return ok({
          items: [
            {
              id: 11,
              displayName: '集装箱',
              names: { zh: '集装箱' },
              servKindId: 1,
              isActived: true
            },
            {
              id: 12,
              displayName: '散装船',
              names: { zh: '散装船' },
              servKindId: 1,
              isActived: true
            },
            { id: 13, displayName: '整车', names: { zh: '整车' }, servKindId: 2, isActived: true },
            { id: 14, displayName: '停用', names: { zh: '停用' }, servKindId: 1, isActived: false }
          ],
          total: 4
        })
      return ok({ items: [], total: 0 })
    })
    await page.goto(path)
    const edit = page.getByRole('button', { name: '编辑报价信息' })
    await expect(edit).toBeEnabled()
    await expect(edit).toBeInViewport({ ratio: 1 })
    expect(await edit.evaluate((button) => button.scrollWidth <= button.clientWidth)).toBe(true)
    const initialReads = reads.length
    expect(initialReads).toBeGreaterThanOrEqual(2)
    await edit.click()
    await expect(page).toHaveURL(path + '/edit')
    const desktop = page.viewportSize().width >= 768
    if (desktop) {
      await expect(sheetEditor(page, '编辑' + title)).toHaveCSS('width', '520px')
      await expect(page.getByRole('button', { name: '新增报价明细' })).toBeVisible()
    } else await expect(page.getByRole('dialog')).toHaveCount(0)
    const name = page.getByLabel(quote ? '报价名称' : '模板名称')
    await name.fill('直接返回')
    if (desktop) await page.locator('.ant-drawer-close').click()
    else await page.getByRole('button', { name: /^返\s*回$/ }).click()
    await expect(page).toHaveURL(path)
    await expect(edit).toBeEnabled()
    await edit.click()
    await expect(name).toHaveValue(title)
    await name.fill('未保存')
    await page.getByRole('button', { name: /取\s*消/ }).click()
    await expect(page).toHaveURL(path)
    await edit.click()
    await expect(name).toHaveValue(title)
    expect(writes).toHaveLength(0)
    expect(reads).toHaveLength(initialReads)
    await page.reload()
    await expect(name).toHaveValue(title)
    const afterReload = reads.length
    const save = page.getByRole('button', { name: /^保\s*存$/ })
    await expect(save).toBeInViewport()
    expect(
      await page.locator('main').evaluate((el) => el.scrollWidth - el.clientWidth)
    ).toBeLessThanOrEqual(1)
    const sheet = sheetEditor(page, '编辑' + title)
    await expect(sheet.getByText('集装箱', { exact: true })).toBeVisible()
    await sheet.getByRole('combobox', { name: '业务子类' }).click()
    const options = page.locator('.ant-select-dropdown:visible .ant-select-item-option-content')
    await expect(options).toHaveText(['集装箱', '散装船'])
    await options.filter({ hasText: '散装船' }).click()
    await sheet.getByRole('combobox', { name: '产品服务' }).click()
    await options.filter({ hasText: '清派' }).click()
    await name.fill('已修改')
    await save.click()
    await expect(page).toHaveURL(path)
    await expect(page.getByRole('heading', { name: '已修改' })).toBeVisible()
    expect(writes).toMatchObject([
      { bjName: '已修改', bjCode: 'T7', servKindId: 1, servTypeId: 12, servNameId: 21 }
    ])
    await edit.click()
    await expect(name).toHaveValue('已修改')
    expect(reads).toHaveLength(afterReload)
    const subtype = sheet.locator('.ant-form-item').filter({ hasText: '业务子类' })
    await subtype.hover()
    await subtype.locator('.ant-select-clear').click()
    await save.click()
    await expect(page).toHaveURL(path)
    expect(writes[1].servTypeId ?? 0).toBe(0)
    await edit.click()
    await expect(sheet.getByText('请选择业务子类（可选）')).toBeVisible()
  })
  test(title + '产品服务仅在主表，明细按产品选择费用', async ({ page }) => {
    let itemReads = 0
    const writes = []
    const kind = { servKindId: 1, isActived: true }
    const baseFee = {
      id: 71,
      sortIndex: 99,
      servKindId: 1,
      isCommon: true,
      servTypeIds: [],
      servItemId: 51,
      servItemDisplayName: '清关',
      feeItemIsActived: true,
      isBuy: purchase,
      isSale: !purchase,
      feeUnitDisplayName: '票',
      feeItemId: 31,
      feeItemDisplayName: '报关费'
    }
    const lists = {
      'fee-item-x-view': [
        baseFee,
        {
          ...baseFee,
          id: 73,
          sortIndex: 0,
          isCommon: false,
          servTypeIds: [11, 13],
          servItemId: 52,
          servItemDisplayName: '派送'
        },
        {
          ...baseFee,
          isCommon: false,
          servTypeIds: [11, 13],
          servItemId: 52,
          servItemDisplayName: '派送',
          id: 72,
          sortIndex: 8,
          feeItemId: 32,
          feeItemDisplayName: '运输费',
          feeUnitDisplayName: '车'
        },
        {
          ...baseFee,
          isCommon: false,
          servTypeIds: [12],
          feeItemId: 33,
          feeItemDisplayName: '其他子类'
        },
        { ...baseFee, servKindId: 2, feeItemId: 34, feeItemDisplayName: '其他类别' },
        {
          ...baseFee,
          isBuy: !purchase,
          isSale: purchase,
          feeItemId: 35,
          feeItemDisplayName: '方向错误'
        },
        { ...baseFee, feeItemIsActived: false, feeItemId: 36, feeItemDisplayName: '停用费用' }
      ],
      'serv1-kind': [{ id: 1, displayName: '海运', names: { zh: '海运' } }],
      'serv2-type': [
        { ...kind, id: 11, displayName: '集装箱', names: { zh: '集装箱' } },
        { ...kind, id: 12, displayName: '散装船', names: { zh: '散装船' } },
        { ...kind, id: 13, displayName: '整车', names: { zh: '整车' }, servKindId: 2 }
      ],
      'serv3-name': [
        {
          ...kind,
          id: 24,
          displayName: '已停用',
          names: { zh: '已停用' },
          isActived: false,
          isBuy: true,
          isSale: true
        },
        {
          ...kind,
          id: 21,
          displayName: '清派',
          names: { zh: '清派' },
          isSale: !purchase,
          isBuy: purchase
        },
        {
          ...kind,
          id: 22,
          displayName: '其他方向专用',
          names: { zh: '其他方向专用' },
          isSale: purchase,
          isBuy: !purchase
        },
        {
          ...kind,
          id: 23,
          displayName: '陆运产品',
          names: { zh: '陆运产品' },
          isSale: !purchase,
          isBuy: purchase,
          servKindId: 2
        }
      ],
      'fee-item': [
        { id: 32, displayName: '运输费', names: { zh: '运输费' } },
        { id: 31, displayName: '报关费', names: { zh: '报关费', en: 'Customs fee' } }
      ],
      [itemPath]: [],
      'bj-tpl-info': [{ ...kind, id: 3, bjName: '海运模板' }]
    }
    await page.route('**/bzss/api/**', (route) => {
      const url = new URL(route.request().url())
      if (url.pathname.includes('/bj-')) {
        expect(url.pathname).toContain(purchase ? '/finscg/' : '/finsxs/')
        if (url.pathname.endsWith('/' + itemPath) && route.request().method() === 'GET') {
          itemReads++
          expect(url.searchParams.get(parentKey)).toBe('7')
        }
      }
      const path = url.pathname.split('/').at(-1)
      const ok = (data) => route.fulfill({ json: { code: 0, data } })
      if (url.pathname.endsWith('/' + infoPath + '/7'))
        return ok({
          ...kind,
          id: 7,
          servTypeId: 11,
          servNameId: 21,
          bjCode: 'T7',
          bjName: title,
          ...(quote
            ? { [purchase ? 'cgBjTplId' : 'xsBjTplId']: 3, statusi: 1, statuss: '草稿' }
            : {})
        })
      if (url.pathname.endsWith('/' + itemPath + '/route-options'))
        return ok([{ route: { id: 81, displayName: '测试路线' }, stations: [] }])
      if (path === 'fee-item-x-view') {
        expect(url.searchParams.get('servKindId')).toBe('1')
        expect(url.searchParams.get('servTypeId')).toBe('11')
        expect(url.searchParams.get('servNameId')).toBe('21')
        expect(url.searchParams.get('quoteSide')).toBe(purchase ? 'buy' : 'sale')
      }
      if (route.request().method() !== 'GET') {
        const body = route.request().postDataJSON()
        writes.push({ method: route.request().method(), body })
        if (route.request().method() === 'POST') {
          expect(url.pathname.endsWith('/' + itemPath + '/batch')).toBe(true)
          lists[itemPath] = body.map((row, i) => ({ ...row, id: 42 + i }))
          return ok(lists[itemPath])
        }
        expect(url.pathname.endsWith('/' + itemPath + '/42')).toBe(true)
        lists[itemPath][0] = { ...body, id: 42 }
        return ok(42)
      }
      const items = lists[path] ?? []
      return ok({ items, total: items.length })
    })
    await page.route('**/base/api/basc/currency**', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            items: [
              { code: 'CNY', displayName: '人民币' },
              { code: 'SAR', displayName: '沙特里亚尔' }
            ],
            total: 2
          }
        }
      })
    )
    await page.route('**/base/api/basc/option/**', (r) =>
      r.fulfill({ json: { code: 0, data: pricingOptions(new URL(r.request().url()).pathname) } })
    )
    await page.goto('/' + routePath + '/7')
    const add = page.getByRole('button', { name: '新增报价明细' })
    await add.click()
    const picker = page.getByRole('dialog', { name: '选择收支项目' })
    const confirmFees = picker.getByRole('button', { name: /^确\s*认$/ })
    await expect(picker.locator('.ant-drawer-footer')).toBeInViewport()
    await expect(confirmFees).toBeDisabled()
    await expect(picker.getByRole('checkbox')).toHaveCount(3)
    const choices = picker.getByRole('group', { name: '可选收支项目' })
    const customs = choices.locator('label').filter({ hasText: '报关费' })
    await expect(customs).toContainText('基础服务：清关、派送')
    const [first, second] = await choices
      .locator('label')
      .evaluateAll((labels) => labels.map((label) => label.getBoundingClientRect().toJSON()))
    expect(second.top).toBeCloseTo(first.bottom)
    expect(first.height).toBeGreaterThanOrEqual(44)
    const tabs = picker.getByRole('tab')
    await expect(tabs).toHaveText(['全部', '清关', '派送'])
    await expect(tabs.first()).toHaveAttribute('aria-selected', 'true')
    await tabs.nth(1).click()
    await expect(customs).toContainText('通用 · 基础服务：清关')
    await expect(customs).not.toContainText('派送')
    await expect(picker.getByText('运输费', { exact: true })).toHaveCount(0)
    await picker.getByText('报关费', { exact: true }).click()
    await tabs.nth(2).click()
    await expect(customs).toContainText('当前子类 · 基础服务：派送')
    await expect(picker.getByRole('checkbox', { name: /报关费/ })).toBeChecked()
    await picker.getByLabel('筛选收支项目').fill('运输')
    await picker.getByText('全选当前结果').click()
    await expect(picker.getByText('已选 2 项')).toBeVisible()
    await expect(picker.getByLabel('产品服务')).toHaveCount(0)
    const beforeAdd = itemReads
    await confirmFees.click()
    await expect(picker).toBeHidden()
    await expect(page.getByText('报关费', { exact: true })).toBeVisible()
    await expect(
      page.getByRole('list', { name: '报价明细' }).getByRole('listitem').first()
    ).toContainText('报关费')
    expect(itemReads).toBe(beforeAdd)
    await expect(page.getByText('集装箱', { exact: true })).toBeVisible()
    await page
      .getByRole('listitem')
      .filter({ hasText: '报关费' })
      .getByRole('button', { name: '编辑明细' })
      .click()
    const dialog = sheetEditor(page, '编辑报价明细')
    await expect(dialog).toBeVisible()
    await page.reload()
    await expect(dialog.getByLabel('单位')).toHaveValue('票', { timeout: 15000 })
    await expect(dialog.getByLabel('产品服务')).toHaveCount(0)
    await expect(dialog.getByLabel('业务子类')).toHaveCount(0)
    const beforeEdit = itemReads
    await expect(dialog.getByLabel('单位')).toBeDisabled()
    await expect(dialog.getByLabel('收支项目')).toBeDisabled()
    await expect(dialog.getByLabel('收支项目')).toHaveValue('报关费')
    await dialog.getByLabel('备注').fill('按票计费')
    await dialog.getByLabel('币种', { exact: true }).fill(' cny ')
    await dialog.getByLabel('保存后继续新增').check()
    await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
    await expect(picker.getByText('已选 0 项')).toBeVisible()
    await picker.getByRole('button', { name: /取\s*消/ }).click()
    await expect(page.getByText(/CNY .*票/)).toBeVisible()
    expect(itemReads).toBe(beforeEdit)
    for (const line of writes.flatMap((w) => w.body)) {
      expect(line).toMatchObject({ recMethod: 2, priceMode: 2, tiers: [] })
      expect(line).not.toHaveProperty('isPayOn')
      expect(line).not.toHaveProperty('servNameId')
      expect(line).not.toHaveProperty('servTypeId')
    }
    expect(writes).toMatchObject([
      {
        method: 'POST',
        body: [
          { [parentKey]: 7, unit: '票', feeItemId: 31, price: 0 },
          { [parentKey]: 7, unit: '车', feeItemId: 32, price: 0 }
        ]
      },
      { method: 'PUT', body: { [parentKey]: 7, unit: '票', feeItemId: 31 } }
    ])
    if (page.viewportSize().width >= 768) {
      await page.getByRole('button', { name: '表格编辑' }).click()
      await expect(page.locator('tr[data-row-key]').first()).toContainText('报关费')
      await expect(page.getByRole('columnheader', { name: '备注', exact: true })).toHaveCount(0)
      for (const name of ['收费方式', '计价方式'])
        await expect(page.getByRole('columnheader', { name, exact: true })).toBeVisible()
      for (const name of ['单价', '含税', 'VAT', '操作']) {
        await expect(page.getByRole('columnheader', { name, exact: true })).toHaveCSS(
          'text-align',
          'center'
        )
      }
      const row = page.getByRole('row').filter({ hasText: '报关费' })
      await expect(row.getByRole('button', { name: /编辑收支项目|编辑单位/ })).toHaveCount(0)
      const priceCell = row
        .getByRole('cell')
        .filter({ has: page.getByRole('button', { name: '编辑单价' }) })
      await expect(priceCell.getByRole('button', { name: '编辑币种' })).toBeVisible()
      await expect(row.getByText('%', { exact: true })).toBeVisible()
      const actionHeader = page.getByRole('columnheader', { name: '操作', exact: true })
      const actionCell = row.getByRole('cell').last()
      const originalSize = page.viewportSize()
      for (const width of [2240, 1091, 980]) {
        await page.setViewportSize({ ...originalSize, width })
        await expect
          .poll(async () => {
            const price = await priceCell.getByRole('button', { name: '编辑单价' }).boundingBox()
            const currency = await priceCell.getByRole('button', { name: '编辑币种' }).boundingBox()
            return (
              price.width >= 90 && currency.width >= 80 && currency.x - price.x - price.width >= 7
            )
          })
          .toBe(true)
        for (const cell of [actionHeader, actionCell]) {
          await expect
            .poll(async () => Math.round((await cell.boundingBox())?.width ?? 0))
            .toBe(110)
        }
      }
      await page.setViewportSize(originalSize)
      const priceButton = row.getByRole('button', { name: '编辑单价' })
      await expect(priceButton).toHaveCSS('text-align', 'right')
      await priceButton.click()
      await expect(row.getByRole('textbox', { name: '单价' })).toHaveCSS('text-align', 'right')
      await row.getByRole('textbox', { name: '单价' }).fill('58.25')
      await row.getByRole('textbox', { name: '单价' }).press('Enter')
      await expect.poll(() => writes.length).toBe(3)
      expect(writes[2].body.currency).toBe('CNY')
      const currency = row.getByRole('combobox', { name: '币种' })
      await row.getByRole('textbox', { name: '币种' }).click()
      const arrow = row.getByRole('button', { name: '展开币种列表' })
      await expect(currency).toBeFocused()
      await expect(currency).toHaveAttribute('aria-expanded', 'false')
      expect(
        await currency.evaluate((el) => el.value.slice(el.selectionStart, el.selectionEnd))
      ).toBe('CNY')
      await currency.fill('BAD')
      await currency.press('Enter')
      await expect(row.getByRole('alert')).toContainText('币种编码无效')
      expect(writes).toHaveLength(3)
      await currency.fill(' sar ')
      await currency.press('Enter')
      await expect.poll(() => writes.length).toBe(4)
      expect(writes[3].body.currency).toBe('SAR')
      await currency.fill('CN')
      await expect(currency).toHaveAttribute('aria-expanded', 'false')
      await arrow.click()
      await page.locator('.ant-select-dropdown:visible').getByText('CNY - 人民币').click()
      await expect.poll(() => writes.length).toBe(5)
      expect(writes[4].body.currency).toBe('CNY')
      await currency.press('Escape')
      await arrow.click()
      await expect(currency).toHaveAttribute('aria-expanded', 'true')
      await currency.press('Escape')
      await expect(row.getByRole('button', { name: '编辑币种' })).toHaveText('CNY')
      await page.getByRole('button', { name: '卡片视图' }).click()
      await expect(page.getByRole('listitem').filter({ hasText: '报关费' })).toContainText('58.25')
      expect(writes).toHaveLength(5)
      expect(writes[2]).toMatchObject({
        method: 'PUT',
        body: { [parentKey]: 7, feeItemId: 31, unit: '票', price: 58.25, remark: '按票计费' }
      })
    }
    const line = page.getByRole('listitem').filter({ hasText: '报关费' })
    await line.getByRole('button', { name: '编辑明细' }).click()
    const choose = async (label, value) => {
      await dialog.getByRole('combobox', { name: label }).click()
      await page.locator('.ant-select-dropdown:visible').getByText(value, { exact: true }).click()
    }
    await choose('计价方式', '阶梯价')
    const addTier = dialog.getByRole('button', { name: '添加阶梯' })
    await addTier.click()
    await dialog.getByLabel('数量至').first().fill('5')
    await dialog.getByLabel('单价').first().fill('11.125')
    await addTier.click()
    await expect(dialog.getByLabel('数量从').last()).toHaveValue('6')
    await dialog.getByLabel('数量至').last().fill('10')
    await dialog.getByLabel('单价').last().fill('8')
    const saveTier = dialog.getByRole('button', { name: /^保\s*存$/ })
    await dialog.getByLabel('数量从').last().fill('7')
    await saveTier.click()
    await expect(dialog.getByText('请填写连续且不重叠的数量区间')).toBeVisible()
    await dialog.getByLabel('数量从').last().fill('6')
    await saveTier.click()
    await expect(dialog).toBeHidden()
    expect(writes.at(-1).body).toMatchObject({
      priceMode: 3,
      recMethod: 2,
      price: 0,
      tiers: [
        { begQty: 1, endQty: 5, price: 11.125 },
        { begQty: 6, endQty: 10, price: 8 }
      ]
    })
    await line.getByRole('button', { name: '编辑明细' }).click()
    await choose('计价方式', '路线价')
    await dialog.getByRole('button', { name: '添加路线价' }).click()
    await choose('派送路线', '测试路线')
    await dialog.getByLabel('单价').fill('42.125')
    await saveTier.click()
    await expect(dialog).toBeHidden()
    expect(writes.at(-1).body).toMatchObject({
      [parentKey]: 7,
      priceMode: 4,
      recMethod: 2,
      price: 0,
      tiers: [],
      routes: [{ dlvRouteId: 81, cityStationId: 0, price: 42.125 }]
    })
    await line.getByRole('button', { name: '编辑明细' }).click()
    await choose('收费方式', '实报')
    await saveTier.click()
    await expect(dialog).toBeHidden()
    expect(writes.at(-1).body).toMatchObject({
      priceMode: 1,
      recMethod: 1,
      price: 0,
      tiers: [],
      routes: []
    })
    await add.click()
    await picker.getByText('全选当前结果').click()
    await expect(picker.getByText('已选 2 项')).toBeVisible()
    await picker.getByRole('button', { name: /清\s*空/ }).click()
    await expect(picker.getByText('已选 0 项')).toBeVisible()
  })
}

test('服务新增和编辑适配抽屉和手机页面，支持返回、刷新和保存', async ({ page }) => {
  await mockUnitLanguages(page)
  const desktop = page.viewportSize().width >= 768
  const writes = []
  let listReads = 0
  await page.route('**/bzss/api/base/serv**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      writes.push([req.method(), req.postDataJSON()])
      return route.fulfill({ json: { code: 0, data: 10 } })
    }
    if (req.url().includes('serv3-name?')) listReads++
    const kind = req.url().includes('serv1-kind')
    const items = [
      {
        id: kind ? 1 : 9,
        servKindId: 1,
        code: kind ? 'HY' : 'CD',
        displayName: kind ? '海运' : '清派',
        names: { zh: kind ? '海运' : '清派', en: kind ? 'Sea' : 'Delivery' },
        sortIndex: 1,
        isActived: true
      }
    ]
    return route.fulfill({ json: { code: 0, data: { items, total: 1 } } })
  })
  await page.goto('/base/services')
  const button = (name) => page.getByRole('button', { name })
  const heading = (name) => page.getByRole('heading', { name })
  const save = button(/^保\s*存$/)
  await button('新增产品服务').click()
  await expect(heading('新增产品服务')).toBeVisible()
  const editor = sheetEditor(page, '新增产品服务')
  await expect(editor).toBeVisible()
  if (desktop) {
    await expect(editor).toHaveCSS('width', '520px')
    await expect(page.locator(listRow(page))).toBeVisible()
    await page.mouse.click(100, 180)
    await expect(editor).toBeVisible()
  } else {
    await expect(page.getByRole('dialog')).toHaveCount(0)
    await expect(page.getByRole('article')).toHaveCount(0)
  }
  await expect(save).toBeInViewport({ ratio: 1 })
  await save.click()
  await expect(page.getByText('请填写编码')).toBeVisible()
  const readsBeforeCreate = listReads
  await page.getByPlaceholder('请输入编码').fill('EXP')
  await page.locator('input[lang=zh]').fill('快运')
  await page.locator('input[lang=en]').fill('Express')
  await page.locator('input[lang=ar]').fill('سريع')
  await save.click()
  await expect(button('编辑产品服务 快运')).toBeVisible()
  expect(listReads).toBe(readsBeforeCreate)
  await button('编辑产品服务 清派').click()
  await page.reload()
  await expect(sheetEditor(page, '编辑产品服务').getByPlaceholder('请输入编码')).toHaveValue('CD')
  const readsBeforeSave = listReads
  await page.locator('input[lang=zh]').fill('清关派送')
  await sheetEditor(page, '编辑产品服务').getByLabel('保存后继续新增').check()
  await save.click()
  await expect(editor.getByPlaceholder('请输入编码')).toHaveValue('')
  await expect(editor.getByLabel('保存后继续新增')).toBeChecked()
  await editor.getByRole('button', { name: /取\s*消/ }).click()
  await expect(heading('编辑产品服务')).toBeHidden()
  await expect(button('新增产品服务')).toBeVisible()
  await expect(button('编辑产品服务 清关派送')).toBeVisible()
  expect(listReads).toBe(readsBeforeSave)
  expect(writes).toEqual([
    [
      'POST',
      expect.objectContaining({
        servKindId: 1,
        code: 'EXP',
        names: expect.objectContaining({ zh: '快运', ar: 'سريع' })
      })
    ],
    ['PUT', expect.objectContaining({ names: expect.objectContaining({ zh: '清关派送' }) })]
  ])
  for (const title of ['基础服务', '业务子类']) {
    await page.getByText(title, { exact: true }).filter({ visible: true }).click()
    await button('编辑' + title + ' 清派').click()
    await expect(heading('编辑' + title)).toBeVisible()
    await page.goBack()
    await button('新增' + title).click()
    await expect(heading('新增' + title)).toBeVisible()
    await button(/^取\s*消$/).click()
  }
  await button('管理业务类型').click()
  await button('编辑业务类型 海运').click()
  await expect(heading('编辑业务类型')).toBeVisible()
  if (desktop) await page.locator('.ant-drawer-close').click()
  else await button(/^返\s*回$/).click()
  await button('新增业务类型').click()
  await expect(sheetEditor(page, '新增业务类型')).toBeVisible()
})

test('筛选后保存产品服务保留列表位置，后台同步时不遮挡列表', async ({ page }) => {
  await mockUnitLanguages(page)
  const rows = Array.from({ length: 18 }, (_, index) => ({
    id: index + 1,
    servKindId: 1,
    code: 'P' + index,
    displayName: '产品' + index,
    names: { zh: '产品' + index, en: 'Product' + index },
    sortIndex: index
  }))
  const sync = Promise.withResolvers()
  let saved = false
  await page.route('**/bzss/api/base/serv**', async (route) => {
    const request = route.request()
    if (request.method() === 'POST') return route.fulfill({ json: { code: 0, data: 23 } })
    if (request.method() === 'PUT') {
      Object.assign(rows[14], request.postDataJSON(), {
        displayName: request.postDataJSON().names.zh
      })
      saved = true
      return route.fulfill({ json: { code: 0 } })
    }
    const kind = request.url().includes('serv1-kind')
    if (!kind && saved) await sync.promise
    const items = kind
      ? [{ id: 1, displayName: '海运', names: { zh: '海运', en: 'Sea' }, code: 'HY' }]
      : rows
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/services')
  const search = page.getByLabel('产品服务关键字')
  await search.fill('产品')
  await search.press('Enter')
  const edit = page.getByRole('button', { name: '编辑产品服务 产品14' })
  await edit.scrollIntoViewIfNeeded()
  await edit.click()
  await page.locator('input[lang=zh]').fill('产品修改后')
  const refresh = page.waitForRequest(
    (r) => r.method() === 'GET' && r.url().includes('serv3-name?') && saved
  )
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  const request = await refresh
  const updated = page.getByRole('button', { name: '编辑产品服务 产品修改后' })
  try {
    await expect(search).toHaveValue('产品')
    await expect(page.getByText('正在加载')).toBeHidden()
    await expect(updated).toBeInViewport()
  } finally {
    sync.resolve()
  }
  await request.response()
  await expect(updated).toBeInViewport()
  await page.getByRole('button', { name: '新增产品服务' }).click()
  await page.getByPlaceholder('请输入编码').fill('NEW')
  await page.locator('input[lang=zh]').fill('快运')
  await page.locator('input[lang=en]').fill('Express')
  const afterAdd = page.waitForResponse((r) => r.url().includes('serv3-name?'))
  await page.getByRole('button', { name: /^保\s*存$/ }).click()
  expect(new URL((await afterAdd).url()).searchParams.get('keyword')).toBe('产品')
  await expect(search).toHaveValue('产品')
  await expect(updated).toBeInViewport()
  await expect(page.getByRole('button', { name: '编辑产品服务 快运' })).toHaveCount(0)
})

test('业务类型新增和编辑只更新本地列表', async ({ page }) => {
  await mockUnitLanguages(page)
  let reads = 0
  await page.route('**/bzss/api/base/serv**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') return route.fulfill({ json: { code: 0, data: 2 } })
    reads++
    const items = req.url().includes('serv1-kind')
      ? [{ id: 1, code: 'HY', displayName: '海运', names: { zh: '海运', en: 'Sea' }, sortIndex: 1 }]
      : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/services')
  const button = (name) => page.getByRole('button', { name })
  await expect(button('新增产品服务')).toBeEnabled()
  await button('管理业务类型').click()
  const before = reads
  await button('新增业务类型').click()
  await page.getByPlaceholder('请输入编码').fill('KY')
  await page.locator('input[lang=en]').fill('Air')
  await page.locator('input[lang=zh]').fill('空运')
  await button(/^保\s*存$/).click()
  await button('编辑业务类型 空运').click()
  await page.locator('input[lang=zh]').fill('航空')
  await button(/^保\s*存$/).click()
  await expect(button('编辑业务类型 航空')).toBeVisible()
  expect(reads).toBe(before)
})

for (const [path, title] of [
  ['base/serv4-item-attn', '附件'],
  ['base/serv4-item-cost', '费用'],
  ['finis/fee-item', '收支项目']
]) {
  test(title + '新增及编辑保留列表且不重复查询', async ({ page }) => {
    if (title === '收支项目') await mockUnitLanguages(page)
    if (title === '费用') await mockPayTypes(page)
    const reads = []
    let created = []
    const batches = []
    await page.route('**/bzss/api/**', (route) => {
      const req = route.request()
      const key = new URL(req.url()).pathname.split('/').at(-1)
      if (title === '附件' && ['POST', 'PUT'].includes(req.method())) {
        const body = req.postDataJSON()
        expect(body).toMatchObject({ servKindId: 1, servItemId: 2, servStatusId: null })
        expect(body).toMatchObject({ servTypeId: 0, servAttnId: 7 })
        expect(body).not.toHaveProperty('attnType')
        expect(body).not.toHaveProperty('names')
        expect(body).not.toHaveProperty('fileName')
        expect(body).not.toHaveProperty('attnName')
        expect(body).not.toHaveProperty('fileType')
        expect(body.isNeedful).toBe(req.method() === 'PUT')
        expect(body).not.toHaveProperty('dirtType')
      }
      if (key === 'batch') {
        const body = req.postDataJSON()
        batches.push(body)
        created = body.feeItemIds.map((feeItemId, i) => ({
          id: 22 + i,
          feeItemId,
          servKindId: body.servKindId,
          servItemId: body.servItemId,
          feeItemDisplayName: feeItemId === 3 ? '清关费' : '报关费',
          payType: body.payType,
          sortIndex: 0,
          isRequired: false
        }))
        return route.fulfill({ json: { code: 0, data: [22, 23] } })
      }
      if (req.method() !== 'GET') return route.fulfill({ json: { code: 0, data: 22 } })
      const items =
        {
          'serv1-kind': [
            { id: 1, code: 'HY', displayName: '海运', names: { zh: '海运', en: 'Sea' } }
          ],
          'serv4-item': [
            { id: 2, servKindId: 1, displayName: '清关', names: { zh: '清关' }, code: 'CG' },
            ...(title === '费用'
              ? [{ id: 5, servKindId: 1, displayName: '派送', names: { zh: '派送' }, code: 'PS' }]
              : [])
          ],
          'fee-unit': [{ id: 9, names: { zh: '票', en: 'Shipment', ar: 'شحنة' }, isActived: true }],
          'serv5-attn': [
            {
              id: 7,
              servKindId: 0,
              attnType: 'Declaration',
              names: { zh: '报关资料' },
              fileType: 'File'
            }
          ],
          'serv4-item-cost-view': created,
          'serv4-item-cost': [{ feeItemId: 9 }],
          'fee-item-x-view':
            title === '费用'
              ? [
                  [31, 1, 2, 3, '清关费', true],
                  [41, 1, 2, 7, '', true],
                  [37, 1, 2, 10, '报关费', true],
                  [38, 1, 2, 9, '已添加', true],
                  [32, 1, 2, 3, '清关费', true],
                  [33, 1, 0, 4, '通用费', true],
                  [34, 1, 5, 6, '派送费', true],
                  [35, 2, 2, 7, '空运费', true],
                  [36, 1, 0, 8, '停用费', false]
                ].map(
                  ([
                    id,
                    servKindId,
                    servItemId,
                    feeItemId,
                    feeItemDisplayName,
                    feeItemIsActived
                  ]) => ({
                    id,
                    servKindId,
                    servItemId,
                    feeItemId,
                    feeItemDisplayName,
                    feeItemNames: { zh: feeItemDisplayName },
                    feeItemIsActived
                  })
                )
              : []
        }[key] ?? []
      reads.push(key)
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/' + path)
    const button = (name) => page.getByRole('button', { name, exact: true })
    const add = button(title === '收支项目' ? /^新\s*增$/ : '新增' + title)
    await expect(add).toBeEnabled({ timeout: 20000 })
    await add.click()
    const dialog = page.getByRole('dialog')
    const save = dialog.getByRole('button', { name: /^保\s*存$/ })
    if (title === '费用') {
      await expect(
        dialog.getByRole('group', { name: '可选收支项目' }).getByRole('checkbox')
      ).toHaveCount(2)
      await dialog.getByRole('checkbox', { name: /清关费/ }).check()
      await expect(dialog.getByRole('button', { name: /确\s*认/ })).toBeDisabled()
      await dialog.getByLabel('筛选收支项目').fill('报关')
      await dialog.getByLabel('全选当前结果').check()
      await expect(dialog.getByText('已选 2 项')).toBeVisible()
      await dialog.getByRole('combobox', { name: '缴费类型' }).click()
      await page.locator('.ant-select-item-option').filter({ hasText: '测试缴费' }).click()
    } else {
      if (title === '附件') {
        await expect(dialog.getByRole('button', { name: /更多设置/ })).toHaveCount(0)
        await expect(dialog.getByLabel('备注')).toBeVisible()
        await expect(dialog.getByLabel('附件类型')).toHaveCount(0)
        await expect(dialog.locator('#serv4-item-attns-edit-form')).toHaveCSS('display', 'flex')
        await expect(dialog.locator('#serv4-item-attns-edit-form')).toHaveCSS(
          'flex-direction',
          'column'
        )
        const needful = dialog.getByRole('switch', { name: '是否必须' })
        await expect(needful).toBeChecked()
        await needful.click()
        await dialog.getByRole('combobox', { name: '业务附件' }).click()
        const types = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
        await expect(types).toHaveText(['Declaration · 报关资料'])
        await types.first().click()
        await expect(dialog.getByLabel('收集/存入')).toHaveCount(0)
      } else {
        await dialog.getByLabel('费用单位').click()
        await page.locator('.ant-select-item-option').filter({ hasText: '票' }).click()
        await save.click()
        await expect(dialog.getByText('项目名称 · 中文 *')).toBeVisible()
        await dialog.locator('input[lang=zh]').fill('费用名称')
        await dialog.locator('input[lang=en]').fill('Fee')
        await dialog.locator('input[lang=fr]').fill('Frais')
        const arabic = dialog.locator('input[lang=ar]')
        await expect(arabic).toHaveAttribute('maxlength', '250')
        await arabic.fill('رسوم التخليص')
        await expect(dialog.getByLabel('保存后继续新增')).toBeChecked()
        await dialog.getByLabel('保存后继续新增').uncheck()
      }
    }
    const before = reads.length
    if (title === '费用') await dialog.getByRole('button', { name: /确\s*认/ }).click()
    else await save.click()
    await expect(dialog).toBeHidden()
    await page.getByRole('button', { name: /^编辑/ }).first().click()
    if (title === '费用') {
      expect(batches).toEqual([
        { servKindId: 1, servItemId: 2, feeItemIds: [3, 10], payType: 1, servStatusId: null }
      ])
      await expect(dialog.locator('.ant-select').nth(1)).toContainText('清关费')
      await expect(dialog.locator('.ant-select').nth(2)).toContainText('测试缴费')
      const service = dialog.locator('.ant-select').first()
      const fee = dialog.locator('.ant-select').nth(1)
      const dropdown = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
      await service.click()
      await dropdown.filter({ hasText: '派送' }).click()
      await expect(fee).not.toContainText('清关费')
      await fee.click()
      await expect(dropdown).toHaveText(['派送费'])
      await dropdown.first().click()
      await service.click()
      await dropdown.filter({ hasText: '清关' }).click()
      await fee.click()
      await dropdown.filter({ hasText: '清关费' }).click()
    }
    if (title === '收支项目') {
      const arabic = dialog.locator('input[lang=ar]')
      await expect(arabic).toHaveValue('رسوم التخليص')
      await expect(dialog.locator('input[lang=fr]')).toHaveValue('Frais')
      await expect(dialog.getByLabel('保存后继续新增')).not.toBeChecked()
      await dialog.getByLabel('排序').fill('7')
      await arabic.fill('رسوم النقل')
    }
    if (title === '附件') {
      await expect(dialog).toContainText('Declaration · 报关资料')
      await expect(dialog.getByRole('combobox', { name: '上传状态' })).toBeVisible()
      const needful = dialog.getByRole('switch', { name: '是否必须' })
      await expect(needful).not.toBeChecked()
      await needful.click()
    }
    if (title === '费用') {
      await expect(dialog.getByRole('button', { name: /更多设置/ })).toHaveCount(0)
      await expect(dialog.getByText('是否必缴')).toBeVisible()
      const fields = dialog.locator('.ant-form-item-row')
      await expect(fields).toHaveCount(7)
      expect(
        await fields.evaluateAll((rows) =>
          rows.every((row) => {
            const label = row.querySelector('.ant-form-item-label').getBoundingClientRect()
            const control = row.querySelector('.ant-form-item-control').getBoundingClientRect()
            return label.bottom <= control.top + 1
          })
        )
      ).toBe(true)
      await expect(dialog.locator('textarea')).toBeVisible()
    }
    if (title === '附件') {
      await expect(dialog.getByRole('button', { name: /更多设置/ })).toHaveCount(0)
      await expect(dialog.getByText('需要审核')).toBeVisible()
      await expect(dialog.getByText('提取内容')).toHaveCount(0)
    }
    await dialog.locator('textarea').fill('已修改备注')
    await save.click()
    await expect(dialog).toBeHidden()
    if (title === '收支项目') {
      const sortText = page.viewportSize().width >= 768 ? '7' : '排序 7'
      await expect(page.locator(listRow(page)).getByText(sortText, { exact: true })).toBeVisible()
    }
    if (title === '附件')
      await expect(page.locator(listRow(page)).getByText('报关资料')).toBeVisible()
    if (title === '收支项目') await expect(page.getByText('رسوم النقل')).toHaveCount(1)
    await expect(page.getByText('已修改备注')).toHaveCount(1)
    expect(reads).toHaveLength(before + (title === '费用' ? 1 : 0))
  })
}

test('通用列表新增修改不重复查询，筛选时静默核对当前页', async ({ page }) => {
  let reads = 0
  const delayed = Promise.withResolvers()
  await mockUnitLanguages(page)
  let row = { id: 1, code: 'AAA', names: { zh: '原币种' }, symbol: 'A' }
  await page.route('**/base/api/basc/currency**', async (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      row = { id: 2, ...req.postDataJSON() }
      return route.fulfill({ json: { code: 0, data: 2 } })
    }
    reads++
    if (row.names.zh === '筛选后修改') await delayed.promise
    return route.fulfill({ json: { code: 0, data: { items: [row], total: 1 } } })
  })
  await page.goto('/basc/currency')
  await expect(page.getByText('原币种')).toBeVisible()
  const initial = reads
  const dialog = page.getByRole('dialog')
  const save = () => dialog.getByRole('button', { name: /^保\s*存$/ }).click()
  await page.locator('[data-action="create"]').click()
  await dialog.getByLabel('代码').fill('BBB')
  await dialog.locator('input[lang=zh]').fill('新增币种')
  await dialog.getByLabel('符号').fill('B')
  await save()
  await expect(page.getByText('新增币种')).toBeVisible()
  const edit = () => page.getByRole('button', { name: '编辑' }).first().click()
  await edit()
  await dialog.locator('input[lang=zh]').fill('修改币种')
  await save()
  await expect(page.getByText('修改币种')).toBeVisible()
  expect(reads).toBe(initial)
  await page.getByLabel('关键字').fill('BBB')
  await page.locator('[data-action="query"]').click()
  await expect(page.getByText('原币种')).toHaveCount(0)
  await edit()
  await dialog.locator('input[lang=zh]').fill('筛选后修改')
  const synced = page.waitForRequest((r) => r.method() === 'GET' && r.url().includes('keyword=BBB'))
  await save()
  await synced
  try {
    await expect(page.getByText('修改币种', { exact: true })).toBeVisible()
    await expect(page.getByText('正在加载中')).toBeHidden()
  } finally {
    delayed.resolve()
  }
  await expect(page.getByText('筛选后修改')).toBeVisible()
  await expect(page.getByLabel('关键字')).toHaveValue('BBB')
})

test('基础资料响应式列表适配深色主题，支持抽屉新增和编辑', async ({ page }, testInfo) => {
  await page.emulateMedia({ colorScheme: 'dark' })
  await mockUnitLanguages(page)
  const records = {
    currency: { id: 1, names: { zh: '人民币', en: 'Chinese Yuan' }, code: 'CNY', symbol: '¥' },
    country: {
      id: 8,
      names: { zh: '中国', en: 'China', ar: 'الصين' },
      code2: 'CN',
      code3: 'CHN',
      sortIndex: 0
    },
    city: {
      id: 2,
      countryId: 8,
      names: { zh: '广州', en: 'Guangzhou' }
    },
    company: {
      id: 3,
      code: 'TEST',
      nameLc: '示例公司',
      nameEn: 'Example',
      countryId: 8,
      isActived: true,
      crNumber: '123',
      legalName: '李',
      regDate: null,
      expDate: '2030-01-02T00:00:00',
      remark: null
    }
  }
  await page.route('**/base/api/{base,basc}/**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      if (req.url().includes('/basc/city/')) {
        const body = req.postDataJSON()
        expect(body).toMatchObject({
          countryId: 8,
          names: records.city.names,
          remark: '更新备注'
        })
        expect(body).not.toHaveProperty('nameLc')
        expect(body).not.toHaveProperty('nameEn')
      }
      if (req.url().includes('/basc/country/')) {
        expect(req.postDataJSON()).toEqual({
          code2: 'CN',
          code3: 'CHN',
          names: { ...records.country.names, fr: null },
          sortIndex: 0,
          remark: '更新备注'
        })
      }
      if (req.url().includes('/basc/company/')) {
        expect(req.postDataJSON()).toEqual({
          ...records.company,
          id: undefined,
          expDate: '2030-01-02',
          remark: '更新备注'
        })
      }
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    const key = new URL(req.url()).pathname.split('/').at(-1)
    return route.fulfill({ json: { code: 0, data: { items: [records[key]], total: 1 } } })
  })
  for (const [path, name] of [
    ['currency', '人民币'],
    ['company', '示例公司'],
    ['country', '中国'],
    ['city', '广州']
  ]) {
    await page.goto('/basc/' + path)
    const mobile = page.viewportSize().width < 768
    const card = page.locator(mobile ? 'article' : 'tbody tr[data-row-key]')
    await expect(card.getByText(name, { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(page.getByLabel('关键字').locator('xpath=ancestor::form/..')).toHaveCSS(
      'background-color',
      'rgb(30, 44, 37)'
    )
    const field = await page.locator('form .ant-input-affix-wrapper').boundingBox()
    const search = await page.locator('[data-action="query"]').boundingBox()
    const add = await page.locator('[data-action="create"]').boundingBox()
    const gap = 8
    expect(search.x - field.x - field.width).toBeCloseTo(gap, 0)
    expect(add.x - search.x - search.width).toBeCloseTo(gap, 0)
    expect(field.y).toBeCloseTo(add.y, 0)
    if (!mobile && path === 'currency') {
      const headers = page.getByRole('columnheader')
      await expect(headers.first()).toHaveCSS('border-top-left-radius', '0px')
      await expect(headers.last()).toHaveCSS('border-top-right-radius', '0px')
    }
    if (mobile && path === 'currency') {
      await expect(card.getByText('符号', { exact: true })).toBeHidden()
      await expect(card.locator('strong + bdi')).toHaveText('¥')
      const code = await card.getByText('CNY', { exact: true }).boundingBox()
      const title = await card.locator('strong').boundingBox()
      const symbol = await card.locator('bdi').boundingBox()
      const edit = await card.getByRole('button', { name: /^编辑/ }).boundingBox()
      const remove = await card.getByRole('button', { name: /^删除/ }).boundingBox()
      expect(code.x + code.width).toBeLessThan(title.x)
      expect(symbol.x + symbol.width).toBeLessThan(edit.x)
      expect(edit.x + edit.width).toBeLessThan(remove.x)
      for (const box of [code, symbol, edit, remove]) {
        expect(Math.abs(box.y + box.height / 2 - title.y - title.height / 2)).toBeLessThan(4)
      }
      await expect(card.locator('dl')).toHaveCount(0)
    }
    if (path === 'country') await expect(card.getByText('0', { exact: true })).toBeVisible()
    if (path === 'city' || path === 'company')
      await expect(card.getByText(/中国 China/)).toBeVisible()
    if (!mobile) await expect(page.getByRole('columnheader', { name: '操作' })).toBeVisible()
    else
      expect(
        await card.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth &&
            el.getBoundingClientRect().right <= el.ownerDocument.documentElement.clientWidth
        )
      ).toBe(true)
    const drawer = page.locator('.ant-drawer-content-wrapper')
    await page.locator('[data-action="create"]').click()
    await expect(drawer.getByRole('heading', { name: /新增/ })).toBeVisible()
    await expect(drawer.locator('.ant-drawer-section')).toHaveCSS(
      'background-color',
      'rgb(36, 55, 44)'
    )
    if (path === 'currency') {
      await page.screenshot({
        path: testInfo.outputPath('drawer-dark.png'),
        animations: 'disabled'
      })
    }
    await drawer.getByRole('button', { name: /取\s*消/ }).click()
    await expect(drawer).toBeHidden()
    await card.getByRole('button', { name: /^编辑/ }).click()
    if (path !== 'company') {
      await expect(drawer.locator('input[lang=zh]')).toHaveValue(name)
      await expect(drawer.locator('input[lang=ar]')).toHaveAttribute('dir', 'rtl')
    }
    await drawer.locator('textarea').fill('更新备注')
    await drawer.getByRole('button', { name: /保\s*存/ }).click()
    await expect(drawer).toBeHidden()
    await expect(card.getByText('更新备注')).toBeVisible()
  }
})

async function mockUnitLanguages(page) {
  const langs = ['zh', 'en', 'ar', 'fr'].map((langCode, i) => ({
    language: i + 1,
    langCode,
    langName: ['中文', 'English', 'العربية', 'Français'][i],
    isFromRtl: i === 2,
    isDefault: i === 0
  }))
  await page.route('**/base/api/auth/refresh', (r) =>
    r.fulfill({
      json: {
        code: 0,
        data: { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600, ...langs[0] }
      }
    })
  )
  await page.route('**/base/api/auth/languages', (r) =>
    r.fulfill({ json: { code: 0, data: langs } })
  )
}

test('费用单位页签独立维护，切换后可选新单位并按编号保存', async ({ page }) => {
  await mockUnitLanguages(page)
  await page.emulateMedia({ colorScheme: 'dark' })
  const units = [
    { id: 10, names: { zh: '停用单位', en: 'Old', ar: 'قديم' }, sortIndex: 5, isActived: false }
  ]
  const writes = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const unit = url.pathname.includes('/fee-unit')
    expect(url.pathname).toMatch(/^\/bzss\/api\/finis\/fee-(unit|item)(\/\d+)?$/)
    if (req.method() !== 'GET') {
      const body = req.postDataJSON()
      if (unit) units.splice(1, 1, { ...body, id: 11 })
      else writes.push(body)
      return route.fulfill({ json: { code: 0, data: unit ? 11 : 18 } })
    }
    // 保留当前筛选时保存会重新读取当页，模拟接口也应反映刚刚写入的记录。
    const items = unit ? units : writes.map((body) => ({ ...body, id: 18 }))
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/finis/fee-item')
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const panel = page.getByRole('tabpanel')
  // 按可见区域检查，避免 aria-hidden 掩盖实际仍显示的面板。
  const mobile = page.viewportSize().width < 768
  const checkVisiblePanel = async () => {
    const alignment = await page.getByRole('tab', { selected: true }).evaluate((label) => {
      const line = label.ownerDocument.defaultView.getComputedStyle(label, '::after')
      const box = label.getBoundingClientRect()
      const range = label.ownerDocument.createRange()
      range.selectNodeContents(label)
      const text = range.getBoundingClientRect()
      return {
        offset:
          box.x + parseFloat(line.left) + parseFloat(line.width) / 2 - (text.x + text.width / 2),
        bottom: label.closest('[role=tablist]').getBoundingClientRect().bottom - box.bottom,
        height: line.height
      }
    })
    expect(Math.abs(alignment.offset)).toBeLessThan(1)
    expect(Math.abs(alignment.bottom)).toBeLessThan(1)
    expect(alignment.height).toBe('3px')
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    await expect(panel.getByLabel('关键字').locator('xpath=ancestor::form/..')).toHaveCSS(
      'background-color',
      'rgb(30, 44, 37)'
    )
    await expect(panel.locator('table')).toHaveCount(mobile ? 0 : 1)
    await expect(page.locator('[role="tabpanel"]:visible')).toHaveCount(1)
    await expect(page.locator('[data-action="query"]:visible')).toHaveCount(1)
  }
  await expect(tab('收支项目')).toHaveAttribute('aria-selected', 'true', { timeout: 20000 })
  const nav = page.getByRole('tablist')
  const divider = await nav.locator('.ant-tabs-nav-list').evaluate((el) => {
    const style = el.ownerDocument.defaultView.getComputedStyle(el, '::after')
    return [
      style.width,
      style.height,
      style.pointerEvents,
      Number.parseFloat(style.left) / el.clientWidth
    ]
  })
  expect(divider).toEqual(['1px', '18px', 'none', 0.5])
  const bounds = await nav.boundingBox()
  const tabs = await nav.locator('.ant-tabs-tab').all()
  expect(tabs).toHaveLength(2)
  for (const [index, item] of tabs.entries()) {
    const box = await item.boundingBox()
    expect(box.height).toBe(mobile ? 44 : 46)
    expect(Math.abs(box.width - bounds.width / 2)).toBeLessThan(1)
    expect(Math.abs(box.x - bounds.x - (index * bounds.width) / 2)).toBeLessThan(1)
  }
  await panel.getByLabel('关键字').fill('运费')
  await tab('费用单位').click()
  await checkVisiblePanel()
  await expect(panel.getByLabel('关键字')).toHaveValue('')
  const add = panel.locator('[data-action="create"]')
  const modal = page.locator('.ant-drawer-content-wrapper')
  const save = modal.getByRole('button', { name: /^保\s*存$/ })
  await add.click()
  const sort = modal.getByLabel('排序')
  await expect(sort).toHaveValue('0')
  await sort.fill('10')
  await modal.getByLabel('保存后继续新增').uncheck()
  await modal.locator('input[lang=en]').fill('Box')
  await modal.locator('input[lang=zh]').fill('箱')
  await modal.locator('input[lang=ar]').fill('صندوق')
  await modal.locator('input[lang=fr]').fill('Boîte')
  await save.click()
  await expect(panel.getByText('箱', { exact: true })).toBeVisible()
  await panel
    .locator(listRow(page))
    .filter({ hasText: 'Box' })
    .getByRole('button', { name: /^编辑/ })
    .click()
  await expect(modal.getByLabel('保存后继续新增')).not.toBeChecked()
  await expect(sort).toHaveValue('10')
  await sort.fill('2')
  await modal.locator('input[lang=zh]').fill('整箱')
  await save.click()
  await expect(
    panel
      .locator(listRow(page))
      .first()
      .getByText(mobile ? '排序 2' : '2', { exact: true })
  ).toBeVisible()
  expect(units[1].names).toEqual({ zh: '整箱', en: 'Box', ar: 'صندوق', fr: 'Boîte' })
  expect(units[1].sortIndex).toBe(2)
  await expect(panel.getByText('整箱', { exact: true })).toBeVisible()
  await tab('收支项目').click()
  await checkVisiblePanel()
  await expect(panel.getByLabel('关键字')).toHaveValue('运费')
  await add.click()
  await expect(sort).toHaveValue('0')
  await sort.fill('8')
  await modal.getByLabel('保存后继续新增').uncheck()
  await modal.locator('input[lang=en]').fill('Freight')
  await modal.locator('input[lang=zh]').fill('运费')
  await modal.locator('input[lang=ar]').fill('رسوم')
  await modal.getByLabel('费用单位').click()
  const options = page.locator('.ant-select-item-option')
  await expect(options.filter({ hasText: '停用单位' })).toHaveCount(0)
  const unitField = modal.getByLabel('费用单位')
  await unitField.fill('未匹配单位')
  await expect(page.getByText('暂无可用费用单位')).toBeVisible()
  await expect(page.getByRole('button', { name: /新增费用单位/ })).toHaveCount(0)
  await unitField.fill('Boîte')
  await options.filter({ hasText: '整箱' }).click()
  await save.click()
  await expect(modal).toBeHidden()
  expect(writes[0].feeUnitId).toBe(11)
  expect(writes[0].sortIndex).toBe(8)
  await expect(panel.getByText(mobile ? '排序 8' : '8', { exact: true })).toBeVisible()
  expect(writes[0]).not.toHaveProperty('itemUnit')
  const card = panel.locator(listRow(page))
  await expect(card.getByText(/整箱/)).toBeVisible()
  await expect(card.getByText('已启用')).toBeVisible()
  if (mobile)
    expect(
      await card.evaluate(
        (el) =>
          el.scrollWidth <= el.clientWidth &&
          el.getBoundingClientRect().right <= el.ownerDocument.documentElement.clientWidth
      )
    ).toBe(true)
})

test('收支项目重复查询空条件和相同关键字都会重新请求', async ({ page }) => {
  const queries = []
  await page.route('**/bzss/api/**', (route) => {
    const url = new URL(route.request().url())
    if (url.pathname.endsWith('/finis/fee-item')) queries.push(url.searchParams.get('keyword'))
    return route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  })
  await page.goto('/finis/fee-item')
  await expect(page).toHaveTitle(/收支项目/, { timeout: 20000 })
  const panel = page.getByRole('tabpanel')
  const button = panel.locator('[data-action="query"]')
  await expect(button).toBeEnabled({ timeout: 20000 })
  const initial = queries.length
  await button.click()
  await expect.poll(() => queries.length).toBe(initial + 1)
  const input = panel.getByRole('textbox')
  await input.fill('清关')
  await expect.poll(() => queries.at(-1)).toBe('清关')
  await button.click()
  await expect.poll(() => queries.length).toBe(initial + 3)
  await input.press('Enter')
  await expect.poll(() => queries.slice(initial)).toEqual([null, '清关', '清关', '清关'])
})

test('收支项目和费用单位空列表可直接新增', async ({ page }) => {
  await page.route('**/bzss/api/**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.goto('/finis/fee-item')
  for (const title of ['收支项目', '费用单位']) {
    await page.getByRole('tab', { name: title }).click()
    const panel = page.getByRole('tabpanel')
    const first = panel.getByRole('button', { name: '添加第一条' + title })
    const field = await panel.locator('.ant-input-affix-wrapper').boundingBox()
    const search = await panel.locator('[data-action="query"]').boundingBox()
    const add = await panel.locator('[data-action="create"]').boundingBox()
    const gap = 8
    expect(search.x - field.x - field.width).toBeCloseTo(gap, 0)
    expect(add.x - search.x - search.width).toBeCloseTo(gap, 0)
    expect(field.y).toBeCloseTo(add.y, 0)
    await expect(first).toBeInViewport({ ratio: 0.99 })
    await first.click()
    const dialog = page.getByRole('dialog', { name: '新增' + title })
    await expect(dialog).toBeVisible()
    await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
    await expect(dialog).toBeHidden()
    await panel.getByLabel('关键字').fill('无匹配')
    await panel.locator('[data-action="query"]').click()
    await expect(panel.getByText('暂无数据')).toBeVisible()
    await expect(first).toBeHidden()
    await panel.locator('.ant-input-clear-icon').click()
    await expect(first).toBeVisible()
  }
})

for (const [label, path] of [
  ['附件', 'attn'],
  ['费用', 'cost']
]) {
  test(label + '页深色模式联动页签、列表查询及空分类', async ({ page }) => {
    if (label === '费用') await mockPayTypes(page)
    await page.emulateMedia({ colorScheme: 'dark' })
    await page.route('**/bzss/api/**', (route) => {
      const url = new URL(route.request().url())
      const kindId = Number(url.searchParams.get('servKindId'))
      const id = Number(url.searchParams.get('servItemId') ?? (kindId === 2 ? 12 : 10))
      const items =
        {
          'serv1-kind': ['海运', '空运', '陆运'].map((displayName, index) => ({
            displayName,
            id: index + 1,
            code: String(index)
          })),
          'serv4-item': ['清关', '派送', '空运服务'].map((displayName, index) => ({
            displayName,
            id: index + 10,
            code: String(index),
            servKindId: index === 2 ? 2 : 1
          })),
          'serv4-item-cost-view':
            kindId === 3 || url.searchParams.has('keyword')
              ? []
              : [
                  {
                    id: 1,
                    servItemId: id,
                    servKindId: kindId,
                    feeItemDisplayName: '费用' + id,
                    payType: 1,
                    sortIndex: 0,
                    isRequired: id === 10
                  }
                ],
          'serv4-item-attn':
            kindId === 3 || url.searchParams.has('keyword')
              ? []
              : [
                  {
                    id: 1,
                    servItemId: id,
                    servKindId: kindId,
                    attnType: 'Doc' + id,
                    names: { zh: '资料' + id },
                    fileType: 'PDF',
                    sortIndex: 0,
                    neAudit: true,
                    neExtract: false
                  }
                ]
        }[url.pathname.split('/').at(-1)] ?? []
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/base/serv4-item-' + path)
    const tab = (name) => page.getByRole('tab', { name, exact: true })
    const card = page.locator(listRow(page))
    const prefix = label === '费用' ? '费用' : '资料'
    await expect(card.getByText(prefix + '10', { exact: true })).toBeVisible()
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    if (page.viewportSize().width < 768)
      expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
    if (label === '费用') {
      await expect(card.getByText('必缴', { exact: true })).toBeVisible()
      await expect(card).toContainText('测试缴费')
    }
    await tab('派送').click()
    if (label === '费用') await expect(card.getByText('非必缴')).toBeVisible()
    await expect(card.getByText(prefix + '11', { exact: true })).toBeVisible()
    await page.getByLabel(label + '关键字').fill('无匹配')
    await page.getByRole('button', { name: '查询' + label }).click()
    await expect(page.getByText('未找到匹配的' + label)).toBeVisible()
    await page.locator('.ant-input-clear-icon').click()
    await expect(card.getByText(prefix + '11', { exact: true })).toBeVisible()
    await tab('空运').click()
    await expect(tab('派送')).toHaveCount(0)
    await expect(card.getByText(prefix + '12', { exact: true })).toBeVisible()
    await tab('陆运').click()
    await expect(
      page.getByText(label === '费用' ? '该业务类型暂无费用' : '该业务类型暂无附件')
    ).toBeVisible()
    await expect(card).toHaveCount(0)
  })
}

test('费用单位连续新增默认勾选，失败保留，成功重置，取消勾选后关闭', async ({ page }) => {
  await mockUnitLanguages(page)
  const rows = []
  let fail = true
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      if (fail) {
        fail = false
        return route.fulfill({ json: { code: 400, message: '单位保存失败' } })
      }
      const id = rows.length + 1
      rows.push({ ...req.postDataJSON(), id })
      return route.fulfill({ json: { code: 0, data: id } })
    }
    return route.fulfill({ json: { code: 0, data: { items: rows, total: rows.length } } })
  })
  await page.goto('/finis/fee-item')
  await page.getByRole('tab', { name: '费用单位' }).click()
  await page.getByRole('button', { name: '添加第一条费用单位' }).click()
  const drawer = page.getByRole('dialog', { name: '新增费用单位' })
  const check = drawer.getByLabel('保存后继续新增')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  const name = drawer.locator('input[lang=zh]')
  const fill = async (value) => {
    await name.fill(value)
  }
  await expect(check).toBeChecked()
  const box = check.locator('..')
  await expect(box).toHaveCSS('border-radius', '0px')
  await fill('Box')
  await drawer.getByLabel('排序').fill('9')
  await save.click()
  await expect(drawer.getByText('单位保存失败')).toBeVisible()
  await expect(name).toHaveValue('Box')
  await save.click()
  await expect(name).toHaveValue('')
  await expect(name).toBeFocused()
  await expect(drawer.getByLabel('排序')).toHaveValue('0')
  await expect(check).toBeChecked()
  await fill('Bag')
  await check.uncheck()
  await expect(box).toHaveCSS('border-radius', '0px')
  await save.click()
  await expect(drawer).toBeHidden()
  await expect(page.locator(listRow(page))).toHaveCount(2)
  expect(rows.map((row) => row.names.zh)).toEqual(['Box', 'Bag'])
  await page.getByRole('tabpanel').locator('[data-action="create"]').click()
  await expect(check).toBeChecked()
})

test('客户信息跨屏保留查询、页码和草稿，切换国家清空城市', async ({ page }, testInfo) => {
  const reads = []
  const countries = [
    { id: 8, names: { zh: '中国', en: 'China' }, code2: 'CN', code3: 'CHN' },
    { id: 9, names: { zh: '沙特', en: 'Saudi' }, code2: 'SA', code3: 'SAU' }
  ]
  const cities = [
    { id: 1, countryId: 8, names: { zh: '深圳', en: 'Shenzhen' } },
    { id: 2, countryId: 9, names: { zh: '利雅得', en: 'Riyadh' } }
  ]
  const reply = (route, items, total = items.length) =>
    route.fulfill({ json: { code: 0, data: { items, total } } })
  await page.route('**/base/api/basc/country**', (route) => reply(route, countries))
  await page.route('**/base/api/basc/city**', (route) =>
    reply(
      route,
      cities.filter(
        (item) =>
          item.countryId === Number(new URL(route.request().url()).searchParams.get('countryId'))
      )
    )
  )
  let customer = {
    id: 21,
    code: 'C021',
    nameEn: 'Ocean Trading',
    nameCn: '远洋贸易有限公司',
    countryId: 8,
    cityName: '深圳',
    contact: '林女士',
    phone: '13800000000',
    email: 'contact@example.com',
    address: '深圳市南山区',
    isActived: true
  }
  await page.route('**/bzss/api/base/customer**', (route) => {
    if (route.request().method() === 'PUT') {
      customer = { ...customer, ...route.request().postDataJSON() }
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    const params = new URL(route.request().url()).searchParams
    reads.push(params)
    return reply(
      route,
      params.get('page') === '2' ? [customer] : [{ ...customer, id: 1, code: 'C001' }],
      21
    )
  })
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  await page.goto('/base/customer')
  await expect(page.getByText('C001')).toBeVisible()
  await expect(page.getByText(/China/).first()).toBeVisible()
  if (process.env.LW_CUSTOMER_SCREENSHOTS)
    await page.screenshot({
      path: process.env.LW_CUSTOMER_SCREENSHOTS + '/' + testInfo.project.name + '.png'
    })
  await page.setViewportSize({ width: 768, height: 900 })
  await page.locator('main form input').fill('远洋')
  await expect.poll(() => reads.at(-1)?.get('keyword')).toBe('远洋')
  await page.locator('.ant-pagination-next').click()
  await expect(page.getByText('C021')).toBeVisible()
  const count = reads.length
  await page.setViewportSize({ width: 767, height: 900 })
  const card = page.getByRole('article')
  await expect(card.getByText('C021')).toBeVisible()
  await expect(page.locator('main table')).toHaveCount(0)
  await card.getByRole('button', { name: /编辑/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('#contact').fill('新联系人')
  await page.setViewportSize({ width: 768, height: 900 })
  await expect(dialog.locator('#contact')).toHaveValue('新联系人')
  expect(reads).toHaveLength(count)
  await expect(dialog.getByText(/Shenzhen/).first()).toBeVisible()
  await dialog.locator('.ant-select').first().click()
  await page.locator('.ant-select-item-option').filter({ hasText: 'Saudi' }).click()
  await expect(dialog.getByText(/Shenzhen/)).toHaveCount(0)
  await dialog.locator('.ant-select').nth(1).click()
  await page.locator('.ant-select-item-option').filter({ hasText: 'Riyadh' }).click()
  await dialog.locator('.ant-drawer-footer .ant-btn-primary').click()
  await expect(dialog).toBeHidden()
  await expect(page.getByText('新联系人')).toBeVisible()
  expect(customer).toMatchObject({ countryId: 9, cityName: '利雅得' })
  expect(reads.at(-1).get('page')).toBe('2')
  expect(reads.at(-1).get('keyword')).toBe('远洋')
})

test('客户信息表格和手机卡片保留编辑和删除入口', async ({ page }) => {
  const customer = { id: 1, code: 'C001', nameCn: '测试客户', address: 'A'.repeat(160) }
  let deleted = false
  await page.route('**/base/api/basc/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/bzss/api/base/customer**', (route) => {
    if (route.request().method() === 'DELETE') {
      deleted = true
      return route.fulfill({ json: { code: 0 } })
    }
    const items = deleted ? [] : [customer]
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/customer')
  const row = page.locator(listRow(page))
  await expect(row.getByText(customer.nameCn, { exact: true })).toBeVisible()
  if (page.viewportSize().width < 768) {
    await expect(row.getByText(customer.code, { exact: true })).toBeVisible()
    await row.locator('summary').click()
    await expect(row.getByText(customer.address)).toBeVisible()
    expect(await row.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  } else {
    const header = page.getByRole('columnheader').first()
    const id = row.getByRole('cell').first()
    await expect(header).toHaveText('ID')
    await expect(id).toHaveText(String(customer.id))
    const left = (await id.boundingBox()).x
    const content = page.locator('.ant-table-content')
    await content.evaluate((el) => (el.scrollLeft = 300))
    await expect.poll(() => content.evaluate((el) => el.scrollLeft)).toBeGreaterThan(100)
    expect((await id.boundingBox()).x).toBeCloseTo(left, 0)
    expect((await header.boundingBox()).x).toBeCloseTo(left, 0)
  }
  await row.getByRole('button', { name: '编辑' }).click()
  const dialog = page.locator('.ant-drawer').getByRole('dialog')
  await expect(dialog.getByRole('heading', { name: '编辑客户信息' })).toBeVisible()
  await expect(dialog).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  await row.getByRole('button', { name: '删除' }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(page.getByText('暂无数据')).toBeVisible()
  expect(deleted).toBe(true)
})

test('供应商跨屏保留筛选、分页和编辑草稿', async ({ page }, testInfo) => {
  const reads = []
  const supplier = {
    id: 1,
    code: 'SUP-001',
    names: { zh: '远航物流有限公司', en: 'Voyage Logistics' },
    countryId: 8,
    suppTypes: ['TRUCK'],
    phone: '010-12345678',
    contact: '林先生',
    address: '深圳市南山区',
    sortIndex: 0,
    isActived: true
  }
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  await page.route('**/base/api/basc/country**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: {
          items: [{ id: 8, names: { zh: '中国', en: 'China' }, code2: 'CN', code3: 'CHN' }],
          total: 1
        }
      }
    })
  )
  await page.route('**/bzss/api/base/supplier**', (route) => {
    const params = new URL(route.request().url()).searchParams
    reads.push(params)
    const items =
      params.get('page') === '2' ? [{ ...supplier, id: 21, code: 'SUP-021' }] : [supplier]
    return route.fulfill({ json: { code: 0, data: { items, total: 21 } } })
  })
  await page.goto('/base/supplier')
  await expect(page.getByText('SUP-001')).toBeVisible({ timeout: 20000 })
  await expect(page.getByText('运输公司').first()).toBeVisible()
  if (process.env.LW_SUPPLIER_SCREENSHOTS)
    await page.screenshot({
      path: process.env.LW_SUPPLIER_SCREENSHOTS + '/' + testInfo.project.name + '.png'
    })
  const narrow = { width: Math.min(page.viewportSize().width, 767), height: 900 }
  await page.setViewportSize({ width: 768, height: 900 })
  await expect(page.getByRole('columnheader').first()).toHaveText('ID')
  await page.getByLabel('关键字').fill('SUP')
  await expect.poll(() => reads.at(-1)?.get('keyword')).toBe('SUP')
  await page.locator('.ant-pagination-next').click()
  await expect(page.getByText('SUP-021')).toBeVisible()
  const count = reads.length
  await page.setViewportSize(narrow)
  const card = page.getByRole('article', { name: 'SUP-021' })
  await expect(card).toBeVisible()
  await expect(page.locator('main table')).toHaveCount(0)
  await expect(card.getByText('Voyage Logistics')).toHaveCount(1)
  await card.locator('summary').click()
  await expect(card.getByText(supplier.address)).toBeVisible()
  expect(await card.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await card.getByRole('button', { name: /编辑/ }).click()
  const drawer = page.getByRole('dialog')
  const code = drawer.getByRole('textbox', { name: '编码' })
  await code.fill('SUP-TEMP')
  const settings = drawer.getByRole('button', { name: /更多设置（联系信息）/ })
  await expect(settings).toHaveAttribute('aria-expanded', 'false')
  await expect(drawer.getByLabel('备注')).toBeVisible()
  await settings.click()
  const contact = drawer.getByRole('textbox', { name: '联系人' })
  await expect(contact).toHaveValue(supplier.contact)
  await contact.fill('新联系人')
  await settings.click()
  await expect(contact).toBeHidden()
  await page.setViewportSize({ width: 768, height: 900 })
  await settings.click()
  await expect(contact).toHaveValue('新联系人')
  await expect(code).toHaveValue('SUP-TEMP')
  await drawer.getByRole('button', { name: '返回' }).click()
  await page.locator('.ant-modal-confirm .ant-btn-primary').click()
  await expect(drawer).toBeHidden()
  await expect(page.getByText('SUP-021')).toBeVisible()
  expect(reads).toHaveLength(count)
})

test('供应商类别与关键字组合查询和重置', async ({ page }) => {
  const queries = []
  await page.route('**/base/api/basc/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/bzss/api/**', (route) => {
    const url = new URL(route.request().url())
    const key = url.pathname.split('/').at(-1)
    if (key === 'supplier') queries.push(Object.fromEntries(url.searchParams))
    const items = []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/supplier')
  const form = page
    .locator('form')
    .filter({ has: page.getByRole('combobox', { name: '供应商类别' }) })
  const select = form.getByRole('combobox', { name: '供应商类别' })
  await select.click()
  await page.locator('.ant-select-item-option').filter({ hasText: '运输公司' }).click()
  await expect.poll(() => queries.at(-1)).toMatchObject({ suppType: 'TRUCK', page: '1' })
  const input = form.getByLabel('关键字')
  await input.fill('华南')
  const field = await input.boundingBox()
  const button = await form.locator('[data-action="query"]').boundingBox()
  expect(Math.abs(field.y + field.height / 2 - button.y - button.height / 2)).toBeLessThan(3)
  expect(field.width).toBeGreaterThan(30)
  await expect
    .poll(() => queries.at(-1))
    .toMatchObject({ suppType: 'TRUCK', keyword: '华南', page: '1' })
  expect(await form.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await form.getByRole('button', { name: /重\s*置/ }).click()
  await expect.poll(() => queries.at(-1)).toEqual({ page: '1', size: '20' })
  await expect(form.getByLabel('关键字')).toHaveValue('')
  await expect(form.getByText('运输公司')).toHaveCount(0)
})

test('供应商排序新增、编辑和清空后局部重排', async ({ page }) => {
  const writes = []
  let reads = 0
  const respond = (route, items) =>
    route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  await page.route('**/base/api/basc/country**', (route) =>
    respond(route, [{ id: 1, names: { zh: '中国', en: 'China' }, code2: 'CN', code3: 'CHN' }])
  )
  await page.route('**/bzss/api/**', (route) => {
    const request = route.request()
    const key = new URL(request.url()).pathname.split('/').at(-1)
    if (request.method() !== 'GET') {
      expect(request.postDataJSON()).toMatchObject({
        names: { zh: '新供应商' },
        suppTypes: ['TRUCK', 'CustAgent']
      })
      writes.push(request.postDataJSON().sortIndex)
      return route.fulfill({ json: { code: 0, data: 3 } })
    }
    if (key === 'supplier') reads++
    return respond(
      route,
      {
        supplier: [{ id: 1, code: 'SUP-A', sortIndex: 5 }]
      }[key] ?? []
    )
  })
  await page.goto('/base/supplier')
  const rows = page.locator(listRow(page))
  await expect(rows.first()).toContainText('SUP-A', { timeout: 20000 })
  const initial = reads
  await page.getByRole('button', { name: /新\s*增/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('textbox', { name: '编码' }).fill('SUP-B')
  await dialog.locator('input[lang=zh]').fill('新供应商')
  for (const [i, name] of ['中国', '运输公司'].entries()) {
    await dialog.locator('.ant-select').nth(i).click()
    await page.locator('.ant-select-item-option').filter({ hasText: name }).click()
  }
  await page.locator('.ant-select-item-option').filter({ hasText: '清关代理' }).click()
  await page.keyboard.press('Escape')
  const sort = dialog.getByRole('spinbutton', { name: /排序/ })
  const save = dialog.locator('.ant-drawer-footer .ant-btn-primary')
  await sort.fill('2')
  await dialog.getByLabel('保存后继续新增').check()
  await save.click()
  await expect(dialog.getByRole('textbox', { name: '编码' })).toHaveValue('')
  await expect(dialog.getByLabel('保存后继续新增')).toBeChecked()
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await expect(dialog).toBeHidden()
  await expect(rows.first()).toContainText('SUP-B')
  for (const [before, after] of [
    ['2', '8'],
    ['8', '']
  ]) {
    await rows.filter({ hasText: 'SUP-B' }).getByRole('button', { name: /编辑/ }).click()
    await expect(sort).toHaveValue(before)
    await sort.fill(after)
    await save.click()
    await expect(dialog).toBeHidden()
    await expect(rows.first()).toContainText(after ? 'SUP-A' : 'SUP-B')
  }
  expect(writes).toEqual([2, 8, null])
  expect(reads).toBe(initial)
})

test('收支项目编辑后继续新增，重置字段并切换为创建请求', async ({ page }) => {
  await mockUnitLanguages(page)
  const writes = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    if (req.method() !== 'GET') {
      writes.push([req.method(), req.postDataJSON().names.en])
      return route.fulfill({ json: { code: 0, data: 23 } })
    }
    const items =
      {
        'fee-unit': [{ id: 9, names: { zh: '票', en: 'Shipment', ar: 'شحنة' }, isActived: true }],
        'fee-item': [
          {
            id: 22,
            names: { zh: '运费', en: 'Freight', ar: 'رسوم' },
            feeUnitId: 9,
            sortIndex: 7,
            isActived: true,
            remark: '已有备注'
          }
        ]
      }[new URL(req.url()).pathname.split('/').at(-1)] ?? []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/finis/fee-item')
  await page.getByRole('button', { name: /^编辑/ }).first().click()
  const drawer = page.getByRole('dialog')
  const check = drawer.getByLabel('保存后继续新增')
  const save = drawer.getByRole('button', { name: /^保\s*存$/ })
  const field = drawer.locator('input[lang=en]')
  await expect(check).not.toBeChecked()
  await check.check()
  await field.fill('Freight updated')
  await save.click()
  await expect(drawer).toHaveAccessibleName('新增收支项目')
  await expect(field).toHaveValue('')
  await expect(drawer.locator('input[lang=zh]')).toBeFocused()
  await expect(drawer.locator('textarea')).toHaveValue('')
  await expect(drawer.getByText('请选择费用单位')).toBeVisible()
  await expect(drawer.getByLabel('排序')).toHaveValue('0')
  await expect(check).toBeChecked()
  await field.fill('Delivery')
  await drawer.locator('input[lang=zh]').fill('派送')
  await drawer.locator('input[lang=ar]').fill('رسوم')
  await drawer.getByLabel('费用单位').click()
  await page.locator('.ant-select-item-option').filter({ hasText: '票' }).click()
  await save.click()
  await expect(field).toHaveValue('')
  await expect(check).toBeChecked()
  expect(writes).toEqual([
    ['PUT', 'Freight updated'],
    ['POST', 'Delivery']
  ])
})

test('提单收件人自动查询过程中可打开新增，查询结束不清空输入', async ({ page }) => {
  let release
  const waiting = new Promise((resolve) => {
    release = resolve
  })
  await page.route('**/api/{base/consignee,basc/country}**', async (route) => {
    if (new URL(route.request().url()).searchParams.get('keyword') === 'C001') await waiting
    return route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  })
  await page.goto('/base/consignee')
  const keyword = page.getByRole('textbox', { name: '关键字' })
  const pending = page.waitForRequest('**/api/base/consignee?*keyword=C001')
  await keyword.fill('C001')
  await pending
  try {
    await page.locator('main [data-action="create"]').click()
    await page.getByRole('dialog').getByLabel('编码').fill('C002')
  } finally {
    release()
  }
  await expect(page.locator('main [aria-busy=true]')).toHaveCount(0)
  await expect(page.getByRole('dialog').getByLabel('编码')).toHaveValue('C002')
  await page.getByRole('dialog').getByRole('button', { name: '取消' }).click()
  await expect(keyword).toHaveValue('C001')
})

test('业务页面模块加载失败后可以重新加载', async ({ page }) => {
  const modulePath = '**/src/pages/Base/ConsigneePage/index.tsx*'
  await page.route('**/api/basc/country**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route('**/api/base/consignee**', (route) =>
    route.fulfill({ json: { code: 0, data: { items: [], total: 0 } } })
  )
  await page.route(modulePath, (route) => route.abort())
  await page.goto('/base/consignee')
  await expect(page.getByRole('heading', { name: '页面加载失败' })).toBeVisible()
  await page.unroute(modulePath)
  await page.getByRole('button', { name: '重新加载', exact: true }).click()
  await expect(page.locator('main [data-action="create"]')).toBeVisible()
})

test('业务附件定义按业务类型查询，全部与通用分开，切换时保留关键字并重置页码', async ({
  page
}, testInfo) => {
  if (testInfo.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
  const kinds = [
    { id: 5, code: 'HY', names: { zh: '海运' } },
    { id: 8, code: 'KY', displayName: '空运' },
    { id: 9, code: 'LY', displayName: '陆运' }
  ]
  const rows = Array.from({ length: 22 }, (_, i) => ({
    id: i + 1,
    servKindId: i === 0 ? 0 : i === 1 ? 8 : 5,
    attnType: 'Doc' + (i + 1),
    fileType: 'File',
    names: { zh: '附件' + (i + 1) },
    isActived: true
  }))
  let query
  let attempts = 0
  await page.route('**/bzss/api/base/serv1-kind**', (route) => {
    if (++attempts === 1) return route.fulfill({ json: { code: 500, message: '加载失败' } })
    return route.fulfill({ json: { code: 0, data: { items: kinds, total: kinds.length } } })
  })
  await page.route('**/bzss/api/base/serv5-attn**', (route) => {
    query = Object.fromEntries(new URL(route.request().url()).searchParams)
    const matches = rows.filter(
      (row) =>
        (query.servKindId === undefined || row.servKindId === Number(query.servKindId)) &&
        row.attnType.includes(query.keyword ?? '')
    )
    const start = (Number(query.page) - 1) * Number(query.size)
    const items = matches.slice(start, start + Number(query.size))
    return route.fulfill({ json: { code: 0, data: { items, total: matches.length } } })
  })
  await page.goto('/base/serv5-attn')
  await page.getByRole('button', { name: '加载失败，重试' }).click()
  const tabs = page.getByRole('tablist', { name: '业务类型' })
  const tab = (name) => tabs.getByRole('tab', { name, exact: true })
  await expect(tabs.getByRole('tab')).toHaveText(['全部', '海运', '空运', '陆运', '通用'])
  await expect(tab('全部')).toHaveAttribute('aria-selected', 'true')
  const search = page.getByRole('textbox', { name: '关键字' })
  await search.fill('Doc')
  await search.press('Enter')
  await expect.poll(() => query?.keyword).toBe('Doc')
  await page.locator('main .ant-pagination-next button').click()
  await expect(page.getByText('附件21', { exact: true })).toBeVisible()
  await tab('海运').click()
  await expect(page.getByText('附件3', { exact: true })).toBeVisible()
  expect(query).toMatchObject({ servKindId: '5', keyword: 'Doc', page: '1' })
  await page.locator('main [data-action="create"]').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('HY · 海运', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await tab('通用').click()
  await expect(page.getByText('附件1', { exact: true })).toBeVisible()
  await expect(page.getByText('附件2', { exact: true })).toHaveCount(0)
  expect(query.servKindId).toBe('0')
  await tab('全部').click()
  await expect(page.getByText('附件2', { exact: true })).toBeVisible()
  expect(query).not.toHaveProperty('servKindId')
  await expect(search).toHaveValue('Doc')
  expect(attempts).toBe(2)
})

test('业务附件定义支持新增通用附件和识别方案', async ({ page }) => {
  const writes = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    if (req.method() === 'POST') {
      writes.push(req.postDataJSON())
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
    const items = new URL(req.url()).pathname.endsWith('serv1-kind')
      ? [{ id: 1, code: 'HY', displayName: '海运' }]
      : []
    return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
  await page.goto('/base/serv5-attn')
  await expect(page).toHaveTitle(/业务附件定义/, { timeout: 20000 })
  await page.locator('main [data-action="create"]').click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('通用')
  await dialog.getByLabel('附件编码').fill('BL')
  await dialog.locator('input[lang=zh]').fill('提单')
  await dialog.getByRole('combobox', { name: '文件类型' }).click()
  await page
    .locator('.ant-select-dropdown:visible .ant-select-item-option')
    .filter({ hasText: 'File' })
    .click()
  await dialog.getByRole('switch', { name: '提取内容' }).click()
  await dialog.getByLabel('识别分类编码').fill('BL')
  await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect.poll(() => writes.length).toBe(1)
  expect(writes[0]).toMatchObject({
    servKindId: 0,
    attnType: 'BL',
    names: { zh: '提单' },
    neExtract: true,
    ocrAction: 'BL',
    isActived: true
  })
})

test('产品服务附件按类型筛选通用状态，改选服务清除原状态', async ({ page }, testInfo) => {
  const records = [
    {
      id: 5,
      servKindId: 1,
      servItemId: 10,
      servStatusId: 41,
      servAttnId: 7,
      servTypeId: 0,
      names: { zh: '提单' },
      attnType: 'Bill',
      fileType: 'File',
      sortIndex: 1
    }
  ]
  const statuses = [
    { id: 41, servItemId: 10, displayName: '待申报', statuss: 'Sea.Declare' },
    { id: 42, servItemId: 0, displayName: '待审核', statuss: 'Sea.Review' },
    { id: 43, servItemId: 11, displayName: '派送中', statuss: 'Sea.Delivery' },
    { id: 44, servItemId: 0, servKindId: 2, displayName: '空运中', statuss: 'Air.Flight' },
    { id: 45, servItemId: 0, isActived: false, displayName: '未启用', statuss: 'Sea.Disabled' }
  ].map((row) => ({ servKindId: 1, statusLevel: 2, objectType: 1, isActived: true, ...row }))
  const writes = []
  const queries = []
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const key = url.pathname.split('/').at(-1)
    const params = url.searchParams
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    if (req.method() !== 'GET') {
      const body = req.postDataJSON()
      writes.push(body)
      if (req.method() === 'POST') {
        records.push({ ...body, id: 6 })
        return ok(6)
      }
      Object.assign(
        records.find((row) => row.id === Number(key)),
        body
      )
      return ok(null)
    }
    if (key === 'serv4-item-attn') queries.push(Object.fromEntries(params))
    const rows =
      {
        'serv1-kind': [
          { id: 1, displayName: '海运', code: 'HY' },
          { id: 2, displayName: '空运', code: 'KY' }
        ],
        'serv4-item': [
          { id: 10, servKindId: 1, displayName: '清关', code: 'CG' },
          { id: 11, servKindId: 1, displayName: '派送', code: 'PS' }
        ],
        'serv2-type': [
          { id: 9, servKindId: 1, code: 'JZX', displayName: '集装箱' },
          { id: 12, servKindId: 2, code: 'AIR', displayName: '空运子类' }
        ],
        'serv5-attn': [
          { id: 7, servKindId: 1, attnType: 'Bill', names: { zh: '提单' } },
          { id: 8, servKindId: 0, attnType: 'Document', displayName: '通用文件' },
          { id: 9, servKindId: 2, attnType: 'Air', displayName: '空运文件' }
        ],
        'serv6-status': statuses,
        'serv4-item-attn': records
          .filter(
            (row) =>
              !params.has('servTypeId') || row.servTypeId === Number(params.get('servTypeId'))
          )
          .filter(
            (row) =>
              row.servKindId === Number(params.get('servKindId')) &&
              (!params.has('servItemId') || row.servItemId === Number(params.get('servItemId')))
          )
          .map((row) => ({
            ...row,
            servStatusDisplayName: statuses.find((s) => s.id === row.servStatusId)?.displayName
          }))
      }[key] ?? []
    return ok({ items: rows, total: rows.length })
  })
  await page.goto('/base/serv4-item-attn')
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const panel = page.locator('#service-item-list')
  const dialog = page.getByRole('dialog')
  const stage = dialog.getByRole('combobox', { name: '上传状态' })
  const choices = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
  const save = dialog.getByRole('button', { name: /^保\s*存$/ })
  await expect(tab('全部')).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByText('待申报', { exact: true })).toBeVisible()
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  await panel.getByRole('button', { name: /^编辑/ }).click()
  await expect(dialog).toContainText('待申报 · 订单 · Sea.Declare')
  await dialog.getByRole('combobox', { name: '基础服务' }).click()
  await choices.filter({ hasText: '通用' }).click()
  await expect(dialog.getByText('不限定', { exact: true })).toBeVisible()
  await save.click()
  await expect(panel.getByText('不限定', { exact: true })).toBeVisible()
  expect(writes[0]).toMatchObject({ servKindId: 1, servItemId: 0, servStatusId: null })
  await tab('通用').click()
  await expect(panel.getByText('提单', { exact: true })).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servKindId: '1', servItemId: '0' })
  await panel.getByRole('button', { name: '新增附件', exact: true }).click()
  await dialog.getByRole('combobox', { name: '业务子类' }).click()
  await choices.filter({ hasText: '集装箱' }).click()
  await dialog.getByRole('combobox', { name: '业务附件' }).click()
  await expect(choices).toHaveText(['Bill · 提单', 'Document · 通用文件'])
  await choices.filter({ hasText: '通用文件' }).click()
  await stage.click()
  await expect(choices).toHaveText(['待审核 · 订单 · Sea.Review'])
  await page.screenshot({
    path: testInfo.outputPath('service-attn-status-' + testInfo.project.name + '.png')
  })
  await choices.first().click()
  await save.click()
  await expect(panel.getByText('待审核', { exact: true })).toBeVisible()
  expect(writes[1]).toMatchObject({
    servKindId: 1,
    servItemId: 0,
    servStatusId: 42,
    servTypeId: 9,
    servAttnId: 8
  })
  const subtype = panel.getByRole('combobox', { name: '业务子类' })
  await subtype.click()
  await expect(choices).toHaveText(['全部业务子类', '通用', 'JZX · 集装箱'])
  await choices.filter({ hasText: '集装箱' }).click()
  await expect(panel.getByText('不限定', { exact: true })).toHaveCount(0)
  await expect(panel.getByText('待审核', { exact: true })).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servTypeId: '9', servItemId: '0', page: '1' })
  await tab('全部').click()
  await expect(panel.getByText('待审核', { exact: true })).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servTypeId: '9' })
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  await panel.getByRole('button', { name: '新增附件', exact: true }).click()
  await expect(dialog.getByText('JZX · 集装箱', { exact: true })).toBeVisible()
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await subtype.click()
  await choices.filter({ hasText: '通用' }).click()
  await expect(panel.getByText('不限定', { exact: true })).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servTypeId: '0' })
  await tab('空运').click()
  await expect(panel.getByText('该业务类型暂无附件')).toBeVisible()
  expect(queries.at(-1)).not.toHaveProperty('servTypeId')
  await subtype.click()
  await expect(choices).toHaveText(['全部业务子类', '通用', 'AIR · 空运子类'])
  await expect(tab('通用')).toBeVisible()
  await expect(tab('清关')).toHaveCount(0)
})

test('产品服务费用按业务类型区分全部和通用，新增和编辑使用实际范围', async ({ page }, testInfo) => {
  await mockPayTypes(page)
  const writes = []
  const queries = []
  const statuses = [
    { id: 21, displayName: '清关中', servItemId: 10, statuss: 'Sea.Clear' },
    { id: 22, displayName: '待放行', objectType: 2, statuss: 'Box.Pending' },
    { id: 23, displayName: '已完结', servKindId: 0, statuss: 'All.Done' },
    { id: 24, displayName: '派送中', servItemId: 11 },
    { id: 25, displayName: '空运中', servKindId: 2 },
    { id: 26, displayName: '停用状态', isActived: false },
    { id: 27, displayName: '已删除状态', isDeleted: true },
    { id: 28, displayName: '管理状态', statusLevel: 1 }
  ].map((row) => ({
    servKindId: 1,
    servItemId: 0,
    objectType: 1,
    isActived: true,
    statusLevel: 2,
    ...row
  }))
  const items = [
    { id: 1, servKindId: 1, servItemId: 10, feeItemId: 31, feeItemDisplayName: '清关费' },
    { id: 2, servKindId: 1, servItemId: 0, feeItemId: 32, feeItemDisplayName: '单证费' },
    { id: 3, servKindId: 2, servItemId: 0, feeItemId: 33, feeItemDisplayName: '空运费' }
  ].map((row) => ({ ...row, sortIndex: 0, payType: 1, isRequired: row.id === 2 }))
  const fees = [
    ...items,
    { id: 4, servKindId: 1, servItemId: 0, feeItemId: 33, feeItemDisplayName: '保险费' }
  ]
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const key = url.pathname.split('/').at(-1)
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    if (req.method() !== 'GET') {
      const body = req.postDataJSON()
      writes.push(body)
      if (key === 'batch') {
        items.push({
          ...fees[3],
          sortIndex: 0,
          payType: body.payType,
          isRequired: false,
          servStatusId: body.servStatusId,
          servStatusDisplayName: '待放行'
        })
        return ok([4])
      }
      Object.assign(
        items.find((row) => row.id === Number(key)),
        body
      )
      return ok(null)
    }
    const params = url.searchParams
    const kind = Number(params.get('servKindId'))
    const matches = (x) =>
      x.servKindId === kind &&
      (!params.has('servItemId') || x.servItemId === Number(params.get('servItemId')))
    if (key === 'serv4-item-cost-view') queries.push(Object.fromEntries(params))
    const rows =
      {
        'serv1-kind': ['海运', '空运', '陆运'].map((displayName, i) => ({
          id: i + 1,
          code: String(i),
          displayName
        })),
        'serv4-item': ['清关', '派送', '头程'].map((displayName, i) => ({
          id: i + 10,
          code: String(i),
          displayName,
          servKindId: 1
        })),
        'serv6-status': statuses,
        'serv4-item-cost-view': items.filter(matches),
        'serv4-item-cost': items.filter(matches),
        'fee-item-x-view': fees
      }[key] ?? []
    return ok({ items: rows, total: rows.length })
  })
  await page.goto('/base/serv4-item-cost')
  const tab = (name) => page.getByRole('tab', { name, exact: true })
  const panel = page.locator('#service-item-list')
  await expect(tab('全部')).toHaveAttribute('aria-selected', 'true', { timeout: 20000 })
  await expect(page.locator('#service-item-services [role=tab]')).toHaveText([
    '全部',
    '清关',
    '派送',
    '头程',
    '通用'
  ])
  await expect(panel.getByText('单证费', { exact: true })).toBeVisible()
  await expect(panel.getByText('清关费', { exact: true })).toBeVisible()
  await expect(panel.getByText('通用', { exact: true })).toBeVisible()
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  await expect(tab('通用')).toBeInViewport({ ratio: 0.99 })
  await page.screenshot({
    path: testInfo.outputPath('service-cost-' + testInfo.project.name + '.png')
  })
  const addCost = page.getByRole('button', { name: '新增费用', exact: true })
  const dialog = page.getByRole('dialog')
  const stage = dialog.getByRole('combobox', { name: '缴费业务状态' })
  const choices = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
  await addCost.click()
  await stage.click()
  await expect(choices).toHaveText([
    '清关中 · 订单 · Sea.Clear',
    '待放行 · 集装箱 · Box.Pending',
    '已完结 · 订单 · All.Done'
  ])
  await choices.first().click()
  await dialog.getByRole('combobox', { name: '基础服务' }).click()
  await page.locator('.ant-select-item-option:visible').filter({ hasText: '通用' }).click()
  await expect(dialog.getByText('不限定', { exact: true })).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: /保险费/ })).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: /单证费/ })).toHaveCount(0)
  await dialog.getByRole('button', { name: /^取\s*消$/ }).click()
  await expect(dialog).toBeHidden()
  await tab('通用').click()
  await expect(panel.getByText('单证费', { exact: true })).toBeVisible()
  await expect(panel.getByText('清关费')).toHaveCount(0)
  expect(queries.at(-1)).toMatchObject({ servKindId: '1', servItemId: '0' })
  await addCost.click()
  await expect(dialog.getByRole('combobox', { name: '基础服务' })).toHaveCount(0)
  await dialog.getByRole('checkbox', { name: /保险费/ }).check()
  await dialog.getByRole('combobox', { name: '缴费类型' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '测试缴费' }).click()
  await stage.click()
  await expect(choices).toHaveText(['待放行 · 集装箱 · Box.Pending', '已完结 · 订单 · All.Done'])
  await page.screenshot({
    path: testInfo.outputPath('service-cost-status-' + testInfo.project.name + '.png')
  })
  await choices.first().click()
  await dialog.getByRole('button', { name: /确\s*认/ }).click()
  await expect(panel.getByText('保险费', { exact: true })).toBeVisible()
  expect(writes[0]).toEqual({
    servKindId: 1,
    servItemId: 0,
    feeItemIds: [33],
    payType: 1,
    servStatusId: 22
  })
  await expect(panel.getByText('待放行', { exact: true })).toBeVisible()
  await tab('全部').click()
  await expect(panel.getByText('清关费', { exact: true })).toBeVisible()
  await page
    .locator(listRow(page))
    .filter({ hasText: '单证费' })
    .getByRole('button', { name: /^编辑/ })
    .first()
    .click()
  await expect(dialog.locator('.ant-select').first()).toContainText('海运 / 通用')
  await expect(dialog.getByRole('switch', { name: '是否必缴' })).toBeChecked()
  await dialog.locator('textarea').fill('通用备注')
  await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(panel.getByText('通用备注')).toBeVisible()
  expect(writes[1]).toMatchObject({
    servKindId: 1,
    servItemId: 0,
    feeItemId: 32,
    isRequired: true,
    servStatusId: null
  })
  await page
    .locator(listRow(page))
    .filter({ hasText: '保险费' })
    .getByRole('button', { name: /^编辑/ })
    .first()
    .click()
  const statusSelect = dialog
    .locator('.ant-select')
    .filter({ has: page.getByRole('combobox', { name: '缴费业务状态' }) })
  await expect(statusSelect).toContainText('待放行')
  const required = dialog.getByRole('switch', { name: '是否必缴' })
  await expect(required).not.toBeChecked()
  await required.click()
  await statusSelect.hover()
  await statusSelect.locator('.ant-select-clear').click()
  await dialog.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(panel.getByText('待放行', { exact: true })).toHaveCount(0)
  expect(writes[2]).toMatchObject({ servStatusId: null, feeItemId: 33, isRequired: true })
  await tab('通用').click()
  await tab('空运').click()
  await expect(tab('全部')).toHaveAttribute('aria-selected', 'true')
  await expect(panel.getByText('空运费', { exact: true })).toBeVisible()
  await expect(panel.getByText('单证费')).toHaveCount(0)
  await tab('通用').click()
  await expect(panel.getByText('空运费', { exact: true })).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servKindId: '2', servItemId: '0' })
  await tab('陆运').click()
  await expect(panel.getByText('该业务类型暂无费用')).toBeVisible()
  await expect(tab('通用')).toBeVisible()
})

test('产品服务费用内新增费用并确认关联，保留原选择', async ({ page }) => {
  await mockUnitLanguages(page)
  await mockPayTypes(page)
  const writes = []
  const fees = [
    {
      id: 1,
      servKindId: 1,
      servItemId: 2,
      feeItemId: 3,
      feeItemDisplayName: '清关费',
      feeItemIsActived: true
    }
  ]
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    if (req.method() === 'POST') {
      writes.push({ path, body: req.postDataJSON() })
      if (path.endsWith('/fee-item')) return ok(19)
      if (path.endsWith('/fee-item-x/batch'))
        fees.push({ ...fees[0], id: 2, feeItemId: 19, feeItemDisplayName: '仓储费' })
      return ok([2])
    }
    const items =
      {
        'serv1-kind': [{ id: 1, code: 'HY', displayName: '海运', names: { zh: '海运' } }],
        'serv4-item': [
          { id: 2, servKindId: 1, code: 'CG', displayName: '清关', names: { zh: '清关' } }
        ],
        'fee-item-x-view': fees,
        'fee-unit': [{ id: 9, names: { zh: '票' }, isActived: true }]
      }[path.split('/').at(-1)] ?? []
    return ok({ items, total: items.length })
  })
  await page.goto('/base/serv4-item-cost')
  const add = page.getByRole('button', { name: '新增费用', exact: true })
  await expect(add).toBeEnabled({ timeout: 20000 })
  await add.click()
  const picker = page.getByRole('dialog').first()
  await picker.getByRole('checkbox', { name: /清关费/ }).check()
  await picker.getByRole('combobox', { name: '缴费类型' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '测试缴费' }).click()
  await picker.getByRole('button', { name: '新增收支项目', exact: true }).click()
  const editor = page
    .getByRole('dialog')
    .filter({ has: page.locator('#fee-items-edit-form') })
    .last()
  await editor.locator('input[lang=zh]').fill('仓储费')
  await editor.getByLabel('费用单位').click()
  await page.locator('.ant-select-item-option').filter({ hasText: '票' }).click()
  await editor.getByLabel('保存后继续新增').uncheck()
  await editor.getByRole('button', { name: /^保\s*存$/ }).click()
  await expect(picker.getByText('关联并选中')).toBeVisible()
  expect(writes).toHaveLength(1)
  expect(writes[0].body).toMatchObject({ names: { zh: '仓储费' }, feeUnitId: 9 })
  await picker.getByText('关联并选中').click()
  await expect(picker.getByRole('checkbox', { name: /仓储费/ })).toBeChecked()
  await expect(picker.getByRole('checkbox', { name: /清关费/ })).toBeChecked()
  await expect(picker.getByRole('button', { name: /确\s*认/ })).toBeEnabled()
  expect(writes).toHaveLength(2)
  expect(writes[1].body).toMatchObject({
    servKindId: 1,
    servItemId: 2,
    isCommon: true,
    servTypeIds: [],
    feeItemIds: [19]
  })
})

test('选项管理限定当前应用，支持类别与项目联动', async ({ page }) => {
  const writes = []
  const kind = { id: 9, appsId: 17, kindCode: 'PortType', names: { zh: '口岸类型' }, sortIndex: 1 }
  const item = { id: 11, kindId: 9, itemCode: 'SEA', names: { zh: '海港' }, sortIndex: 1 }
  await page.route('**/base/api/basc/option-**', (route) => {
    const request = route.request()
    const url = new URL(request.url())
    if (request.method() !== 'GET') {
      writes.push(request.postDataJSON())
      return route.fulfill({ json: { code: 0, data: null } })
    }
    expect(url.searchParams.has('appsId')).toBeFalsy()
    const isKind = url.pathname.endsWith('option-kind')
    if (!isKind) expect(url.searchParams.get('kindId')).toBe('9')
    return route.fulfill({ json: { code: 0, data: { items: [isKind ? kind : item], total: 1 } } })
  })
  await page.goto('/basc/option')
  const left = page.getByRole('region', { name: '选项类别' })
  await expect(left.getByText('口岸类型').first()).toBeVisible({ timeout: 25000 })
  await expect(left.getByRole('combobox', { name: '筛选所属应用' })).toHaveCount(0)
  await left.getByRole('button', { name: '编辑' }).first().click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.locator('input[lang=zh]')).toHaveValue('口岸类型')
  await expect(drawer.getByRole('combobox')).toHaveCount(0)
  await drawer.locator('input[lang=zh]').fill('口岸分类')
  await drawer.getByRole('button', { name: /保\s*存/ }).click()
  await expect(left.getByText('口岸分类').first()).toBeVisible()
  expect(writes[0]).not.toHaveProperty('appsId')
  if (page.viewportSize().width < 768) await left.getByRole('button', { name: '查看项目' }).click()
  const right = page.getByRole('region', { name: '选项项目' })
  await expect(right.getByText('海港').first()).toBeVisible()
})

for (const readonly of [false, true]) {
  test('城市站点页签' + (readonly ? '只读权限' : '新增与城市关联'), async ({ page }, testInfo) => {
    const city = { id: 8, countryId: 1, names: { zh: '广州', en: 'Guangzhou' } }
    const country = { id: 1, code2: 'CN', code3: 'CHN', names: { zh: '中国' } }
    const station = { id: 42, cityId: 8, names: { zh: '广州南站' }, sortIndex: 1, isActived: true }
    const reply = (route, data) => route.fulfill({ json: { code: 0, data } })
    await page.route('**/base/api/auth/menus**', (route) =>
      reply(route, [
        {
          id: 1,
          menuName: '城市信息',
          menuUrl: '/basc/city',
          children: [],
          deniedActions: readonly ? ['create', 'edit', 'delete'] : []
        }
      ])
    )
    await page.route('**/base/api/basc/**', (route) =>
      reply(route, {
        items: [route.request().url().includes('/country') ? country : city],
        total: 1
      })
    )
    let body
    await page.route('**/bzss/api/base/city-station**', (route) => {
      if (route.request().method() === 'POST') {
        body = route.request().postDataJSON()
        return reply(route, 43)
      }
      return reply(route, { items: [station], total: 1 })
    })
    await page.goto('/basc/city')
    await expect(page.locator('[data-page="city"]')).toBeVisible({ timeout: 20000 })
    await page.getByRole('tab', { name: '城市站点' }).click()
    await expect(page.locator('[data-page="city"]')).toBeHidden()
    const panel = page.locator('[data-page="city-stations"]')
    await expect(panel.getByText('广州南站', { exact: true })).toBeVisible()
    await expect(panel.getByText('广州 (CN)', { exact: true })).toBeVisible()
    const add = panel.locator('[data-action="create"]')
    if (readonly) {
      await expect(add).toHaveCount(0)
      await expect(panel.getByRole('button', { name: /编辑|删除/ })).toHaveCount(0)
      return
    }
    await page.screenshot({ path: testInfo.outputPath('stations.png') })
    await add.click()
    const drawer = page.getByRole('dialog')
    await drawer.locator('#cityId').click()
    await page.locator('.ant-select-item-option').first().click()
    await drawer.locator('#names_zh').fill('广州东站')
    await drawer.getByRole('button', { name: '保存', exact: true }).click()
    await expect
      .poll(() => body)
      .toMatchObject({ cityId: 8, names: { zh: '广州东站' }, sortIndex: 0, isActived: true })
    await expect(drawer).toBeHidden()
    await expect(panel.getByText('广州东站', { exact: true })).toBeVisible()
  })
}
