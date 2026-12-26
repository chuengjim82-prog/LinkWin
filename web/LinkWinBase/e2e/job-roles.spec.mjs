import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow, success } from './helpers/workspace.mjs'

test('功能角色编辑和新增共用抽屉，保留应用和上级', async ({ context, page }) => {
  const { data } = await installWorkspace(context)
  const roles = data.get('/auth/crud-roles')
  Object.assign(roles[0], {
    names: { zh: '演示角色', en: 'Demo role' },
    isActived: true,
    isSystem: false,
    parentId: 0,
    sortIndex: 1
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await page.getByRole('tab', { name: '演示应用' }).click()
  const drawer = page.locator('.ant-drawer').getByRole('dialog')
  const footer = drawer.locator('.ant-drawer-footer')
  const code = drawer.getByLabel('角色编码')
  const actions = page.getByRole('button', { name: /^(角色成员|编辑|新增子级)$/ })
  await expect(actions).toHaveCount(3)
  const buttons = await actions.evaluateAll((nodes) =>
    nodes.map((node) => ({
      name: node.getAttribute('aria-label'),
      color: node.ownerDocument.defaultView.getComputedStyle(node).color
    }))
  )
  expect(buttons.map((button) => button.name)).toEqual(['角色成员', '编辑', '新增子级'])
  expect(new Set(buttons.map((button) => button.color)).size).toBe(3)
  await page.getByRole('button', { name: '编辑', exact: true }).click()
  await expect(footer).toBeInViewport({ ratio: 1 })
  await expect(footer.getByRole('checkbox')).toHaveCount(0)
  await expect(code).toHaveValue('demo')
  await code.fill('demo.staff')
  await footer.getByRole('button', { name: /保\s*存/ }).click()
  await expect(drawer).toBeHidden()
  await expect
    .poll(() => roles[0])
    .toMatchObject({
      roleCode: 'demo.staff',
      appsId: 1,
      names: { en: 'Demo role' }
    })
  await page.getByRole('button', { name: '新增顶级' }).click()
  await expect(footer.getByRole('checkbox')).toBeVisible()
  await expect(code).toHaveValue('')
  await expect(drawer).toContainText('演示应用')
  await footer.getByRole('button', { name: /取\s*消/ }).click()
  await expect(drawer).toBeHidden()
  await page.getByRole('button', { name: '新增子级' }).click()
  await expect(drawer).toContainText('演示角色')
  await expect(footer).toBeInViewport({ ratio: 1 })
  await noPageOverflow(page)
})

test('一级卡片按菜单勾选、筛选编码和独立滚动', async ({ context, page }) => {
  const { data } = await installWorkspace(context)
  Object.assign(data.get('/auth/crud-roles')[0], {
    names: { zh: '演示角色' },
    isActived: true,
    parentId: 0,
    sortIndex: 1
  })
  const pages = Array.from({ length: 20 }, (_, i) => ({
    id: i + 2,
    parentId: 1,
    name: '菜单' + i,
    featureId: 100 + i * 2
  }))
  const features = pages.flatMap(({ featureId: id, name }) => [
    { id, parentId: 0, code: 'p' + id + '.view', name: name + ' · 查询' },
    { id: id + 1, parentId: id, code: 'p' + id + '.edit', name: name + ' · 编辑' }
  ])
  await page.route('**/auth/crud-roles/1/grants*', (route) =>
    route.fulfill({
      json: success({
        version: 'v',
        isActived: true,
        features,
        menus: [{ id: 1, name: '基础资料', parentId: 0 }, ...pages],
        users: [],
        members: [],
        selected: []
      })
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await page.getByRole('button', { name: '演示角色' }).click()
  const list = page.getByRole('region', { name: '权限列表' })
  const search = page.getByPlaceholder('搜索菜单、功能或编码')
  await expect(list.getByRole('button', { name: /基础资料/ })).toHaveCount(1)
  await expect(search).toBeVisible()
  const y = (await search.boundingBox()).y
  expect(
    await list.evaluate((el) => {
      el.scrollTop = el.scrollHeight
      return el.scrollTop > 0 && el.scrollWidth <= el.clientWidth + 1
    })
  ).toBe(true)
  expect((await search.boundingBox()).y).toBe(y)
  await page.getByRole('dialog').getByRole('button', { name: '全部收起' }).click()
  await expect(list.getByText('菜单0', { exact: true })).toBeHidden()
  await page.getByRole('dialog').getByRole('button', { name: '全部展开' }).click()
  await search.fill('p100.edit')
  await list.getByRole('checkbox', { name: /全选本组/ }).check()
  await search.clear()
  const first = list.getByRole('checkbox', { name: '全选菜单 · 菜单0', exact: true })
  const access = list.getByRole('checkbox', { name: /菜单访问.*p100\.view/ })
  const edit = list.getByRole('checkbox', { name: /p100\.edit/ })
  await expect(access).toBeChecked()
  await expect(first).toBeChecked()
  await expect(page.getByRole('tab', { name: /功能权限.*2\/40/ })).toBeVisible()
  await expect(list.getByRole('checkbox', { name: /全选本组/ })).toHaveJSProperty(
    'indeterminate',
    true
  )
  await access.click()
  await page.getByRole('button', { name: '保留操作权限' }).click()
  await expect(access).not.toBeChecked()
  await expect(edit).toBeChecked()
  await expect(first).toHaveJSProperty('indeterminate', true)
  await access.check()
  await access.click()
  await page.getByRole('button', { name: '同时撤销' }).click()
  await expect(edit).not.toBeChecked()
  await expect(access).not.toBeChecked()
  await noPageOverflow(page)
})

test('按应用分配岗位功能并独立打开成员页签', async ({ context, page }, testInfo) => {
  const { data } = await installWorkspace(context)
  Object.assign(data.get('/auth/crud-roles')[0], {
    names: { zh: '演示角色' },
    isActived: true,
    parentId: 0,
    sortIndex: 1
  })
  let saved
  await page.route('**/auth/crud-roles/1/grants*', async (route) => {
    if (route.request().method() === 'PUT') {
      saved = route.request().postDataJSON()
      return route.fulfill({ json: success(1) })
    }
    return route.fulfill({
      json: success({
        version: 'v1',
        isActived: true,
        features: [{ id: 42, parentId: 0, code: 'company.view', name: '查询公司' }],
        menus: [{ id: 1, parentId: 0, featureId: 42, name: '公司主体' }],
        users: [],
        members: [],
        selected: []
      })
    })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await page.getByRole('tab', { name: '演示应用' }).click()
  await expect(page.getByRole('columnheader', { name: '角色授权' })).toHaveCount(0)
  if (testInfo.project.name === 'desktop') {
    const headers = page.getByRole('columnheader')
    await expect(headers.first()).toHaveText('ID')
    await expect(headers.nth(1)).toHaveText('角色名称')
    await expect(page.getByRole('cell', { name: '演示应用', exact: true })).toBeVisible()
  }
  await page.getByRole('button', { name: '演示角色' }).click()
  await expect(page.getByRole('tab', { name: /功能权限.*0\/1/ })).toBeVisible()
  await page.getByText('未授权', { exact: true }).click()
  const group = page.getByRole('button', { name: /公司主体/ })
  await group.click()
  await expect(page.getByRole('checkbox', { name: /查询公司/ })).toHaveCount(0)
  await group.click()
  await page.getByRole('checkbox', { name: /全选本组/ }).click()
  await expect(page.getByText('当前应用的功能已全部授权')).toBeVisible()
  await page.getByText('已授权', { exact: true }).click()
  await expect(page.getByRole('checkbox', { name: /查询公司/ })).toBeChecked()
  await expect(page.getByRole('tab', { name: /功能权限.*1\/1/ })).toBeVisible()
  await noPageOverflow(page)
  await page.getByRole('button', { name: '核对并保存' }).click()
  await page.getByRole('button', { name: '确认保存' }).click()
  await expect
    .poll(() => saved)
    .toEqual({
      version: 'v1',
      add: [42],
      remove: [],
      members: [],
      removeUsers: []
    })
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await noPageOverflow(page)
  await page.getByRole('button', { name: '角色成员' }).click()
  await expect(page.getByRole('tab', { name: /角色成员/ })).toHaveAttribute('aria-selected', 'true')
})

test('本人所属角色显示只读原因，不能勾选或维护成员', async ({ context, page }) => {
  await installWorkspace(context)
  await page.route('**/auth/crud-roles/1/grants*', (route) =>
    route.fulfill({
      json: success({
        version: 'v1',
        isActived: true,
        readOnlyReason: '不能修改自己所属的角色',
        features: [{ id: 42, parentId: 0, code: 'company.view', name: '查询公司' }],
        menus: [{ id: 1, parentId: 0, featureId: 42, name: '公司主体' }],
        users: [{ id: 7, label: '管理员甲', enabled: true }],
        members: [{ userId: 7, begDate: null, endDate: null }],
        selected: [42]
      })
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await page.getByRole('tab', { name: '演示应用' }).click()
  await page.getByRole('button', { name: '角色成员' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText('不能修改自己所属的角色')).toBeVisible()
  await expect(drawer.getByRole('button', { name: /添加成员|移除/ })).toHaveCount(0)
  await drawer.getByRole('tab', { name: /功能权限/ }).click()
  await expect(drawer.getByRole('checkbox', { name: /查询公司/ })).toBeDisabled()
  await expect(drawer.getByRole('button', { name: '核对并保存' })).toBeDisabled()
})

test('系统管理员成员由应用授权同步，功能仍可勾选', async ({ context, page }) => {
  const { data } = await installWorkspace(context)
  Object.assign(data.get('/auth/crud-roles')[0], {
    roleCode: 'system.admin',
    isSystem: true,
    isActived: true,
    parentId: 0
  })
  await page.route('**/auth/crud-roles/1/grants*', (route) =>
    route.fulfill({
      json: success({
        version: 'v1',
        isActived: true,
        features: [{ id: 42, parentId: 0, code: 'company.view', name: '查询公司' }],
        menus: [{ id: 1, parentId: 0, featureId: 42, name: '公司主体' }],
        users: [{ id: 7, label: '管理员甲', enabled: true }],
        members: [{ userId: 7, begDate: null, endDate: '9999-12-31' }],
        selected: []
      })
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await page.getByRole('tab', { name: '演示应用' }).click()
  await page.getByRole('button', { name: '角色成员' }).click()
  const drawer = page.getByRole('dialog')
  await expect(drawer.getByText(/自动同步/)).toBeVisible()
  await expect(drawer.getByText('管理员甲')).toBeVisible()
  await expect(drawer.getByRole('button', { name: /添加成员|移除/ })).toHaveCount(0)
  await expect(drawer.getByPlaceholder('结束日期')).toBeDisabled()
  await drawer.getByRole('tab', { name: /功能权限/ }).click()
  const item = drawer.getByRole('checkbox', { name: /查询公司/ })
  await item.check()
  await expect(item).toBeChecked()
})
