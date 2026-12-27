import { test, expect } from './helpers/browser.mjs'
import { installWorkspace, loginWorkspace, noPageOverflow } from './helpers/workspace.mjs'

test('应用管理员维护普通访问，在线会话单独注销', async ({ context, page }) => {
  const { menus } = await installWorkspace(context)
  menus.push({
    id: 700,
    parentId: 0,
    menuName: '在线用户',
    menuUrl: '/auth/session',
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
  const accounts = [member, { ...member, id: 3, userName: 'tester3', nickName: '用户丙' }]
  await context.route(/\/api\/auth\/(app-access|session)(?:\/|$)/, (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.split('/auth/')[1]
    if (req.method() === 'PUT') {
      saved = { path, ...req.postDataJSON() }
      for (const account of accounts) {
        if (saved.userIds.includes(account.id)) account.granted = saved.granted
      }
    }
    if (req.method() === 'DELETE') ended = path
    const data =
      path === 'app-access'
        ? [{ id: 9, name: '业务系统', canDelegate: false }]
        : path === 'app-access/9'
          ? accounts
          : path === 'session'
            ? [
                { ...session, id: '1', current: true, userName: 'self' },
                ...(ended ? [] : [session])
              ]
            : null
    return route.fulfill({ json: { code: 0, data } })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/app-access')
  await page.getByRole('button', { name: '新增授权', exact: true }).click()
  const modal = page.getByRole('dialog')
  const today = await page.evaluate(() => new Date().toLocaleDateString('sv-SE'))
  await expect(modal.locator('input[type=date]').first()).toHaveValue(today)
  await expect(modal.locator('input[type=date]').last()).toHaveValue('9999-12-31')
  const search = modal.getByPlaceholder('登录账号或昵称')
  const all = modal.getByRole('checkbox', { name: '全选当前结果' })
  await all.check()
  await modal.getByRole('button', { name: /清\s*空/ }).click()
  await expect(modal.locator('.ant-btn-primary')).toBeDisabled()
  await modal.getByRole('checkbox', { name: 'tester2' }).check()
  await search.fill('用户丙')
  await expect(modal.getByRole('checkbox', { name: 'tester2' })).toHaveCount(0)
  await all.check()
  await expect(modal.getByText('已选 2 项')).toBeVisible()
  await search.clear()
  await expect(all).toBeChecked()
  await expect(modal.getByRole('combobox')).toHaveCount(0)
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
      path: 'app-access/9/users',
      userIds: [2, 3],
      granted: true,
      isAdmin: false,
      begDate: '2026-12-25',
      endDate: '2026-12-25'
    })
  await expect(modal).toHaveCount(0)
  if (page.viewportSize().width >= 768) {
    const headers = page.locator('thead th')
    await expect(headers.first().getByRole('checkbox', { name: '全选本页' })).toBeVisible()
    await expect(headers.nth(1)).toHaveText('ID')
    const row = page.locator('tbody tr').filter({ hasText: 'tester2' })
    await expect(row.locator('td').first().getByRole('checkbox')).toBeVisible()
    await expect(row.locator('td').nth(1)).toHaveText('2')
  }
  const remove = page.getByRole('button', { name: '撤销授权', exact: true })
  await expect(remove).toHaveCount(2)
  await remove.first().click()
  await expect(modal.getByText(/账号本身将保留/)).toBeVisible()
  await modal.locator('.ant-modal-close').click()
  expect(saved.granted).toBe(true)
  await page.getByRole('checkbox', { name: /全选本页/ }).check()
  await page.getByRole('button', { name: /批量撤销/ }).click()
  await modal.locator('.ant-btn-primary').click()
  await expect.poll(() => saved.granted).toBe(false)
  expect(saved.userIds).toEqual([2, 3])
  await expect(remove).toHaveCount(0)
  await noPageOverflow(page)
  await page.goto('/#/auth/session')
  await expect(page.getByText('当前会话').first()).toBeVisible()
  await page.getByText('强制下线').first().click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect.poll(() => ended).toBe('session/' + session.id)
  await expect(page.getByText('强制下线')).toHaveCount(0)
  await noPageOverflow(page)
})

test('应用授权卡片分页、全选本页及筛选重置', async ({ context, page }) => {
  await installWorkspace(context)
  const users = Array.from({ length: 45 }, (_, i) => ({
    id: i + 1,
    userName: 'account' + (i + 1),
    nickName: '',
    granted: true,
    editable: true,
    isActived: true
  }))
  await context.route(/\/api\/auth\/(app-access|session)(?:\/|$)/, async (route) => {
    const apps = route.request().url().endsWith('/app-access')
    await route.fulfill({ json: { code: 0, data: apps ? [{ id: 1, name: '应用甲' }] : users } })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/app-access')
  if (page.viewportSize().width >= 768) {
    await expect(page.locator('.ant-pagination')).toBeVisible()
    await page.locator('.ant-pagination-item-2').click()
    await expect(page.getByText('account21', { exact: true })).toBeVisible()
    return
  }
  const cards = page.getByRole('article')
  await expect(cards).toHaveCount(20)
  const pagination = page.locator('.ant-pagination')
  await expect(pagination).toBeVisible()
  const viewport = cards.first().locator('../..')
  const search = page.getByPlaceholder('搜索登录账号或昵称')
  await page.getByRole('checkbox', { name: '全选本页' }).check()
  await viewport.evaluate((el) => {
    el.scrollTop = el.scrollHeight
  })
  await pagination.locator('.ant-pagination-next').click()
  await expect(cards.first()).toContainText('account21')
  await expect(cards).toHaveCount(20)
  await expect.poll(() => viewport.evaluate((el) => el.scrollTop)).toBe(0)
  await expect(page.getByRole('button', { name: /批量撤销/ })).toContainText('(20)')
  await expect(cards.first().getByRole('checkbox')).not.toBeChecked()
  await pagination.locator('.ant-pagination-next').click()
  await expect(cards).toHaveCount(5)
  await search.fill('account1')
  await search.press('Enter')
  await expect(cards).toHaveCount(11)
  await search.clear()
  await search.press('Enter')
  await expect(cards).toHaveCount(20)
  await pagination.locator('.ant-pagination-next').click()
  await expect(cards.first()).toContainText('account21')
  await page.getByRole('tab', { name: '应用甲' }).click()
  await expect(cards.first()).toContainText('account1')
  await noPageOverflow(page)
})

test('全部应用按应用和账号勾选并分组撤销', async ({ context, page }, testInfo) => {
  const { menus } = await installWorkspace(context)
  menus[0].children.push({
    id: 700,
    parentId: menus[0].id,
    menuName: '应用授权',
    menuUrl: '/auth/app-access',
    menuIcon: 'ApiOutlined',
    children: []
  })
  const apps = [
    { id: 1, name: '应用甲' },
    { id: 2, name: '应用乙' }
  ]
  const writes = []
  await context.route(/\/api\/auth\/(app-access|session)(?:\/|$)/, (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.split('/auth/')[1]
    if (req.method() === 'PUT') {
      writes.push({ path, ...req.postDataJSON() })
      return route.fulfill({ json: { code: 0, data: null } })
    }
    const member = {
      id: 5,
      userName: 'member5',
      nickName: '成员五',
      editable: true,
      granted: !writes.some((w) => w.path === path + '/users'),
      isActived: true,
      isAdmin: false
    }
    const data =
      path === 'app-access'
        ? apps
        : [member, { ...member, id: 6, userName: 'locked', editable: false, granted: true }]
    return route.fulfill({ json: { code: 0, data } })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/app-access')
  const select = (name) => page.getByRole('checkbox', { name })
  const batch = page.getByRole('button', { name: /批量撤销/ })
  await expect(batch).toBeDisabled()
  const activeTab = page.getByRole('tab', { name: '全部应用', selected: true })
  const addButton = page.getByRole('button', { name: '新增授权', exact: true })
  await expect(activeTab).toHaveCSS('color', 'rgb(70, 115, 232)')
  await expect(page.locator('main .ant-tabs-ink-bar')).toHaveCSS('border-radius', '3px')
  await expect(addButton).toHaveCSS('background-color', 'rgb(70, 115, 232)')
  await expect(addButton).toHaveCSS('border-radius', '10px')
  await page.screenshot({ path: testInfo.outputPath('access-theme.png') })
  await page.emulateMedia({ colorScheme: 'dark' })
  // 页签沿用 Ant Design 深色算法生成的色阶，主按钮使用原色。
  await expect(activeTab).toHaveCSS('color', 'rgb(158, 177, 153)')
  await expect(addButton).toHaveCSS('background-color', 'rgb(182, 205, 177)')
  await expect(addButton).toHaveCSS('color', 'rgb(27, 53, 40)')
  await expect(addButton).toHaveCSS('border-radius', '10px')
  await expect(batch).toHaveCSS('border-color', 'rgb(52, 70, 59)')
  await expect(batch).toHaveCSS('color', 'rgb(150, 169, 155)')
  const removeIcon = page.locator('main button:not(:disabled) .anticon-delete').first()
  await expect(removeIcon).toHaveCSS('color', 'rgb(255, 120, 117)')
  await expect(page.locator('main button:disabled .anticon-delete').first()).not.toHaveCSS(
    'color',
    'rgb(255, 120, 117)'
  )
  const searchField = page.locator('main form .ant-input-affix-wrapper')
  await searchField.locator('input').focus()
  await expect(searchField).toHaveCSS('box-shadow', 'rgba(182, 205, 177, 0.2) 0px 0px 0px 3px')
  if (page.viewportSize().width >= 768) {
    await expect(page.locator('aside')).toHaveCSS('background-color', 'rgb(30, 44, 37)')
    await expect(page.getByRole('columnheader').first()).toHaveCSS(
      'background-color',
      'rgb(36, 55, 44)'
    )
    const row = page.locator('main tr[data-row-key]').first()
    await row.hover()
    await expect(row.locator('td').first()).toHaveCSS('background-color', 'rgb(45, 68, 59)')
  }
  await page.screenshot({ path: testInfo.outputPath('access-dark.png') })
  await page.emulateMedia({ colorScheme: 'light' })
  await expect(addButton).toHaveCSS('background-color', 'rgb(70, 115, 232)')
  await select('应用甲 · member5').check()
  if (page.viewportSize().width < 768) {
    const original = page.viewportSize()
    const card = page.getByRole('article').filter({ has: select('应用甲 · member5') })
    for (const size of [original, { width: 508, height: 1221 }]) {
      await page.setViewportSize(size)
      await noPageOverflow(page)
      const panel = await page.getByRole('region', { name: '应用授权管理' }).boundingBox()
      expect(panel.x).toBe(0)
      expect(panel.width).toBe(size.width)
      const edit = await card.getByRole('button', { name: '编辑授权' }).boundingBox()
      const remove = await card.getByRole('button', { name: '撤销授权' }).boundingBox()
      const checkbox = await card.getByRole('checkbox').boundingBox()
      const selectAll = await select('全选本页').boundingBox()
      const add = await page.getByRole('button', { name: '新增授权', exact: true }).boundingBox()
      expect(selectAll.x).toBe(checkbox.x)
      expect(add.x + add.width).toBeCloseTo(size.width - 12, 0)
      expect(Math.abs(selectAll.y + selectAll.height / 2 - (add.y + add.height / 2))).toBeLessThan(
        3
      )
      expect(edit.y).toBe(remove.y)
      expect(Math.abs(checkbox.y + checkbox.height / 2 - (edit.y + edit.height / 2))).toBeLessThan(
        3
      )
      await expect(card.getByText('不限', { exact: true })).toBeVisible()
    }
    await page.setViewportSize(original)
  }
  await expect(select('应用乙 · member5')).not.toBeChecked()
  await expect(select('应用乙 · locked')).toBeDisabled()
  await select(/全选本页/).check()
  await expect(batch).toContainText('(2)')
  await batch.click()
  const dialog = page.getByRole('dialog')
  await expect(dialog).toContainText('应用甲 · member5')
  await expect(dialog).toContainText('应用乙 · member5')
  expect(writes).toHaveLength(0)
  await dialog.locator('.ant-btn-primary').click()
  await expect(dialog).toHaveCount(0)
  expect(writes).toEqual(
    apps.map((app) => ({
      path: 'app-access/' + app.id + '/users',
      userIds: [5],
      granted: false,
      isAdmin: false,
      begDate: null,
      endDate: null
    }))
  )
  await expect(select(/全选本页/)).toBeDisabled()
  await expect(batch).toBeDisabled()
  await noPageOverflow(page)
})

test('应用授权空列表引导和单独撤销', async ({ context, page }) => {
  if (page.viewportSize().width >= 768) await page.setViewportSize({ width: 866, height: 1221 })
  await installWorkspace(context)
  const account = {
    id: 5,
    userName: 'member5',
    nickName: '成员五',
    editable: true,
    granted: true,
    isActived: true,
    isAdmin: false,
    begDate: '2026-12-25',
    endDate: '9999-12-31'
  }
  const writes = []
  await context.route(/\/api\/auth\/(app-access|session)(?:\/|$)/, (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname.split('/auth/')[1]
    if (req.method() === 'PUT') {
      writes.push(req.postDataJSON())
      account.granted = false
      return route.fulfill({ json: { code: 0, data: null } })
    }
    const data =
      path === 'app-access'
        ? [
            { id: 1, name: '应用甲', canDelegate: true },
            { id: 2, name: '应用乙', canDelegate: true }
          ]
        : path === 'app-access/1'
          ? []
          : [account]
    return route.fulfill({ json: { code: 0, data } })
  })
  await loginWorkspace(page)
  await page.goto('/#/auth/app-access')
  const allApps = page.getByRole('tab', { name: '全部应用' })
  await expect(allApps).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText(/member5/)).toBeVisible()
  await expect(page.getByText('2026-12-25 至 长期有效')).toBeVisible()
  await page.getByRole('button', { name: '编辑授权' }).click()
  await expect(page.getByRole('dialog').locator('input[type=date]').last()).toHaveValue(
    '9999-12-31'
  )
  await expect(page.getByRole('dialog')).toContainText('应用乙 · member5')
  await page.getByRole('dialog').locator('.ant-modal-close').click()
  await page.getByRole('button', { name: '新增授权', exact: true }).click()
  await page.getByRole('menuitem', { name: '应用甲' }).click()
  await expect(page.getByRole('dialog')).toContainText('新增授权 · 应用甲')
  await page
    .getByRole('dialog')
    .getByRole('button', { name: /取\s*消/ })
    .click()
  await page.getByRole('tab', { name: '应用甲' }).click()
  await expect(page.getByText(/暂无普通账号/)).toBeVisible()
  if (page.viewportSize().width >= 768) {
    const search = await page.getByPlaceholder('搜索登录账号或昵称').boundingBox()
    for (const name of ['新增授权', '批量撤销']) {
      const button = await page.getByRole('button', { name }).boundingBox()
      expect(Math.abs(button.y + button.height / 2 - (search.y + search.height / 2))).toBeLessThan(
        2
      )
    }
  }
  const help = page.getByRole('button', { name: '授权说明' })
  const touchSize = page.viewportSize().width < 768 ? '44px' : '40px'
  await expect(help).toHaveCSS('width', touchSize)
  await expect(help).toHaveCSS('height', touchSize)
  const icon = help.locator('.anticon')
  await expect(icon).toHaveCSS('width', '24px')
  await expect(icon).toHaveCSS('height', '24px')
  await expect(icon).toHaveCSS('border-radius', '50%')
  await expect(icon.locator('svg')).toHaveCSS('width', '16px')
  const policy = page.getByText(/超级管理员默认拥有全部应用/)
  await expect(policy).toBeHidden()
  if (page.viewportSize().width < 768) await help.tap()
  else await help.focus()
  await expect(policy).toBeVisible()
  await page.getByText(/暂无普通账号/).click()
  await expect(policy).toBeHidden()
  await noPageOverflow(page)
  await page.getByRole('button', { name: '新增授权', exact: true }).click()
  const modal = page.getByRole('dialog')
  await expect(modal.locator('.ant-btn-primary')).toBeDisabled()
  await modal.getByRole('button', { name: /取\s*消/ }).click()
  const first = page.getByRole('tab', { name: '应用甲' })
  const second = page.getByRole('tab', { name: '应用乙' })
  await expect(first).toHaveAttribute('aria-selected', 'true')
  await second.click()
  await expect(second).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('checkbox', { name: /全选本页/ }).check()
  await first.click()
  await expect(page.getByText(/暂无普通账号/)).toBeVisible()
  await second.click()
  await expect(page.getByRole('button', { name: /批量撤销/ })).toBeDisabled()
  await page.getByRole('button', { name: '撤销授权' }).click()
  await expect(modal.getByText(/member5/)).toBeVisible()
  expect(writes).toHaveLength(0)
  await modal.locator('.ant-btn-primary').click()
  await expect(page.getByText(/暂无授权，/)).toBeVisible()
  expect(writes).toEqual([
    { userIds: [5], granted: false, isAdmin: false, begDate: null, endDate: null }
  ])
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
  await page.goto('/#/auth/user?employee=12')
  await expect(page.locator('input[value="E012"]')).toBeVisible()
  await expect(page.locator('input[value="employee@example.com"]')).toBeVisible()
  await noPageOverflow(page)
})
