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
      names: { zh: '供应商类别', en: 'Supplier type', ar: 'نوع المورد' },
      remark: '收支费用项目的计费单位',
      sortIndex: 2,
      nameLtId: 21
    }
  ]
  const items = [
    { id: 3, kindId: 2, itemCode: 'TRUCK', names: { zh: '运输公司' }, sortIndex: 1, nameLtId: 31 }
  ]
  const writes = []
  const reads = []
  for (let id = 3; id <= 21; id++) {
    kinds.push({ id, appsId: 0, kindCode: 'K' + id, names: { zh: '类别' + id }, sortIndex: id })
  }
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
    if (path.endsWith('/language'))
      data = {
        apps: [
          { id: 0, name: '公共模块' },
          { id: 2, name: '业务系统' }
        ]
      }
    if (path.endsWith('/option-kind')) {
      const app = url.searchParams.get('appsId')
      const rows = kinds.filter((r) => app === null || String(r.appsId) === app)
      const size = Number(url.searchParams.get('size'))
      const start = (Number(url.searchParams.get('page')) - 1) * size
      reads.push(path)
      data = { items: rows.slice(start, start + size), total: rows.length }
    }
    if (path.endsWith('/option-item')) {
      reads.push(path)
      const rows = items.filter((i) => i.kindId === Number(url.searchParams.get('kindId')))
      data = { items: rows, total: rows.length }
    }
    if (req.method() === 'PUT') {
      const body = req.postDataJSON()
      writes.push(body)
      Object.assign(path.endsWith('/option-kind/2') ? kinds[1] : items[0], body)
    }
    await route.fulfill({ json: { code: 0, data } })
  })
  await page.goto('/#/basc/option')
  const left = page.getByRole('region', { name: '选项类别' })
  await expect(left.getByText('公共类别').first()).toBeVisible({ timeout: 20000 })
  const kindBar = left.locator('form').locator('..')
  await expect(kindBar).toHaveCSS('background-image', 'none')
  const barColor = await kindBar.evaluate(
    (element) => element.ownerDocument.defaultView.getComputedStyle(element).backgroundColor
  )
  if (test.info().project.name === 'desktop') {
    await expect(left.getByText('类别21')).toHaveCount(0)
    await left.locator('.ant-pagination-next').click()
    await expect(left.getByText('类别21')).toBeVisible()
  }
  await left.getByRole('combobox', { name: '筛选所属应用' }).click()
  await page.locator('.ant-select-item-option').filter({ hasText: '业务系统' }).click()
  await expect(left.getByText('公共类别')).toHaveCount(0)
  await expect(left.getByText('供应商类别').first()).toBeVisible()
  if (test.info().project.name !== 'desktop') {
    const original = page.viewportSize()
    for (const width of [original.width, 764]) {
      await page.setViewportSize({ width, height: 844 })
      await expect(left.locator('form').getByRole('combobox')).toBeVisible()
      await expect
        .poll(() =>
          left
            .locator('form, article')
            .evaluateAll((elements) => elements.every((el) => el.scrollWidth <= el.clientWidth + 1))
        )
        .toBe(true)
    }
    await page.setViewportSize(original)
    await left.getByRole('button', { name: '查看项目' }).click()
    const back = page.getByRole('button', { name: '返回类别' })
    await expect(back).toHaveCSS('border-top-width', '0px')
    await expect(back.locator('.anticon-left')).toBeVisible()
    await expect(back.locator('..')).toHaveCSS('min-height', '48px')
    await back.click()
    await expect(left.getByText('供应商类别').first()).toBeVisible()
  }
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
  await expect(right.getByText('运输公司').first()).toBeVisible()
  const itemBar = right.locator('form').locator('..')
  await expect(itemBar).toHaveCSS('background-image', 'none')
  await expect(itemBar).toHaveCSS('background-color', barColor)
  if (test.info().project.name === 'desktop') {
    for (const width of [1068, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      const filters = left.locator('form')
      await expect(filters.getByRole('combobox', { name: '筛选所属应用' })).toBeVisible()
      await expect
        .poll(() =>
          filters.evaluate((form) => {
            const app = form.querySelector('.ant-select').getBoundingClientRect()
            const input = form.querySelector('.ant-input-affix-wrapper').getBoundingClientRect()
            return (
              app.right <= input.left &&
              Math.abs(app.top - input.top) < 2 &&
              form.scrollWidth <= form.clientWidth + 1
            )
          })
        )
        .toBe(true)
      await expect(page.locator('[aria-label="表格横向滚动"][data-overflow="true"]')).toHaveCount(0)
      await expect
        .poll(async () => {
          const tops = await page
            .locator('.ant-pagination')
            .evaluateAll((nodes) => nodes.map((node) => node.getBoundingClientRect().top))
          return Math.abs(tops[0] - tops[1])
        })
        .toBeLessThan(2)
    }
  }
  const count = reads.length
  await edit(right, '运输车队')
  expect(reads).toHaveLength(count)
  expect(writes[1].kindId).toBe(2)
  await right.getByRole('button', { name: '编辑' }).first().click()
  const dialog = page.getByRole('dialog')
  await dialog.locator('.ant-select').first().click()
  await page.locator('.ant-select-item-option').filter({ hasText: '公共类别' }).click()
  await dialog.getByRole('button', { name: /保\s*存/ }).click()
  await expect(dialog).toHaveCount(0)
  expect(writes[2].kindId).toBe(1)
  await expect(right.getByText('运输车队')).toHaveCount(0)
  for (const body of writes) expect(body).not.toHaveProperty('nameLtId')
})
