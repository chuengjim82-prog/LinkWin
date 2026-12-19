import { test, expect } from '@playwright/test'
test('选项管理按应用筛选，类别和项目沿用原语言文本', async ({ page }) => {
  const kinds = [
    {
      id: 1,
      appsId: 0,
      kindCode: 'SuppType',
      names: { zh: '公共类别' },
      sortIndex: 1,
      nameLtId: 20
    },
    {
      id: 2,
      appsId: 2,
      kindCode: 'SuppType',
      names: { zh: '供应商类别' },
      sortIndex: 2,
      nameLtId: 21
    }
  ]
  const items = [
    { id: 3, kindId: 2, itemCode: 'TRUCK', names: { zh: '运输公司' }, sortIndex: 1, nameLtId: 31 }
  ]
  const writes = []
  await page.route('**/api/**', async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname
    if (!/^\/(base\/)?api\//.test(path)) return route.continue()
    let data = {}
    if (path.endsWith('/auth/refresh'))
      data = { token: 'fixture', expiresIn: 900, userName: 'demo', nickName: '测试' }
    if (path.endsWith('/auth/menus')) data = []
    if (path.endsWith('/auth/me')) data = { language: 1, langCode: 'zh', langName: '中文' }
    if (path.endsWith('/language-catalog'))
      data = {
        apps: [
          { id: 0, name: '公共模块' },
          { id: 2, name: '业务系统' }
        ]
      }
    if (path.endsWith('/option-kinds')) data = { items: kinds, total: kinds.length }
    if (path.endsWith('/option-items')) {
      const rows = items.filter((i) => i.kindId === Number(url.searchParams.get('kindId')))
      data = { items: rows, total: rows.length }
    }
    if (req.method() === 'PUT') {
      const body = req.postDataJSON()
      writes.push(body)
      Object.assign(path.endsWith('/option-kinds/2') ? kinds[1] : items[0], body)
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/basc/options')
  const left = page.getByRole('region', { name: '选项类别' })
  await expect(left.getByText('公共类别').first()).toBeVisible({ timeout: 20000 })
  await left.getByRole('combobox', { name: '筛选所属应用' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '业务系统' }).click()
  await expect(left.getByText('公共类别')).toHaveCount(0)
  const edit = async (panel, name) => {
    await panel.getByRole('button', { name: '编辑' }).first().click()
    const dialog = page.getByRole('dialog')
    await dialog.locator('input[lang=zh]').fill(name)
    await dialog.getByRole('button', { name: /保\s*存/ }).click()
    await expect(dialog).toHaveCount(0)
    await expect(panel.getByText(name).first()).toBeVisible()
  }
  await edit(left, '运输类别')
  expect(writes[0].appsId).toBe(2)
  await left.getByText('运输类别').first().click()
  const right = page.getByRole('region', { name: '选项项目' })
  await edit(right, '运输车队')
  expect(writes[1].kindId).toBe(2)
  for (const body of writes) expect(body).not.toHaveProperty('nameLtId')
})
