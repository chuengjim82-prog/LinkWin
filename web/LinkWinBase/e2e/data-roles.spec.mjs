import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow, success } from './helpers/workspace.mjs'

test('数据角色按应用筛选，名称打开范围，钥匙打开成员', async ({ context, page }, info) => {
  const { data } = await installWorkspace(context)
  const apps = data.get('/auth/apps-infos')
  apps.push({ ...apps[0], id: 2, appsCode: 'B', appsName: '业务系统', names: { zh: '业务系统' } })
  const roles = data.get('/auth/data-roles')
  Object.assign(roles[0], {
    names: { zh: '演示数据角色' },
    isActived: true,
    parentId: 0,
    sortIndex: 1
  })
  roles.push({
    ...roles[0],
    id: 2,
    appsId: 2,
    roleCode: 'customer.self',
    roleName: '客户资料 · 本人',
    names: { zh: '客户资料 · 本人' }
  })
  await page.route('**/auth/data-roles/2/grants*', (route) =>
    route.fulfill({
      json: success({
        members: [],
        rules: [{ id: 1, dataInfoId: 1, scopeType: 1, isActived: true, targets: [] }],
        resources: [{ value: 1, label: '客户资料', parentId: 0 }],
        directories: [],
        users: [],
        companies: [],
        departments: [],
        employees: []
      })
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/data-roles')
  const tab = (name) => page.getByRole('tab', { name })
  const button = (name) => page.getByRole('button', { name, exact: true })
  await expect(button('演示数据角色')).toBeVisible()
  await tab('业务系统').click()
  await expect(button('客户资料 · 本人')).toBeVisible()
  await expect(button('演示数据角色')).toHaveCount(0)
  await expect(button('成员与范围')).toHaveCount(0)
  if (info.project.name === 'desktop') {
    await expect(page.getByRole('columnheader').first()).toHaveText('ID')
    await expect(page.getByRole('cell', { name: '业务系统', exact: true })).toBeVisible()
  }
  await noPageOverflow(page)
  await button('客户资料 · 本人').click()
  await expect(tab(/数据范围.*1/)).toHaveAttribute('aria-selected', 'true')
  await expect(button('批量设置范围')).toBeVisible()
  await button('关闭').click()
  await button('角色成员').click()
  await expect(tab(/角色成员.*0/)).toHaveAttribute('aria-selected', 'true')
  await expect(button('添加成员')).toBeVisible()
  await button('关闭').click()
  await button('新增顶级').click()
  await expect(page.getByRole('dialog')).toContainText('业务系统')
  await page.keyboard.press('Escape')
  await tab('全部应用').click()
  await expect(button('演示数据角色')).toBeVisible()
  await expect(button('客户资料 · 本人')).toBeVisible()
})
