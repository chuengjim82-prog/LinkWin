import { Tag } from 'antd'
import type { ListColumn } from '@shared/components/DataList'
import useLanguage from '@shared/i18n/useLanguage'
import type { ResourceRow } from '@/components/Resource/ResourcePage'
import { partnerNames } from '@/components/partnerNames'
import styles from '@/components/Resource/ResourcePage.module.css'

export function useCustomerColumns() {
  const { ui, base, reference } = useLanguage()
  return (columns: ListColumn<ResourceRow>[]): ListColumn<ResourceRow>[] =>
    columns
      .filter((c) => c.key !== 'nameCn')
      .map((column) => {
        if (column.key === 'nameEn')
          return {
            key: 'partnerName',
            title: reference.text('Customer.Name'),
            width: 260,
            render: (row) => {
              const [primary, ...others] = partnerNames(
                { nameCn: row.nameCn, nameEn: row.nameEn },
                base
              )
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
          }
        if (column.key === 'isActived')
          return {
            ...column,
            width: 105,
            render: (row) => (
              <Tag color={row.isActived ? 'green' : undefined}>
                {ui(row.isActived ? 'Form.Enabled' : 'Form.Disabled')}
              </Tag>
            )
          }
        return column
      })
}
