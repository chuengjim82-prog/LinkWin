import type { ReactNode } from 'react'
import MultiLangText from '@shared/components/MultiLangText'
import type { CatalogRow } from './catalog'
import { ServiceStatus } from './Controls'
import type { Catalog } from './catalog'
import useLanguage from '@shared/i18n/useLanguage'
import { useServiceCatalog } from '@/i18n/serviceLanguage'

const widths: Partial<Record<string, number>> = {
  code: 112,
  detailType: 140,
  isSale: 136,
  sortIndex: 76,
  isActived: 88
}

export function useCatalogColumns(
  resource: Catalog,
  usage: (row: CatalogRow) => ReactNode,
  detailLabel: (row: CatalogRow) => string
) {
  const { ui } = useLanguage()
  const { text } = useServiceCatalog()
  const columns = resource.columns
    .filter(({ dataIndex }) => dataIndex !== 'isBuy')
    .map(({ dataIndex: key, title }) => ({
      key,
      title:
        key === 'isSale'
          ? text('Serv3Name.Usage')
          : key === 'isActived'
            ? ui('Form.Status')
            : title,
      width: widths[key],
      render: (row: CatalogRow) =>
        key === 'names' ? (
          <MultiLangText value={row.names} mode="subtitle" />
        ) : key === 'detailType' ? (
          detailLabel(row)
        ) : key === 'isSale' ? (
          usage(row)
        ) : key === 'isActived' ? (
          <ServiceStatus active={!!row.isActived} />
        ) : typeof row[key] === 'string' || typeof row[key] === 'number' ? (
          row[key]
        ) : (
          ''
        )
    }))

  return columns
}
