import { test, expect } from '@playwright/test'

test('业务收支定义联动、查重、局部刷新与移除', async ({ page }, info) => {
  const fees = ['报关费', '提单费', '停用费用'].map((displayName, i) => ({
    id: i + 1,
    displayName,
    sortIndex: 15 + i,
    names: { zh: displayName },
    feeUnitNames: { zh: '票' },
    isSale: true,
    isBuy: true,
    isActived: i !== 2
  }))
  let rows = []
  const batches = []
  const queries = []
  let catalogReads = 0
  let reject = true
  await page.route('**/base/api/auth/**', (route) =>
    route.fulfill({
      json: {
        code: 0,
        data: route.request().url().includes('menus')
          ? []
          : { userName: 'test', nickName: '测试', token: 'mock', expiresIn: 3600 }
      }
    })
  )
  await page.route('**/bzss/api/**', (route) => {
    const req = route.request()
    const url = new URL(req.url())
    if (url.pathname.includes('/finis/fee-item-x')) {
      expect(url.pathname).toMatch(/^\/bzss\/api\/finis\/fee-item-x(-view)?(\/|$)/)
    }
    const path = url.pathname.split('/').at(-1)
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    const type = Number(url.searchParams.get('servTypeId'))
    if (req.method() === 'DELETE') {
      rows = []
      return ok(null)
    }
    if (req.method() !== 'GET') {
      if (req.method() === 'POST') {
        expect(path).toBe('batch')
        batches.push(req.postDataJSON())
      }
      if (reject) {
        reject = false
        return route.fulfill({
          json: { code: 400, message: '当前业务类型已关联所选收支项目，请检查后重试' }
        })
      }
      const input = req.postDataJSON()
      rows = (input.feeItemIds ?? [input.feeItemId]).map((feeItemId, i) => ({
        ...input,
        feeItemId,
        sortIndex: input.sortIndex ?? fees[feeItemId - 1].sortIndex,
        id: 81 + i,
        servItemNames: input.servItemId === 21 ? { zh: '清关' } : {},
        feeItemDisplayName: fees[feeItemId - 1].displayName,
        feeUnitNames: { zh: '票' },
        suppType: '船公司',
        isSale: true,
        isBuy: true,
        isReimb: true,
        feeItemIsActived: true
      }))
      return ok(rows.map((x) => x.id))
    }
    if (path === 'serv2-type' || path === 'serv4-item') catalogReads++
    if (path === 'fee-item-x-view') queries.push(Object.fromEntries(url.searchParams))
    const linked = rows.filter(
      (x) =>
        x.servKindId === Number(url.searchParams.get('servKindId')) &&
        (!url.searchParams.has('servItemId') ||
          x.servItemId === Number(url.searchParams.get('servItemId'))) &&
        (!url.searchParams.has('servTypeId') || x.isCommon || x.servTypeIds.includes(type))
    )
    const items =
      {
        'serv1-kind': ['海运', '空运'].map((displayName, i) => ({
          id: i + 1,
          displayName,
          code: 'K' + i
        })),
        'serv2-type': ['集装箱', '散装船'].map((displayName, i) => ({
          id: i + 10,
          displayName,
          code: 'T' + i,
          servKindId: 1
        })),
        'serv4-item': [
          { id: 21, displayName: '清关', code: 'HYCG', servKindId: 1, isActived: true },
          { id: 23, displayName: '派送', code: 'HYPS', servKindId: 1, isActived: true },
          { id: 24, displayName: '头程', code: 'HYTC', servKindId: 1, isActived: true },
          { id: 22, displayName: '空运派送', code: 'KYPS', servKindId: 2, isActived: true }
        ],
        choices: fees,
        'fee-item-x': linked,
        'fee-item-x-view': linked.filter((x) =>
          x.feeItemDisplayName.includes(url.searchParams.get('keyword') || '')
        )
      }[path] ?? []
    return ok({ items, total: items.length })
  })
  await page.goto('/finis/fee-item-x')
  await expect(page).toHaveTitle(/业务收支定义/, { timeout: 20000 })
  const all = page.getByRole('tab', { name: '全部', exact: true })
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('该业务类型暂无收支项目')).toBeVisible()
  const serviceTabs = page.getByRole('tablist', { name: '基础服务' })
  await expect(serviceTabs.getByRole('tab')).toHaveText(['全部', '清关', '派送', '头程', '未指定'])
  const customs = serviceTabs.getByRole('tab', { name: '清关' })
  const unassigned = serviceTabs.getByRole('tab', { name: '未指定' })
  const toolbar = page.locator('#service-item-list form')
  const typeFilter = toolbar.getByRole('combobox', { name: '业务子类' })
  await expect(typeFilter).toBeVisible()
  await expect(toolbar).toContainText(info.project.name === 'narrow' ? '业务子类' : '全部业务子类')
  expect(await toolbar.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  expect(queries.at(-1)).not.toHaveProperty('servTypeId')
  const initial = catalogReads
  await page.getByRole('button', { name: /新增收支项目/ }).click()
  const dialog = page.getByRole('dialog')
  await expect(dialog.getByText('新增业务收支定义', { exact: true })).toBeVisible()
  const back = dialog.getByRole('button', { name: '返回', exact: true })
  await back.click()
  await expect(dialog).toHaveCount(0)
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: /新增收支项目/ }).click()
  const common = dialog.getByRole('switch', { name: '通用' })
  const types = dialog.getByRole('combobox', { name: '业务子类' })
  await expect(common).toBeChecked()
  await expect(dialog.getByRole('combobox')).toHaveCount(1)
  await expect(dialog.getByLabel('备注')).toHaveCount(0)
  await expect(dialog.getByLabel('排序')).toHaveCount(0)
  await expect(dialog.getByLabel('保存后继续新增')).toHaveCount(0)
  const confirm = dialog.getByRole('button', { name: /确\s*认/ })
  await expect(confirm).toBeDisabled()
  const base = dialog.getByRole('combobox', { name: '基础服务' })
  await expect(base).toBeEnabled()
  await expect(dialog.locator('.ant-select')).toContainText('未指定')
  const choice = dialog.getByRole('checkbox', { name: /报关费/ })
  const items = page.locator('.ant-select-dropdown:visible .ant-select-item-option')
  async function filterByType(label) {
    await typeFilter.click()
    await items.filter({ hasText: label }).click()
  }
  await expect(dialog.getByText('停用费用')).toHaveCount(0)
  await choice.check()
  const footer = dialog.locator('footer')
  await expect(footer.getByLabel('全选当前结果')).toBeVisible()
  await expect(footer.getByText('已选 1 项')).toBeVisible()
  await expect(footer.getByText('清空')).toBeVisible()
  expect(await footer.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
  await page.screenshot({ path: info.outputPath('picker.png') })

  const save = () => dialog.getByRole('button', { name: /保\s*存/ }).click()
  await confirm.click()
  await expect(dialog.getByText('当前业务类型已关联所选收支项目，请检查后重试')).toBeVisible()
  await expect(choice).toBeChecked()
  await confirm.click()
  await expect(dialog).toHaveCount(0)
  await expect.poll(() => rows.length).toBe(1)
  expect(batches.at(-1)).not.toHaveProperty('sortIndex')
  expect(rows[0]).toMatchObject({
    servKindId: 1,
    isCommon: true,
    servTypeIds: [],
    servItemId: 0,
    feeItemId: 1,
    sortIndex: 15,
    remark: null
  })
  await page.getByRole('button', { name: /新增收支项目/ }).click()
  await expect(base).toBeEnabled()
  await expect(choice).toHaveCount(0)
  await expect(dialog.getByText('提单费')).toBeVisible()
  await base.click()
  await expect(items.filter({ hasText: '空运派送' })).toHaveCount(0)
  await base.fill('HYCG')
  await items.filter({ hasText: '清关' }).click()
  await expect(choice).toHaveCount(0)
  await dialog.getByLabel('全选当前结果').check()
  await expect(dialog.getByText('已选 1 项')).toBeVisible()
  await expect(dialog.getByRole('checkbox', { name: /提单费/ })).toBeChecked()
  await dialog.getByRole('button', { name: /取\s*消/ }).click()
  await expect(
    page.locator('article, tbody tr').filter({ hasText: '报关费' }).first()
  ).toContainText('未指定')
  const search = page.getByRole('textbox', { name: '收支项目关键字' })
  await search.fill('报关')
  await search.press('Enter')
  await page.getByRole('button', { name: /编辑.*报关费/ }).click()
  await expect(dialog.getByText('编辑业务收支定义', { exact: true })).toBeVisible()
  await back.click()
  await expect(dialog).toHaveCount(0)
  await expect(search).toHaveValue('报关')
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await page.getByRole('button', { name: /编辑.*报关费/ }).click()
  await expect(dialog.getByLabel('备注')).toBeVisible()
  await expect(dialog.getByText('更多设置')).toHaveCount(0)
  const fields = dialog.locator('.ant-form-item-row')
  await expect(fields).toHaveCount(5)
  expect(
    await fields.evaluateAll((rows) =>
      rows.every((row) => {
        const label = row.querySelector('.ant-form-item-label').getBoundingClientRect()
        const control = row.querySelector('.ant-form-item-control').getBoundingClientRect()
        return label.bottom <= control.top + 1
      })
    )
  ).toBe(true)
  await expect(dialog.getByRole('combobox', { name: '收支项目' })).toBeVisible()
  const sort = dialog.getByRole('spinbutton', { name: '排序' })
  await expect(sort).toHaveValue('15')
  await sort.fill('6')
  await common.click()
  await expect(dialog.getByRole('button', { name: /保\s*存/ })).toBeDisabled()
  await types.click()
  await items.filter({ hasText: '集装箱' }).click()
  await types.press('Escape')
  await expect(base).toBeEnabled()
  await base.click()
  await items.filter({ hasText: '清关' }).click()
  await dialog.getByLabel('备注').fill('按票计费')
  await save()
  await expect(page.getByText('按票计费')).toBeVisible()
  expect(rows[0].servItemId).toBe(21)
  expect(rows[0].sortIndex).toBe(6)
  await expect(
    page.locator('article, tbody tr').filter({ hasText: '按票计费' }).first()
  ).toContainText('清关')
  await expect(all).toHaveAttribute('aria-selected', 'true')
  await expect(
    page.locator('article, tbody tr').filter({ hasText: '按票计费' }).first()
  ).toContainText('集装箱')
  await expect(search).toHaveValue('报关')
  expect(catalogReads).toBe(initial)
  await expect(dialog).toHaveCount(0)
  if (info.project.name !== 'desktop') {
    await page.emulateMedia({ colorScheme: 'dark' })
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
    expect(
      await page
        .locator('article[data-resource="fee-item-x"]')
        .evaluate((el) => el.scrollWidth <= el.clientWidth)
    ).toBe(true)
  }
  await expect(page.locator('.ant-message-notice')).toHaveCount(0, { timeout: 10000 })
  await page.screenshot({ path: info.outputPath('fee-item-x.png') })
  if (info.project.name === 'desktop') {
    const viewport = page.viewportSize()
    await page.setViewportSize({ width: 767, height: 850 })
    await expect(page.locator('article[data-resource="fee-item-x"]')).toContainText('按票计费')
    await page.setViewportSize({ width: 768, height: 850 })
    await expect(page.locator('tbody tr').filter({ hasText: '按票计费' })).toBeVisible()
    await expect(search).toHaveValue('报关')
    await page.setViewportSize(viewport)
  }
  await unassigned.click()
  await expect(page.getByText('暂无未指定基础服务的收支项目')).toBeVisible()
  expect(queries.at(-1)).toMatchObject({ servKindId: '1', servItemId: '0' })
  await customs.click()
  await expect(page.getByText('按票计费')).toBeVisible()
  await filterByType('散装船')
  await expect(page.getByText('未找到匹配的收支项目')).toBeVisible()
  expect(queries.at(-1)).toMatchObject({
    servKindId: '1',
    servItemId: '21',
    servTypeId: '11',
    page: '1'
  })
  await page.getByRole('button', { name: '新增收支项目' }).click()
  await expect(dialog.getByText('提单费')).toBeVisible()
  await expect(dialog.locator('.ant-select').first()).toContainText('散装船')
  await expect(dialog.locator('.ant-select').last()).toContainText('清关')
  await expect(choice).toHaveCount(0)
  await dialog.getByLabel('筛选收支项目').fill('报关')
  await expect(dialog.getByLabel('全选当前结果')).toBeDisabled()
  await back.click()
  await expect(dialog).toHaveCount(0)
  await all.click()
  await expect(page.getByText('未找到匹配的收支项目')).toBeVisible()
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  expect(queries.at(-1).servTypeId).toBe('11')
  await filterByType('集装箱')
  await expect(page.getByText('按票计费')).toBeVisible()
  await customs.click()
  await expect(page.getByText('按票计费')).toBeVisible()
  await page.getByRole('tab', { name: '空运' }).click()
  await expect(page.getByText('该业务类型暂无收支项目')).toBeVisible()
  await expect(serviceTabs.getByRole('tab')).toHaveText(['全部', '空运派送', '未指定'])
  await expect(all).toHaveAttribute('aria-selected', 'true')
  expect(queries.at(-1)).not.toHaveProperty('servItemId')
  expect(queries.at(-1)).not.toHaveProperty('servTypeId')
  await page.getByRole('button', { name: '新增收支项目' }).click()
  await expect(choice).toBeVisible()
  await back.click()
  await expect(dialog).toHaveCount(0)
  await page.getByRole('tab', { name: '海运' }).click()
  await customs.click()
  await page.getByRole('button', { name: /编辑.*报关费/ }).click()
  const typeSelect = dialog.locator('.ant-select').first()
  const serviceSelect = dialog.locator('.ant-select').nth(1)
  await expect(serviceSelect).toContainText('清关')
  await serviceSelect.hover()
  await serviceSelect.locator('.ant-select-clear').click()
  await typeSelect.hover()
  await typeSelect.locator('.ant-select-clear').click()
  await common.click()
  await expect(types).toHaveCount(0)
  await save()
  await expect(dialog).toHaveCount(0)
  await expect(customs).toHaveAttribute('aria-selected', 'true')
  await expect(page.getByText('该基础服务暂无收支项目')).toBeVisible()
  expect(rows[0]).toMatchObject({
    servKindId: 1,
    isCommon: true,
    servTypeIds: [],
    servItemId: 0,
    feeItemId: 1
  })
  await unassigned.click()
  await expect(page.getByText('按票计费')).toBeVisible()
  await filterByType('散装船')
  await expect.poll(() => queries.at(-1)).toMatchObject({ servItemId: '0', servTypeId: '11' })
  await expect(page.getByText('按票计费')).toBeVisible()
  await filterByType('全部业务子类')
  await all.click()
  await page.getByRole('button', { name: /删除.*报关费/ }).click()
  await page.locator('.ant-popconfirm .ant-btn-primary').click()
  await expect(search).toHaveValue('报关')
  await expect(page.getByText('未找到匹配的收支项目')).toBeVisible()
  await search.clear()
  await expect(page.getByText('该业务类型暂无收支项目')).toBeVisible()

  await customs.click()
  await expect(page.getByText('该基础服务暂无收支项目')).toBeVisible()
  await filterByType('集装箱')
  await expect(page.getByText('未找到匹配的收支项目')).toBeVisible()
  await page.getByRole('button', { name: /新增收支项目/ }).click()
  await expect(dialog.locator('.ant-select').last()).toContainText('清关')
  await expect(common).not.toBeChecked()
  await types.click()
  await items.filter({ hasText: '散装船' }).click()
  await types.press('Escape')
  await base.click()
  await expect(items.filter({ hasText: '空运派送' })).toHaveCount(0)
  await base.press('Escape')
  await choice.check()
  const filter = dialog.getByLabel('筛选收支项目')
  await filter.fill('提单')
  await dialog.getByLabel('全选当前结果').check()
  await expect(dialog.getByText('已选 2 项')).toBeVisible()
  await filter.clear()
  await expect(choice).toBeChecked()
  await expect(dialog.getByRole('checkbox', { name: /提单费/ })).toBeChecked()
  const before = batches.length
  await confirm.click()
  await expect(dialog).toHaveCount(0)
  expect(batches).toHaveLength(before + 1)
  expect(batches.at(-1)).not.toHaveProperty('sortIndex')
  expect(batches.at(-1)).toMatchObject({
    feeItemIds: [1, 2],
    isCommon: false,
    servTypeIds: [10, 11],
    servItemId: 21
  })
  expect(rows).toHaveLength(2)
  await expect(customs).toHaveAttribute('aria-selected', 'true')
  await expect(toolbar).toContainText('集装箱')
  await filterByType('散装船')
  await expect.poll(() => queries.at(-1)).toMatchObject({ servItemId: '21', servTypeId: '11' })
  await expect(page.getByRole('button', { name: /编辑.*报关费/ })).toHaveCount(1)
  expect(catalogReads).toBe(initial)
  await all.click()
  await page.getByRole('button', { name: '新增收支项目' }).click()
  await expect(dialog.getByText('当前范围没有可添加的收支项目')).toBeVisible()
  await expect(confirm).toBeDisabled()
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
    await page.route('**/bzss/api/**', (route) => {
      const path = new URL(route.request().url()).pathname.split('/').at(-1)
      const items =
        path === 'serv1-kind'
          ? [{ id: 1, code: 'K', displayName: 'Sea' }]
          : path === 'fee-item-x-view'
            ? [
                {
                  id: 1,
                  feeItemId: 1,
                  servKindId: 1,
                  servTypeIds: [],
                  isCommon: true,
                  feeItemDisplayName: 'Freight',
                  isReimb: true,
                  isSale: true,
                  feeItemIsActived: null,
                  sortIndex: 3
                }
              ]
            : []
      return route.fulfill({ json: { code: 0, data: { items, total: items.length } } })
    })
    await page.goto('/finis/fee-item-x')
    await expect(
      page.getByText(ar ? 'غير متاح' : 'Unavailable', { exact: true }).first()
    ).toBeVisible({ timeout: 20000 })
    await expect(page.locator('body')).toContainText(ar ? 'حسب التكلفة الفعلية' : 'At actual cost')
    await expect(page.locator('body')).toContainText(ar ? 'الجهة المفوترة' : 'Billed party')
  })
}
