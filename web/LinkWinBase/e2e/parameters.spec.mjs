import { test, expect } from '@playwright/test'

test('系统参数查询栏单行铺满、内置保护和普通参数增删', async ({ page }) => {
  let unavailable = true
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
    if (path.endsWith('/language-catalog') && unavailable)
      return route.fulfill({ json: { code: 500, message: '暂不可用' } })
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
        const keyword = url.searchParams.get('keyword') || ''
        const items = rows.filter((r) => r.paramName.includes(keyword))
        data = { items, total: items.length }
      }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/basc/parameters')
  const dialog = page.locator('.ant-drawer').getByRole('dialog')
  const del = page.getByRole('button', { name: '删除参数' })
  await expect(del).toBeDisabled({ timeout: 20000 })
  const failure = page.getByText('应用列表加载失败')
  await expect(failure).toBeVisible()
  unavailable = false
  await page.locator('.ant-alert').getByRole('button').click()
  await expect(failure).toHaveCount(0)
  const bar = page.locator('form').filter({ has: page.locator('[data-action="query"]') })
  await expect(bar.getByRole('combobox')).toHaveCount(0)
  await expect
    .poll(() =>
      bar.evaluate((form) => {
        const input = form.querySelector('.ant-input-affix-wrapper').getBoundingClientRect()
        const buttons = [...form.querySelectorAll('button.ant-btn')].map((b) =>
          b.getBoundingClientRect()
        )
        return (
          buttons.length === 3 &&
          form.scrollWidth <= form.clientWidth + 1 &&
          buttons.every((b) => Math.abs(b.top - input.top) < 2) &&
          Math.abs(buttons[0].left - input.right) <= 14
        )
      })
    )
    .toBe(true)
  await page.getByRole('button', { name: '编辑参数' }).click()
  await expect(dialog.getByText('编辑参数')).toBeVisible()
  await expect(dialog.getByLabel('参数编码')).toBeDisabled()
  await expect(dialog.getByRole('switch')).toBeDisabled()
  await dialog.getByLabel('参数值').fill('30')
  await dialog.getByLabel('参数值').press('Escape')
  const prompt = page.locator('.ant-modal-confirm')
  await prompt.getByRole('button', { name: /取\s*消/ }).click()
  await expect(prompt).toHaveCount(0)
  await expect(dialog.getByLabel('参数值')).toHaveValue('30')
  await dialog.getByLabel('参数值').press('Control+s')
  await expect(dialog).toHaveCount(0)
  expect(rows[0]).toMatchObject({
    paramValue: '30',
    appsId: 0,
    paramCode: 'PageSize',
    isSysParam: true
  })
  await bar.getByRole('textbox').fill('业务分页')
  await bar.locator('[data-action="query"]').click()
  await expect(del).toHaveCount(0)
  await bar.getByRole('button', { name: /重\s*置/ }).click()
  await expect(del).toBeDisabled()
  await page.getByRole('button', { name: /^新\s*增$/ }).click()
  await expect(dialog.getByText('新增参数')).toBeVisible()
  await dialog.getByRole('combobox').click()
  await page.locator('.ant-select-item-option').filter({ hasText: '业务系统' }).click()
  await dialog.getByRole('checkbox').check()
  await dialog.getByLabel('参数编码').fill('PageSize')
  await dialog.getByLabel('参数名称').fill('业务分页')
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(page.getByText('业务分页', { exact: true })).toBeVisible()
  await expect(dialog.getByLabel('参数编码')).toHaveValue('')
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await expect(dialog).toHaveCount(0)
  expect(rows[1]).toMatchObject({ appsId: 2, isSysParam: false, sortIndex: 0 })
  await del.last().click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(del).toHaveCount(1)
  expect(rows).toHaveLength(1)
})
