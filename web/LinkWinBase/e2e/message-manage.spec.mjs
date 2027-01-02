import { test, expect } from '@playwright/test'

test('消息管理查询原始收件人、预览公告和定向通知', async ({ page }) => {
  const sent = []
  const row = {
    id: 34,
    appsId: 0,
    title: '订单处理提醒',
    content: '请核对订单',
    msgCode: 'Demo',
    priorityi: 1,
    msgTypei: 3,
    createTime: '2026-10-01T01:00:00Z',
    beginAt: '2026-10-01T01:00:00Z',
    recipients: 2,
    readCount: 1,
    handledCount: 0
  }
  await page.route('**/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
    if (!path.startsWith('/api/') && !path.startsWith('/base/api/')) return route.continue()
    let data = {}
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/msg/manage')) data = { items: [row], total: 1 }
    if (path.endsWith('/manage/apps')) data = [{ value: 2, label: '业务应用' }]
    if (path.endsWith('/manage/targets')) data = [{ value: 7, label: '测试接收人' }]
    if (path.endsWith('/34/receivers'))
      data = {
        items: [
          { id: 9, nickName: '原始接收人', isDeleted: true, deleteTime: '2026-10-01T02:00:00Z' }
        ],
        total: 1
      }
    if (path.endsWith('/message/send')) {
      sent.push(req.postDataJSON())
      data = 35
    }
    return route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/msg/manage')
  const dialog = page.getByRole('dialog')
  await page.getByRole('button', { name: '接收明细' }).first().click({ timeout: 20000 })
  await expect(dialog.getByText(/原始接收人/)).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(dialog).not.toBeVisible()
  for (const all of [true, false]) {
    await page.getByRole('button', { name: all ? '发布公告' : '发送通知' }).click()
    await dialog.getByRole('combobox').first().click()
    await page
      .locator('.ant-select-item-option-content')
      .filter({ hasText: all ? '所有应用可读' : '业务应用' })
      .first()
      .click()
    if (all) await dialog.getByText('全部有效用户').click()
    else {
      await dialog.getByRole('combobox', { name: '指定用户' }).click()
      await page
        .locator('.ant-select-item-option-content')
        .filter({ hasText: '测试接收人' })
        .first()
        .click()
      await dialog.getByText('消息标题').click()
    }
    await dialog.locator('input[maxlength="200"]').fill('新消息')
    await dialog.locator('textarea').first().fill('正文')
    await dialog.getByRole('button', { name: /预\s*览/ }).click()
    await expect(dialog.getByText('正文', { exact: true }).last()).toBeVisible()
    expect(sent.length).toBe(all ? 0 : 1)
    await dialog.getByRole('button', { name: '确认发送' }).click()
    await expect(dialog).not.toBeVisible()
  }
  expect(sent[0]).toMatchObject({ appsId: 0, allUsers: true, msgTypei: 5, userIds: [] })
  expect(sent[1]).toMatchObject({ appsId: 2, allUsers: false, msgTypei: 2, userIds: [7] })
})
