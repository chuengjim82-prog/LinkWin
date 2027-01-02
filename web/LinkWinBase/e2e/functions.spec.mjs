import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow, success } from './helpers/workspace.mjs'

test('功能列表按应用筛选功能和接口，支持关键字、重置和新增默认应用', async ({
  context,
  page
}, testInfo) => {
  const { data } = await installWorkspace(context)
  data.set('/auth/apps-info', [
    { id: 1, appsCode: 'BASE', appsName: '管理后台' },
    { id: 2, appsCode: 'BZSS', appsName: '业务系统' },
    { id: 3, appsCode: 'FINS', appsName: '财务系统' }
  ])
  const features = data.get('/auth/crud-info')
  features.push({
    ...features[0],
    id: 2,
    appsId: 2,
    dataInfoId: 0,
    crudName: '订单管理',
    names: { zh: '订单管理' },
    crudCode: 'orders'
  })
  const endpoints = data.get('/auth/crud-item')
  endpoints.push({ ...endpoints[0], id: 2, crudInfoId: 2, apiPath: '/api/orders' })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-info')
  const all = page.getByRole('tab', { name: '全部应用' })
  const app = page.getByRole('tab', { name: '业务系统' })
  const demo = page.getByText('演示功能', { exact: true })
  const demoApi = page.getByText(/GET\s*\/api\/demo/)
  const orders = page.getByText('订单管理', { exact: true })
  const ordersApi = page.getByText(/GET\s*\/api\/orders/)
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(demoApi).toBeVisible()
  await expect(ordersApi).toBeVisible()
  await page.getByRole('tab', { name: '财务系统' }).click()
  await expect(demo).toBeHidden()
  await expect(orders).toBeHidden()
  await app.click()
  await expect(demo).toBeHidden()
  await expect(demoApi).toBeHidden()
  await expect(orders).toBeVisible()
  await expect(ordersApi).toBeVisible()
  await noPageOverflow(page)
  await expect(page.getByText('登录成功', { exact: true })).toBeHidden()
  await page.screenshot({ path: testInfo.outputPath('feature-app-tabs.png') })
  await page.getByRole('button', { name: '新增顶级' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('业务系统（2）')
  await page.keyboard.press('Escape')
  await expect(dialog).toBeHidden()
  const keyword = page.getByRole('textbox', { name: '关键字' })
  await keyword.fill('/api/demo')
  await page.getByRole('button', { name: '查询', exact: true }).click()
  await expect(app).toHaveAttribute('aria-selected', 'true')
  await expect(orders).toBeHidden()
  await expect(demoApi).toBeHidden()
  await page.getByRole('tab', { name: '管理后台' }).click()
  await expect(demo).toBeVisible()
  await expect(demoApi).toBeVisible()
  await expect(keyword).toHaveValue('/api/demo')
  await page.getByRole('button', { name: '重置', exact: true }).click()
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(keyword).toHaveValue('')
  await expect(ordersApi).toBeVisible()
})

test('权限检查仅查询，支持筛选、重新检查和清单缺失提示', async ({ context, page }) => {
  await installWorkspace(context)
  const requests = []
  await page.route('**/auth/crud-info/check*', (route) => {
    requests.push(route.request().method())
    return route.fulfill({
      json: success({
        apps: ['BASE', 'BZSS'],
        issues: [
          { app: 'BASE', kind: 'duplicate', target: 'GET /api/basc/company' },
          { app: 'BZSS', kind: 'unavailable', target: 'Bzss' }
        ]
      })
    })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-info')
  await page.getByRole('button', { name: '权限检查' }).click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByText(/接口检查未完成/)).toBeVisible()
  await expect(panel.getByText('GET /api/basc/company')).toBeVisible()
  await panel.getByPlaceholder(/搜索路径/).fill('bzss')
  await expect(panel.getByText('GET /api/basc/company')).toHaveCount(0)
  await panel.getByRole('button', { name: '重新检查' }).click()
  await expect.poll(() => requests).toEqual(['GET', 'GET'])
  await noPageOverflow(page)
})

test('功能权限只隐藏当前菜单被拒绝的操作', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  const company = menus[0].children.find((m) => m.menuUrl === '/basc/company')
  company.deniedActions = ['create', 'delete']
  await loginWorkspace(page)
  await page.goto('/#/basc/company')
  await expect(page.getByRole('button', { name: /编辑/ }).first()).toBeVisible()
  await expect(page.locator('button[data-action="create"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /删除/ })).toHaveCount(0)
  for (const name of ['角色功能', '角色用户']) {
    await expect(page.getByRole('menuitem', { name, exact: true })).toHaveCount(0)
  }
  await noPageOverflow(page)
})

test('功能接口可维护业务动作，功能角色显示多语言名称和启用状态', async ({ context, page }) => {
  const { data } = await installWorkspace(context)
  Object.assign(data.get('/auth/crud-role')[0], {
    roleName: '运营专员',
    names: { zh: '运营专员' },
    isActived: true,
    parentId: 0,
    sortIndex: 1
  })
  Object.assign(data.get('/auth/crud-item')[0], {
    crudInfoId: 1,
    method: 'PUT',
    action: 'edit',
    apiPath: '/api/basc/company/{id}',
    parentId: 0
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-role')
  await expect(page.getByText('运营专员', { exact: true }).first()).toBeVisible()
  await page.goto('/#/auth/crud-item')
  await expect(page).toHaveURL(/#\/auth\/crud-info$/)
  await expect(page.getByText('功能接口', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '编辑接口' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('业务动作')).toHaveValue('edit')
  await expect(dialog.getByLabel('接口路径')).toHaveValue('/api/basc/company/{id}')
  await dialog.getByLabel('业务动作').fill('update')
  await dialog.locator('.ant-btn-primary').click()
  await expect.poll(() => data.get('/auth/crud-item')[0].action).toBe('update')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '删除接口' }).click()
  await page.getByRole('dialog').locator('.ant-btn-dangerous').click()
  await expect(page.getByRole('button', { name: '编辑接口' })).toHaveCount(0)
  expect(data.get('/auth/crud-info')).toHaveLength(1)
  await page.getByRole('button', { name: '新增接口' }).click()
  await dialog.getByRole('combobox', { name: '方法' }).click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: /^GET$/ }).click()
  await dialog.getByLabel('业务动作').fill('query')
  await dialog.getByLabel('接口路径').fill('/api/base/example')
  await dialog.locator('.ant-btn-primary').click()
  await expect
    .poll(() => data.get('/auth/crud-item')[0])
    .toMatchObject({
      crudInfoId: 1,
      parentId: 0,
      method: 'GET',
      action: 'query',
      apiPath: '/api/base/example'
    })
  await expect(page.getByRole('button', { name: '编辑接口' })).toBeVisible()
  await noPageOverflow(page)
})

test('无功能列表权限时不能通过旧接口地址进入', async ({ context, page }) => {
  const { menus, calls } = await installWorkspace(context)
  menus[0].children = menus[0].children.filter((m) => m.menuUrl !== '/auth/crud-info')
  await loginWorkspace(page)
  await expect(page.getByText('功能接口', { exact: true })).toHaveCount(0)
  await page.goto('/#/auth/crud-item')
  await expect(page.getByText('无功能列表访问权限')).toBeVisible()
  expect(calls.filter((c) => ['/auth/crud-info', '/auth/crud-item'].includes(c.path))).toHaveLength(
    0
  )
})

test('功能和接口共用功能列表的操作限制', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus[0].children.find((m) => m.menuUrl === '/auth/crud-info').deniedActions = [
    'create',
    'edit',
    'update',
    'delete'
  ]
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-info')
  await expect(page.getByText(/GET\s*\/api\/demo/)).toBeVisible()
  await expect(page.getByRole('button', { name: /新增接口|编辑接口|删除接口/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '新增顶级' })).toHaveCount(0)
})

for (const langCode of ['en', 'ar']) {
  test('权限检查翻译、长路径和布局 ' + langCode, async ({ context, page }) => {
    const ar = langCode === 'ar'
    await installWorkspace(context, {
      language: ar ? 3 : 2,
      langCode,
      langName: ar ? 'العربية' : 'English',
      isFromRtl: ar
    })
    const path = 'GET /api/' + 'long-endpoint-'.repeat(18)
    await page.route('**/auth/crud-info/check*', (route) =>
      route.fulfill({
        json: success({
          apps: ['FMIS', 'BASE'],
          issues: [
            { app: 'FMIS', kind: 'duplicate', target: path },
            { app: 'BASE', kind: 'unavailable', target: 'Base' }
          ]
        })
      })
    )
    await loginWorkspace(page)
    await page.goto('/#/auth/crud-info')
    await page.getByRole('button', { name: ar ? 'فحص الصلاحيات' : 'Permission check' }).click()
    const panel = page.getByRole('dialog')
    await expect(panel).toHaveCSS('direction', ar ? 'rtl' : 'ltr')
    await expect(panel.getByText(path)).toBeVisible()
    await expect(panel).toContainText(ar ? 'النظام المالي' : 'Finance System')
    await panel
      .getByPlaceholder(ar ? /ابحث عن مسار/ : /Search paths/)
      .fill(ar ? 'ربط مكرر' : 'Duplicate mapping')
    await expect(panel.getByText(path)).toBeVisible()
    await expect(panel.getByText('Base', { exact: true })).toBeHidden()
    await expect
      .poll(() =>
        panel.evaluate(
          (el) =>
            el.scrollWidth <= el.clientWidth + 1 &&
            [...el.querySelectorAll('.ant-drawer-body,section,code')].every(
              (x) => x.scrollWidth <= x.clientWidth + 1
            )
        )
      )
      .toBe(true)
    await noPageOverflow(page)
  })
}
