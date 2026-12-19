import { test, expect } from '@playwright/test'

test('系统参数按应用筛选、内置保护和普通参数增删', async ({ page }) => {
  const rows = [
    {
      id: 1,
      appsId: 0,
      paramCode: 'PageSize',
      paramName: '分页大小',
      paramValue: '20',
      isSysParam: true,
      sortIndex: 0
    }
  ]
  await page.route('**/api/**', async (route) => {
    const req = route.request()
    const url = new URL(req.url())
    const path = url.pathname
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
    if (path.includes('/basc/parameters')) {
      const id = Number(path.split('/').at(-1))
      if (req.method() === 'POST') {
        rows.push({ ...req.postDataJSON(), id: 2 })
        data = 2
      } else if (req.method() === 'PUT')
        Object.assign(
          rows.find((r) => r.id === id),
          req.postDataJSON()
        )
      else if (req.method() === 'DELETE')
        rows.splice(
          rows.findIndex((r) => r.id === id),
          1
        )
      else {
        const app = url.searchParams.get('appsId')
        const items = rows.filter((r) => app === null || String(r.appsId) === app)
        data = { items, total: items.length }
      }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/basc/parameters')
  const dialog = page.getByRole('dialog')
  const del = page.getByRole('button', { name: '删除参数' })
  await expect(del).toBeDisabled({ timeout: 20000 })
  await page.getByRole('button', { name: '编辑参数' }).click()
  await expect(dialog.getByLabel('参数编码')).toBeDisabled()
  await expect(dialog.getByRole('switch')).toBeDisabled()
  await dialog.getByLabel('参数值').fill('30')
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(dialog).toHaveCount(0)
  expect(rows[0]).toMatchObject({
    paramValue: '30',
    appsId: 0,
    paramCode: 'PageSize',
    isSysParam: true
  })
  await page.getByRole('combobox', { name: '筛选所属应用' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '业务系统' }).click()
  await expect(del).toHaveCount(0)
  await page.getByRole('button', { name: /^新\s*增$/ }).click()
  await dialog.getByLabel('参数编码').fill('PageSize')
  await dialog.getByLabel('参数名称').fill('业务分页')
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(page.getByText('业务分页', { exact: true })).toBeVisible()
  expect(rows[1]).toMatchObject({ appsId: 2, isSysParam: false, sortIndex: 0 })
  await del.click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(del).toHaveCount(0)
  expect(rows).toHaveLength(1)
})
