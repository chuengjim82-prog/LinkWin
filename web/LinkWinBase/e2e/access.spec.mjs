import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

test('应用管理员维护普通访问，在线会话单独注销', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus.push({
    id: 700,
    parentId: 0,
    menuName: '在线用户',
    menuUrl: '/auth/sessions',
    menuIcon: '',
    children: []
  })
  const member = {
    id: 2,
    userName: 'tester2',
    nickName: '用户乙',
    granted: false,
    isAdmin: false,
    editable: true,
    isActived: true
  }
  const session = {
    ...member,
    id: '9223372036854775100',
    current: false,
    loginTime: '2026-12-24T02:00:00Z',
    lastActiveTime: '2026-12-24T02:01:00Z',
    expireTime: '2026-12-31T02:00:00Z'
  }
  let saved, ended
  await context.route('**/api/auth/access/**', (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.split('/access/')[1]
    if (req.method() === 'PUT') saved = { path, ...req.postDataJSON() }
    if (req.method() === 'DELETE') ended = path
    const data =
      path === 'apps'
        ? [{ id: 9, name: '业务系统', canDelegate: false }]
        : path === 'apps/9'
          ? [member]
          : path === 'sessions'
            ? [
                { ...session, id: '1', current: true, userName: 'self' },
                ...(ended ? [] : [session])
              ]
            : null
    return route.fulfill({ json: { code: 0, data } })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/apps-users')
  await page
    .getByRole('button', { name: /^授\s*权$/ })
    .first()
    .click()
  const modal = page.getByRole('dialog')
  await expect(modal.getByText('应用管理员')).toHaveCount(0)
  await modal.locator('input[type=date]').first().fill('2026-12-25')
  await modal.locator('input[type=date]').last().fill('2026-12-24')
  const ok = modal.locator('.ant-btn-primary')
  await ok.click()
  await expect(page.getByText('结束日期不能早于开始日期')).toBeVisible()
  expect(saved).toBeUndefined()
  await modal.locator('input[type=date]').last().fill('2026-12-25')
  await ok.click()
  await expect
    .poll(() => saved)
    .toEqual({
      path: 'apps/9/users/2',
      granted: true,
      isAdmin: false,
      begDate: '2026-12-25',
      endDate: '2026-12-25'
    })
  await expect(modal).toHaveCount(0)
  await noPageOverflow(page)
  await page.goto('/#/auth/sessions')
  await expect(page.getByText('当前会话').first()).toBeVisible()
  await page.getByText('强制下线').first().click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect.poll(() => ended).toBe('sessions/' + session.id)
  await expect(page.getByText('强制下线')).toHaveCount(0)
  await noPageOverflow(page)
})

test('员工创建账号时预填工号与员工资料', async ({ context, page }) => {
  await installWorkspace(context)
  await context.route('**/api/auth/organization**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: {
          employees: [
            {
              id: 12,
              empName: '员工甲',
              empCode: 'E012',
              email: 'employee@example.com',
              authUserId: 0,
              empStatus: 1,
              phone: ''
            }
          ],
          departments: [],
          users: [],
          companies: []
        }
      }
    })
  )
  await loginWorkspace(page)
  await page.goto('/#/auth/users?employee=12')
  await expect(page.locator('input[value="E012"]')).toBeVisible()
  await expect(page.locator('input[value="employee@example.com"]')).toBeVisible()
  await noPageOverflow(page)
})
