import { ResourcePage } from './ResourcePage'
import { ConsigneeFiles, readConsigneeFiles } from './ConsigneeFiles'
import { findResource } from '@/resources'

export function ConsigneePage() {
  const resource = findResource('consignees')
  if (!resource) return null
  return (
    <ResourcePage
      resource={resource}
      extraColumn={{
        title: '相关文件',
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
