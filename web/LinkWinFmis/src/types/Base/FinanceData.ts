export const catalog = {
  Company: {
    path: '/fmis/api/fins/company',
    fields: ['companyId', 'baseCurrency', 'openDate', 'isActived'],
    locked: ['companyId']
  },
  PartyInfo: {
    path: '/fmis/api/base/party-info',
    fields: ['partyType', 'sourceId', 'code', 'name', 'isActived'],
    locked: ['partyType', 'sourceId']
  },
  PartySetting: {
    path: '/fmis/api/base/party-setting',
    fields: [
      'companyId',
      'partyId',
      'currency',
      'terms',
      'creditDays',
      'needStatement',
      'allowPrepay',
      'isActived'
    ],
    locked: ['companyId', 'partyId']
  },
  PartyAccount: {
    path: '/fmis/api/base/party-account',
    fields: [
      'companyId',
      'partyId',
      'currency',
      'bank',
      'accountName',
      'accountNum',
      'isDefault',
      'isActived'
    ],
    locked: ['companyId', 'partyId', 'currency', 'accountNum']
  },
  PartyRelation: {
    path: '/fmis/api/base/party-relation',
    fields: ['companyId', 'customerPartyId', 'supplierPartyId', 'isActived'],
    locked: ['companyId', 'customerPartyId', 'supplierPartyId']
  },
  FundItem: {
    path: '/fmis/api/base/fund-item',
    fields: ['code', 'names', 'direction', 'isActived'],
    locked: ['code']
  },
  ExchangeRate: {
    path: '/fmis/api/base/exchange-rate',
    fields: ['companyId', 'currency', 'targetCurrency', 'rateDate', 'rate', 'isActived'],
    locked: ['companyId', 'currency', 'targetCurrency', 'rateDate']
  }
}
export type Kind = keyof typeof catalog
export type Row = {
  id: number
  rowVer: string
  partyType: number
  code: string
  name: string
  names: Record<string, string>
  displayName: string
  [key: string]: string | number | boolean | null | Record<string, string>
}
