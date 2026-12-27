import useLanguage from '@shared/i18n/useLanguage'
import { usePageSize } from '@shared/hooks/useListPreferences'
import { useState, useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Alert, Button, Spin } from 'antd'
import type { UserDto } from '@/types/Auth/User'
import PermissionDrawer from './PermissionDrawer'
import { usePageTitle } from '@/branding'
import { userResource } from '@/resources/definitions'
import { userToForm, type UserForm } from '@/resources/forms/auth'
import { loadDirectory } from '@/api/Auth/Organization'
import ResourceCrudPage from '@/pages/Crud/ResourceCrudPage'
import { columns } from './DesktopTable'
import { mobileCard } from './MobileCards'
import styles from './index.module.css'
export default function UserPage() {
  const language = useLanguage()
  const {
    reference: { text }
  } = language
  const [target, setTarget] = useState<UserDto>()
  const diagnose = (row: UserDto) => (
    <Button
      type="link"
      onClick={(event) => {
        event.stopPropagation()
        setTarget(row)
      }}
    >
      {text('User.Inspect')}
    </Button>
  )
  usePageTitle(text('User.Manage'))
  const [params] = useSearchParams()
  const employee = Number(params.get('employee'))
  const [size, setSize] = usePageSize('/auth/user')
  const [entry, setEntry] = useState<{ id: number; form?: UserForm }>()
  useEffect(() => {
    if (!employee) return
    const request = new AbortController()
    loadDirectory(request.signal)
      .then((data) => {
        const row = data.employees.find((e) => e.id === employee && !e.authUserId)
        if (!request.signal.aborted)
          setEntry(
            row
              ? {
                  id: employee,
                  form: {
                    ...userToForm(),
                    employeeId: row.id,
                    userName: row.empCode,
                    nickName: row.empName,
                    phone: row.phone,
                    email: row.email,
                    isActived: row.empStatus === 1
                  }
                }
              : { id: employee }
          )
      })
      .catch(() => {
        if (!request.signal.aborted) setEntry({ id: employee })
      })
    return () => request.abort()
  }, [employee])
  if (employee && entry?.id !== employee)
    return (
      <div className={styles.loading}>
        <Spin />
      </div>
    )
  if (employee && !entry?.form) return <Alert type="warning" title={text('User.CheckEmployee')} />
  return (
    <>
      <ResourceCrudPage
        key={employee}
        resource={{
          ...userResource,
          relations: {
            ...userResource.relations,
            languageName: (row) =>
              row.language &&
              language.languages.length &&
              !language.languages.some((item) => item.language === row.language)
                ? text('User.InactiveLanguage')
                : row.languageName
          },
          readOnlyReason: (row) =>
            userResource.readOnlyReason(row) ? text('User.ReadOnly') : undefined
        }}
        size={size}
        onSizeChange={setSize}
        extraColumns={[
          { key: 'diagnose', title: text('User.Inspect'), width: 120, render: diagnose },
          ...columns(language)
        ]}
        mobileCard={(row, actions) =>
          mobileCard(
            row,
            <>
              {diagnose(row)}
              {actions}
            </>,
            language
          )
        }
        initialCreate={employee ? entry?.form : undefined}
      />
      {target && <PermissionDrawer user={target} onClose={() => setTarget(undefined)} />}
    </>
  )
}
