import { test, expect } from '@playwright/test'
test('单据编码单行查询、编辑和连续新增', async ({ page }) => {
  const rows = [
    {
      id: 1,
      code: 'SO',
      name: '销售单',
      prefix: 'S',
      datePart: 'Y',
      numBreak: '-',
      numLength: 5,
      numStart: 1,
      isActived: true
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

    if (path.startsWith('/api/basc/codex') || path.startsWith('/base/api/basc/codex')) {
      if (req.method() === 'PUT') {
        Object.assign(rows[0], req.postDataJSON())
        data = null
      } else if (req.method() === 'POST') {
        rows.push({ ...req.postDataJSON(), id: 2 })
        data = 2
      } else {
        const items = rows.filter((row) => row.name.includes(url.searchParams.get('keyword') || ''))
        data = { items, total: items.length }
      }
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/basc/codex')
  const dialog = page.locator('.ant-drawer').getByRole('dialog')
  const edit = page.getByRole('button', { name: '编辑', exact: true })
  await expect(edit).toBeVisible({ timeout: 20000 })
  const toolbar = page.locator('form').filter({ has: page.locator('[data-action="query"]') })
  await expect
    .poll(() => toolbar.evaluate((f) => f.scrollWidth <= f.clientWidth + 1 && f.clientHeight <= 46))
    .toBe(true)
  await toolbar.getByRole('textbox').fill('不存在')
  await toolbar.locator('[data-action="query"]').click()
  await expect(edit).toHaveCount(0)
  await toolbar.getByRole('button', { name: /重\s*置/ }).click()
  await edit.click()
  await expect(dialog.getByText('编辑单据编码')).toBeVisible()
  await expect(dialog.getByRole('button', { name: '返回', exact: true })).toBeVisible()
  await expect(dialog.getByRole('checkbox')).toHaveCount(0)
  await dialog.getByLabel('名称').fill('销售订单')
  await dialog.getByLabel('分隔符').clear()
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(dialog).toHaveCount(0)
  await expect(page.getByText('销售订单', { exact: true })).toBeVisible()
  expect(rows[0].datePart).toBe('Y')
  expect(rows[0].numBreak).toBe('')
  await toolbar.locator('[data-action="create"]').click()
  await expect(dialog.getByText('新增单据编码')).toBeVisible()
  await dialog.getByRole('checkbox').check()
  for (const [label, value] of [
    ['编码', 'PO'],
    ['名称', '采购单'],
    ['前缀', 'P'],
    ['值长度', '4'],
    ['开始值', '1']
  ]) {
    const role = ['值长度', '开始值'].includes(label) ? 'spinbutton' : 'textbox'
    await dialog.getByRole(role, { name: label, exact: true }).fill(value)
  }
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(dialog.getByRole('textbox', { name: '编码', exact: true })).toHaveValue('')
  expect(rows[1]).toMatchObject({ code: 'PO', datePart: null, numLength: 4, isActived: true })
  expect(rows[1].numBreak).toBe('')
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await expect(page.getByText('采购单', { exact: true })).toBeVisible()
})

for (const langCode of ['en', 'ar']) {
  test('页面字段跟随登录语言 ' + langCode, async ({ page }) => {
    const ar = langCode === 'ar'
    const login = {
      token: 'fixture',
      userName: 'test',
      nickName: 'Test',
      expiresIn: 3600,
      language: ar ? 3 : 2,
      langCode,
      isFromRtl: ar,
      langName: ar ? 'العربية' : 'English'
    }
    await page.route('**/api/auth/**', (route) => {
      const path = new URL(route.request().url()).pathname.split('/').at(-1)
      const data = ['refresh', 'me'].includes(path)
        ? login
        : path === 'language-resources'
          ? {}
          : []
      return route.fulfill({ json: { code: 0, data } })
    })
    await page.route('**/api/basc/codex*', (route) =>
      route.fulfill({
        json: {
          code: 0,
          data: {
            items: [
              {
                id: 1,
                code: 'SO',
                name: 'Test',
                datePart: 'M1',
                prefix: 'S',
                numLength: 5,
                numStart: 1,
                isActived: true
              }
            ],
            total: 1
          }
        }
      })
    )
    await page.goto('/#/basc/codex')
    const date = ar ? 'السنة والشهر (YYYYMM)' : 'Year and month (YYYYMM)'
    await expect(page.getByText(date, { exact: true }).first()).toBeVisible({ timeout: 20000 })
    await page
      .getByRole('button', { name: ar ? 'تعديل' : 'Edit', exact: true })
      .first()
      .click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText(ar ? 'تنسيق التاريخ' : 'Date format')
    await expect(dialog).toContainText(date)
  })
}
