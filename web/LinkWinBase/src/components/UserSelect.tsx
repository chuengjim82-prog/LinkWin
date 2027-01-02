import useLanguage from '@shared/i18n/useLanguage'
import { userApi } from '@/api/Auth/User'
import RemoteEntitySelect, { type EntitySelectProps } from './RemoteEntitySelect'
import { userLabel, type UserOption } from './appsUser'

export default function UserSelect(props: EntitySelectProps) {
  const { ui } = useLanguage()
  return (
    <RemoteEntitySelect<UserOption>
      {...props}
      api={userApi}
      entityName={ui('Form.User')}
      placeholder={ui('Form.FindUser')}
      getLabel={userLabel}
    />
  )
}
