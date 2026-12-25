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
  await page.getByRole('button', { name: /编辑/ }).first().click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByLabel('业务动作')).toHaveValue('edit')
  await expect(dialog.getByLabel('接口路径')).toHaveValue('/api/base/company/{id}')
  await noPageOverflow(page)
})
