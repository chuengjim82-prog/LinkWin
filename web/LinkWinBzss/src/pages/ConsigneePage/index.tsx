import useLanguage from '@shared/i18n/useLanguage'
import { partnerNames } from '@/components/partnerNames'
import styles from '@/components/Resource/ResourcePage.module.css'
import { ResourcePage } from '@/components/Resource/ResourcePage'
import ConsigneeMobileCard from './MobileCards'
import { ConsigneeFiles, readConsigneeFiles } from './ConsigneeFiles'
import { findResource } from '@/resources'

export default function ConsigneePage() {
  const {
    base,
    reference: { text }
  } = useLanguage()
  const resource = findResource('consignees')
  if (!resource) return null
  return (
    <ResourcePage
      resource={resource}
      desktopColumns={(columns) =>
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
      mobileCard={(row, buttons, columns) => (
        <ConsigneeMobileCard row={row} buttons={buttons} columns={columns} />
      )}
      extraColumn={{
        title: text('Consignee.RelatedFiles'),
        width: 248,
        render: (row, reload) => (
          <ConsigneeFiles
            consigneeId={row.id}
            files={readConsigneeFiles(row.files)}
            onChanged={reload}
          />
        )
      }}
    />
  )
}
