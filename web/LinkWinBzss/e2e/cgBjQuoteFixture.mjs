import { mockTemplates } from './cgBjTemplateFixture.mjs'

export const quotePath = '/cg-bj-quotes'
export const infoApi = '/bzss/api/finscg/bj-infos'
export const itemApi = '/bzss/api/finscg/bj-items'

export async function mockQuotes(page, count = 3) {
  const calls = await mockTemplates(page)
  calls.menus.push({ id: 3, menuName: '采购报价管理', menuUrl: quotePath, children: [] })
  calls.templates.push({
    ...calls.templates[0],
    id: 3,
    bjCode: 'CG-003',
    bjName: '陆运整车模板',
    servKindId: 2,
    servTypeId: 13,
    servNameId: 24
  })
  calls.templates[1].servTypeId = 12
  for (const line of calls.lines) {
    delete line.cgBjTplId
    line.cgBjInfoId = 1
  }
  const suppliers = [
    { id: 41, code: 'S041', nameCn: '启航国际物流' },
    { id: 42, code: 'S042', nameCn: '海洲供应链' },
    { id: 43, code: 'S043', nameCn: '远洋集运' }
  ]
  const base = {
    id: 1,
    bjCode: 'BJ-SEA-001',
    bjName: '海运进口到港报价',
    supplierId: 41,
    cgBjTplId: 1,
    servKindId: 1,
    servTypeId: 11,
    servNameId: 21,
    settType: 'Ticket',
    currency: 'CNY',
    quoDate: '2026-12-01T10:30:00',
    begDate: '2026-12-01T00:00:00',
    endDate: '2026-12-31T00:00:00',
    remark: '按实际计费',
    statusi: 1,
    statuss: '草稿',
    creatorId: 99,
    isDeleted: false
  }
  calls.quotes = Array.from({ length: count }, (_, i) => {
    if (i === 0) return base
    return {
      ...base,
      id: i + 1,
      supplierId: i % 2 ? 42 : 43,
      bjCode: 'BJ-SEA-' + String(i + 1).padStart(3, '0'),
      bjName: i === 1 ? '海运散货拼箱报价' : '集装箱派送报价 ' + (i + 1),
      currency: i % 2 ? 'USD' : 'CNY',
      settType: i % 2 ? 'Moon' : 'week',
      remark: null,
      ...(i === 2 ? { statusi: 2, statuss: '待审核' } : {})
    }
  })
  calls.suppliers = []
  await page.route('**/{base,bzss}/api/**', async (route) => {
    const request = route.request()
    const url = new URL(request.url())
    const target = url.pathname
    const ok = (data) => route.fulfill({ json: { code: 0, data } })
    const list = (items) => ok({ items, total: items.length })
    if (target.endsWith('/supplier')) {
      calls.suppliers.push(url.searchParams)
      const ids = url.searchParams.getAll('ids').map(Number)
      const keyword = url.searchParams.get('keyword')
      if (ids.length) return list(suppliers.filter((s) => ids.includes(s.id)))
      return list(
        keyword ? suppliers.filter((s) => s.nameCn.includes(keyword)) : suppliers.slice(0, 2)
      )
    }
    if (target.endsWith('/basc/currencies'))
      return list([
        { code: 'CNY', displayName: '人民币' },
        { code: 'USD', displayName: '美元' }
      ])
    if (target.endsWith('/bj-tpl-infos')) return list(calls.templates)
    if (target === infoApi + '/search') {
      const query = request.postDataJSON()
      calls.searches.push(query)
      if (calls.waitForSearch) await calls.waitForSearch
      const matches = calls.quotes.filter(
        (row) =>
          [
            'statusi',
            'supplierId',
            'cgBjTplId',
            'currency',
            'settType',
            'servKindId',
            'servTypeId',
            'servNameId'
          ].every((key) => query[key] == null || query[key] === row[key]) &&
          (!query.bjName || row.bjName.includes(query.bjName)) &&
          (!query.bjCodes || query.bjCodes.includes(row.bjCode)) &&
          (!query.keyword ||
            [row.bjName, row.bjCode, row.remark, row.settType, row.currency, row.statuss].some(
              (v) => v?.includes(query.keyword)
            )) &&
          (!query.quoDateFrom || row.quoDate.slice(0, 10) >= query.quoDateFrom) &&
          (!query.quoDateTo || row.quoDate.slice(0, 10) <= query.quoDateTo) &&
          (!query.validFrom || row.endDate.slice(0, 10) >= query.validFrom) &&
          (!query.validTo || row.begDate.slice(0, 10) <= query.validTo)
      )
      const start = (query.page - 1) * query.size
      return ok({ items: matches.slice(start, start + query.size), total: matches.length })
    }
    if (target === itemApi) {
      calls.reads.push(url.searchParams)
      const lines = calls.lines.filter(
        (r) => r.cgBjInfoId === Number(url.searchParams.get('cgBjInfoId'))
      )
      if (calls.waitForItems) await calls.waitForItems
      return ok({
        total: lines.length,
        items: lines.slice(0, Number(url.searchParams.get('size')))
      })
    }
    if (!target.startsWith(itemApi + '/') && !target.startsWith(infoApi + '/'))
      return route.fallback()
    const rows = target.startsWith(itemApi + '/') ? calls.lines : calls.quotes
    const row = rows.find((r) => r.id === Number(target.split('/').at(-1)))
    if (!row) return route.fulfill({ json: { code: 404, message: '记录不存在' } })
    if (request.method() === 'DELETE') {
      calls.deletes.push(target)
      if (calls.waitForDelete) await calls.waitForDelete
      rows.splice(rows.indexOf(row), 1)
      return ok(null)
    }
    if (request.method() === 'PUT') {
      const body = request.postDataJSON()
      calls.writes.push({ target, body })
      if (calls.wait) await calls.wait
      if (calls.fail) return route.fulfill({ json: { code: 400, message: '模拟保存失败' } })
      Object.assign(row, body)
      if (rows === calls.quotes) {
        row.servTypeId ??= 0
        row.statuss = row.statusi === 2 ? '待审核' : '草稿'
      }
      return ok(null)
    }
    return ok(row)
  })
  return calls
}

export const details = quotePath + '/1'
export const combo = (row, name) => row.getByRole('combobox', { name, exact: true })
export const save = (dialog) => dialog.getByRole('button', { name: /^保\s*存$/ })
export const shot = async (page, name) => {
  if (process.env.LW_SCREENSHOTS)
    await page.screenshot({ path: process.env.LW_SCREENSHOTS + '/' + name + '.png' })
}

export async function prepareQuoteTable({ page }, info) {
  if (page.viewportSize().width < 768)
    await page.setViewportSize({ width: info.project.name === 'narrow' ? 768 : 1024, height: 900 })
  if (info.project.name === 'narrow') await page.emulateMedia({ colorScheme: 'dark' })
}
