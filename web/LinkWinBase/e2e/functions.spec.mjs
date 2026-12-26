import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

test('功能权限只隐藏当前菜单被拒绝的操作', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  const company = menus[0].children.find((m) => m.menuUrl === '/base/company')
  company.deniedActions = ['create', 'delete']
  await loginWorkspace(page)
  await page.goto('/#/base/company')
  await expect(page.getByRole('button', { name: /编辑/ }).first()).toBeVisible()
  await expect(page.locator('button[data-action="create"]')).toHaveCount(0)
  await expect(page.getByRole('button', { name: /删除/ })).toHaveCount(0)
  await page.goto('/#/auth/crud-role-users')
  await page.locator('button[data-action="create"]').first().click()
  const form = page.getByRole('dialog')
  await expect(form.locator('input[type=date]')).toHaveCount(2)
  await noPageOverflow(page)
})

test('功能接口可维护业务动作，功能角色显示多语言名称和启用状态', async ({ context, page }) => {
  const { data } = await installWorkspace(context)
  Object.assign(data.get('/auth/crud-roles')[0], {
    roleName: '运营专员',
    names: { zh: '运营专员' },
    isActived: true,
    parentId: 0,
    sortIndex: 1
  })
  Object.assign(data.get('/auth/crud-items')[0], {
    crudInfoId: 1,
    method: 'PUT',
    action: 'edit',
    apiPath: '/api/base/company/{id}',
    parentId: 0
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-roles')
  await expect(page.getByText('运营专员', { exact: true }).first()).toBeVisible()
  await page.goto('/#/auth/crud-items')
  await expect(page).toHaveURL(/#\/auth\/crud-infos$/)
  await expect(page.getByText('功能接口', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: '编辑接口' }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('业务动作')).toHaveValue('edit')
  await expect(dialog.getByLabel('接口路径')).toHaveValue('/api/base/company/{id}')
  await dialog.getByLabel('业务动作').fill('update')
  await dialog.locator('.ant-btn-primary').click()
  await expect.poll(() => data.get('/auth/crud-items')[0].action).toBe('update')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await page.getByRole('button', { name: '删除接口' }).click()
  await page.getByRole('dialog').locator('.ant-btn-dangerous').click()
  await expect(page.getByRole('button', { name: '编辑接口' })).toHaveCount(0)
  expect(data.get('/auth/crud-infos')).toHaveLength(1)
  await page.getByRole('button', { name: '新增接口' }).click()
  await dialog.getByRole('combobox', { name: '方法' }).click()
  await page.locator('.ant-select-item-option-content').filter({ hasText: /^GET$/ }).click()
  await dialog.getByLabel('业务动作').fill('query')
  await dialog.getByLabel('接口路径').fill('/api/base/example')
  await dialog.locator('.ant-btn-primary').click()
  await expect
    .poll(() => data.get('/auth/crud-items')[0])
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

test('仅有旧接口入口时不显示独立菜单且不授予功能管理权限', async ({ context, page }) => {
  const { menus, calls } = await installWorkspace(context)
  menus[0].children = menus[0].children.filter((m) => m.menuUrl !== '/auth/crud-infos')
  await loginWorkspace(page)
  await expect(page.getByText('功能接口', { exact: true })).toHaveCount(0)
  await page.goto('/#/auth/crud-items')
  await expect(page.getByText('无功能列表访问权限')).toBeVisible()
  expect(
    calls.filter((c) => ['/auth/crud-infos', '/auth/crud-items'].includes(c.path))
  ).toHaveLength(0)
})

test('功能树遵守接口菜单的独立操作限制', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus[0].children.find((m) => m.menuUrl === '/auth/crud-items').deniedActions = [
    'create',
    'update',
    'delete'
  ]
  await loginWorkspace(page)
  await page.goto('/#/auth/crud-infos')
  await expect(page.getByText(/GET\s*\/api\/demo/)).toBeVisible()
  await expect(page.getByRole('button', { name: /新增接口|编辑接口|删除接口/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: '新增顶级' })).toBeEnabled()
})
