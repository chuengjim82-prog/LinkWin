import useLanguage from '@shared/i18n/useLanguage'
import { partnerNames } from '@/components/partnerNames'
import type { ListColumn } from '@shared/components/DataList'
import type { ResourceRow } from '@/components/Resource/ResourcePage'
import styles from '@/components/Resource/ResourcePage.module.css'

export function useConsigneeColumns() {
  const {
    base,
    reference: { text }
  } = useLanguage()
  return (columns: ListColumn<ResourceRow>[]): ListColumn<ResourceRow>[] =>
    columns
      .filter((column) => column.key !== 'nameLc')
      .map((column) =>
        column.key !== 'nameEn'
          ? column
          : {
              key: 'consigneeName',
              title: text('Consignee.Name'),
              width: 250,
              render: (row) => {
                const [primary, secondary] = partnerNames(
                  { nameEn: row.nameEn, nameLc: row.nameLc },
                  base
                )
                return primary ? (
                  <div className={styles.partnerName}>
                    <bdi>{primary}</bdi>
                    {secondary && (
                      <small>
                        <bdi>{secondary}</bdi>
                      </small>
                    )}
                  </div>
                ) : (
                  '—'
                )
              }
            }
      )
}
