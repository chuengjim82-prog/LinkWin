export async function mockCostOptions(page) {
  const lists = {
    OrderObjType: ['提单', '货柜'],
    OrderCostStatus: ['待申请', '待审核', '付款中', '已付款', '已退回'],
    PayFeeType: ['代缴', '客缴', '成本']
  }
  await page.route('**/base/api/basc/option/**', (r) => {
    const kind = new URL(r.request().url()).pathname.split('/').at(-1)
    const items = lists[kind].map((displayName, index) => ({
      id: index + 1,
      itemCode: String(kind === 'OrderCostStatus' ? index : index + 1),
      displayName
    }))
    return r.fulfill({ json: { code: 0, data: { items, total: items.length } } })
  })
}
