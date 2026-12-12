import { appsInfoApi } from '@/api/entities'
import RemoteEntitySelect, { type EntitySelectProps } from '@/components/RemoteEntitySelect'
import { appLabel, type AppOption } from '@/components/appsUser'

export default function AppSelect(props: EntitySelectProps) {
  return (
    <RemoteEntitySelect<AppOption>
      {...props}
      api={appsInfoApi}
      entityName="应用"
      placeholder="请选择应用，可搜索名称或编号"
      getLabel={appLabel}
    />
  )
}
