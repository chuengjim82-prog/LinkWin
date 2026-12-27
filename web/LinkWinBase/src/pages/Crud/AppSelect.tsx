import useLanguage from '@shared/i18n/useLanguage'
import { appsInfoApi } from '@/api/Auth/AppsInfo'
import RemoteEntitySelect, { type EntitySelectProps } from '@/components/RemoteEntitySelect'
import { appLabel, type AppOption } from '@/components/appsUser'

export default function AppSelect(props: EntitySelectProps) {
  const { reference } = useLanguage()
  return (
    <RemoteEntitySelect<AppOption>
      {...props}
      api={appsInfoApi}
      application
      entityName={reference.text('AppsMenu.appsId')}
      placeholder={reference.text('AppsMenu.SelectApp')}
      getLabel={appLabel}
    />
  )
}
