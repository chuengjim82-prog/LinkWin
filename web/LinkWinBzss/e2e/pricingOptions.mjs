export function pricingOptions(url) {
  const names = url.endsWith('/PriceMode')
    ? ['实报', '固定价', '阶梯价', '路线价']
    : ['实报', '计价']
  return {
    items: names.map((name, i) => ({
      id: 50 + i,
      itemCode: String(i + 1),
      displayName: name,
      names: { zh: name }
    })),
    total: names.length
  }
}
