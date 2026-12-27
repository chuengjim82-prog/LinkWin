import type { ListColumn } from '@shared/components/DataList'
import type { Supplier } from './useSuppliers'
import type { ResourceDef } from '@/resources'
import useLanguage from '@shared/i18n/useLanguage'
import { Tag } from 'antd'
import styles from '@/components/Resource/ResourcePage.module.css'

export function useColumns(
  resource: ResourceDef,
  country: (row: Supplier) => string,
  category: (row: Supplier) => string
): ListColumn<Supplier>[] {
  const { langCode, defaultCode, ui, reference } = useLanguage()
  const title = (key: string) => resource.columns.find((c) => c.dataIndex === key)?.title ?? key
  function column(
    key: Exclude<keyof Supplier, 'names' | 'suppTypes'>,
    width: number,
    render: ListColumn<Supplier>['render'] = (r) => r[key] ?? '—'
  ): ListColumn<Supplier> {
    return { key, title: title(key), width, render }
  }
  return [
    column('code', 115),
    {
      key: 'partnerName',
      title: reference.text('Supplier.Name'),
      width: 260,
      render: (row) => {
        const names = row.names ?? {}
        const primary = names[langCode] || names[defaultCode] || names.zh || row.displayName
        const others = [...new Set(Object.values(names).filter((name) => name && name !== primary))]
        return primary ? (
          <div className={styles.partnerName}>
            <bdi>{primary}</bdi>
            {others.length > 0 && (
              <small>
                {others.map((name) => (
                  <bdi key={name}>{name}</bdi>
                ))}
              </small>
            )}
          </div>
        ) : (
          '—'
        )
      }
    },
    column('countryId', 200, country),
    { key: 'suppType', title: title('suppType'), width: 220, render: category },
    column('sortIndex', 82),
    column('contact', 140),
    column('phone', 150),
    column('webUrl', 180),
    column('address', 220),
    column('isActived', 105, (row) => (
      <Tag color={row.isActived ? 'green' : undefined}>
        {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
      </Tag>
    )),
    column('remark', 180)
  ]
}
