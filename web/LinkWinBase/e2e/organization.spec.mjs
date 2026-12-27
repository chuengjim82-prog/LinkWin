import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

test('部门筛选与任职维护，失败保留输入', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus.push({
    id: 501,
    parentId: 0,
    menuName: '组织架构',
    menuUrl: '',
    menuIcon: '',
    children: ['department', 'employee'].map((path, index) => ({
      id: 502 + index,
      parentId: 501,
      menuName: index ? '员工管理' : '组织部门',
      menuUrl: '/auth/' + path,
      menuIcon: '',
      children: []
    }))
  })
  const departments = ['总部', '销售部'].map((displayName, i) => ({
    id: i + 1,
    parentId: i,
    deptCode: 'D' + i,
    displayName,
    names: { zh: displayName },
    directorId: 0,
    deptType: 7,
    sortIndex: 0,
    isActived: true,
    version: '1'
  }))
  const employee = {
    id: 1,
    empCode: 'E001',
    empName: '测试员工',
    nameEn: '',
    email: '',
    phone: '',
    empStatus: 1,
    authUserId: 0,
    companyId: 7,
    version: '2',
    assignments: [
      {
        id: 9,
        deptId: 2,
        empType: 1,
        isActived: true,
        isPrimary: true,
        sortIndex: 0,
        effective: true,
        begDate: '2026-01-01T00:00:00',
        endDate: null
      }
    ]
  }
  const writes = []
  await context.route(
    /\/api\/auth\/(?:organization|department|employee)(?:[/?]|$)/,
    async (route) => {
      const request = route.request()
      if (request.method() === 'GET')
        return route.fulfill({
          json: {
            code: 0,
            data: {
              departments,
              employees: [employee],
              users: [{ value: 2, label: 'user02（2）' }],
              companies: [
                { value: 7, label: '深圳公司' },
                { value: 8, label: '广州公司' }
              ]
            }
          }
        })
      writes.push(request.postDataJSON())
      if (writes.length === 1)
        return route.fulfill({ json: { code: 400, message: '请检查任职信息' } })
      Object.assign(employee, writes.at(-1))
      employee.assignments[0].effective = true
      return route.fulfill({ json: { code: 0, data: 1 } })
    }
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/department')
  await expect(page.getByText('测试员工', { exact: true }).first()).toBeVisible()
  await noPageOverflow(page)
  await page.screenshot({ path: test.info().outputPath('departments.png') })
  await page.getByText('含下级').click()
  await expect(page.getByText('测试员工', { exact: true })).toHaveCount(0)
  await page.locator('.ant-tree').getByText('销售部').click()
  await page.getByText('编辑任职', { exact: true }).first().click()
  await page.locator('#org-editor').getByText('深圳公司', { exact: true }).click()
  await page.locator('.ant-select-item-option').getByText('广州公司', { exact: true }).click()
  await page.getByRole('textbox', { name: '员工姓名' }).fill('更新姓名')
  await page.getByRole('combobox', { name: '关联用户' }).click()
  await page.locator('.ant-select-item-option').getByText('user02（2）').click()
  const save = page.locator('button[form="org-editor"]')
  await page.screenshot({ path: test.info().outputPath('employee.png') })
  await save.click()
  await expect(page.getByRole('textbox', { name: '员工姓名' })).toHaveValue('更新姓名')
  await expect.poll(() => writes.length).toBe(1)
  await save.click()
  await expect(page.getByText('更新姓名', { exact: true }).first()).toBeVisible()
  expect(writes[1]).toMatchObject({
    version: '2',
    companyId: 8,
    authUserId: 2,
    assignments: [{ id: 9, deptId: 2, begDate: '2026-01-01', endDate: null }]
  })
  await page.goto('/#/auth/employee')
  await expect(page.getByText('更新姓名', { exact: true }).first()).toBeVisible()
  await expect(page.getByText('广州公司', { exact: true }).first()).toBeVisible()
  await noPageOverflow(page)
})

test('空组织新增多语言根部门', async ({ context, page }) => {
  await installWorkspace(context)
  const departments = []
  await context.route(
    /\/api\/auth\/(?:organization|department|employee)(?:[/?]|$)/,
    async (route) => {
      const request = route.request()
      if (request.method() === 'GET')
        return route.fulfill({
          json: { code: 0, data: { departments, employees: [], users: [], companies: [] } }
        })
      const body = request.postDataJSON()
      departments.push({ ...body, id: 4, version: '5', displayName: body.names.zh })
      return route.fulfill({ json: { code: 0, data: 4 } })
    }
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/department')
  await page.getByRole('button', { name: /新增根节点/ }).click()
  await expect(page.locator('#org-editor').getByText('法人公司')).toHaveCount(0)
  await page.getByRole('textbox', { name: '部门编码' }).fill('HQ')
  await page.locator('#org-editor input[lang="zh"]').fill('测试总部')
  await page.locator('button[form="org-editor"]').click()
  await expect(page.getByRole('heading', { name: /测试总部/ })).toBeVisible()
  expect(departments[0]).not.toHaveProperty('companyId')
  expect(departments[0]).toMatchObject({
    deptCode: 'HQ',
    parentId: 0,
    names: { zh: '测试总部' }
  })
  await noPageOverflow(page)
})
