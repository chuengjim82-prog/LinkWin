import { pricingOptions } from './pricingOptions.mjs'
const path = '/finscg/bj-tpl-info'
const infoApi = '/bzss/api/finscg/bj-tpl-info'
const itemApi = '/bzss/api/finscg/bj-tpl-item'
const choice = (page, name) =>
  page.locator('.ant-select-dropdown:visible').getByText(name, { exact: true })
const rowAt = (page, index = 0) =>
  page.getByRole('table').locator('tbody tr[data-row-key]').nth(index)
const field = (row, name) => row.getByRole('textbox', { name, exact: true })
const button = (scope, name) => scope.getByRole('button', { name, exact: true })
const named = (id, displayName) => ({
  id,
  displayName,
  names: { zh: displayName },
  isActived: true
})

async function mockTemplates(page, count = 2) {
  await page.addInitScript(() => sessionStorage.setItem('purchaseQuote.itemTable', 'true'))
  const info = {
    id: 1,
    bjCode: 'CG-001',
    bjName: '海运进口标准模板',
    servKindId: 1,
    servTypeId: 11,
    servNameId: 21,
    remark: '整箱到港',
    isActived: true,
    creatorId: 100
  }
  const templates = [
    info,
    { ...info, id: 2, bjCode: 'CG-002', bjName: '散货基础模板', remark: null }
  ]
  for (let id = 3; id <= count; id++) {
    templates.push({ ...info, id, bjCode: 'CG-' + id, bjName: '采购模板 ' + id })
  }
  const base = {
    id: 51,
    cgBjTplId: 1,
    feeItemId: 31,
    unit: '票',
    recMethod: 2,
    priceMode: 2,
    tiers: [],
    price: 125.25,
    currency: 'CNY',
    withTax: false,
    taxRate: 0,
    remark: '按实际计费',
    creatorId: 100
  }
  const lines = [base, { ...base, id: 52, feeItemId: 32, price: 580, unit: '车', remark: '' }]
  const fees = [named(31, '报关费'), named(32, '运输费'), named(33, '装卸费')]
  const lists = {
    'serv1-kind': [named(1, '海运'), named(2, '陆运')],
    'serv2-type': [
      { ...named(11, '集装箱'), servKindId: 1 },
      { ...named(12, '散装船'), servKindId: 1 },
      { ...named(13, '整车'), servKindId: 2 }
    ],
    'serv3-name': [
      { ...named(21, '进口清关'), servKindId: 1, isBuy: true },
      { ...named(22, '海运派送'), servKindId: 1, isBuy: true },
      { ...named(24, '陆运服务'), servKindId: 2, isBuy: true },
      { ...named(23, '销售专用'), servKindId: 1, isBuy: false }
    ],
    'fee-item': fees,
    'fee-item-x-view': fees.map(({ id, displayName, names }, i) => ({
      id,
      feeItemId: id,
      servItemId: 51,
      servItemDisplayName: '清关',
      feeItemDisplayName: displayName,
      feeItemNames: names,
      servKindId: 1,
      isCommon: false,
      servTypeIds: [11],
      feeItemIsActived: true,
      isBuy: true,
      feeUnitDisplayName: ['票', '车', ''][i]
    }))
  }
  const calls = {
    templates,
    lines,
    writes: [],
    deletes: [],
    logouts: 0,
    menus: [],
    searches: [],
    reads: [],
    fail: false,
    wait: null
  }
  await page.route('**/{base,bzss}/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const target = url.pathname
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    const list = (items) => ok({ items, total: items.length })
    if (url.pathname.includes('/basc/option/')) return ok(pricingOptions(url.pathname))
    if (target.endsWith('/basc/currency'))
      return list([
        { code: 'CNY', displayName: '人民币' },
        { code: 'USD', displayName: '美元' }
      ])
    if (target.endsWith('/auth/menus'))
      return ok([
        { id: 1, menuName: '首页', menuUrl: '/home', children: [] },
        { id: 2, menuName: '采购报价模板', menuUrl: path, children: [] },
        ...calls.menus
      ])
    if (target.endsWith('/auth/logout')) calls.logouts++
    if (target.includes('/auth/'))
      return ok({ token: 'mock', expiresIn: 3600, userName: 'test', nickName: '测试' })
    if (target === infoApi + '/search') {
      const query = request.postDataJSON()
      calls.searches.push(query)
      if (calls.waitForSearch) await calls.waitForSearch
      const result = templates.filter(
        (t) =>
          (query.isActived == null || t.isActived === query.isActived) &&
          (!query.bjName || t.bjName.includes(query.bjName))
      )
      const start = (query.page - 1) * query.size
      return ok({ items: result.slice(start, start + query.size), total: result.length })
    }
    if (target === itemApi + '/route-options')
      return ok([
        { route: { id: 11, displayName: '北线' }, stations: [{ id: 21, displayName: '北站' }] },
        { route: { id: 12, displayName: '南线' }, stations: [] }
      ])
    if (target === itemApi) {
      calls.reads.push(url.searchParams)
      return list(
        lines.filter((item) => item.cgBjTplId === Number(url.searchParams.get('cgBjTplId')))
      )
    }
    const id = Number(target.split('/').at(-1))
    const records = target.startsWith(itemApi + '/') ? lines : templates
    const record = records.find((t) => t.id === id)
    if (request.method() === 'DELETE') {
      calls.deletes.push(target)
      if (calls.waitForDelete) await calls.waitForDelete
      if (calls.fail || calls.deletes.length === calls.failDeleteAt)
        return route.fulfill({ json: { code: 400, message: '模拟删除失败' } })
      const index = records.indexOf(record)
      if (index < 0) return route.fulfill({ json: { code: 404, message: '记录不存在' } })
      records.splice(index, 1)
      return ok(null)
    }
    if (request.method() === 'PUT') {
      const body = request.postDataJSON()
      calls.writes.push({ target, body })
      if (calls.wait) await calls.wait
      if (calls.fail) return route.fulfill({ json: { code: 400, message: '模拟保存失败' } })
      Object.assign(record, body)
      return ok(null)
    }
    if (record) return ok(record)
    return list(lists[target.split('/').at(-1)] ?? [])
  })
  return calls
}

export { path, infoApi, itemApi, choice, rowAt, field, button, mockTemplates }
