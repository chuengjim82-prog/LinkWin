import useLanguage from '@shared/i18n/useLanguage'
import { departmentApi } from '@/api/Auth/Department'
import RemoteEntitySelect, { type EntitySelectProps } from './RemoteEntitySelect'
import { departmentLabel, type Department } from './department'

export default function DepartmentSelect(props: EntitySelectProps) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  return (
    <RemoteEntitySelect<Department>
      {...props}
      api={departmentApi}
      entityName={text('Department.Unit')}
      placeholder={ui('Form.FindDepartment')}
      getLabel={departmentLabel}
    />
  )
}
