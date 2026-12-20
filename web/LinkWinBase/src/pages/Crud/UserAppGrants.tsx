import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Button, Checkbox } from 'antd'
import FormSection from '@shared/components/FormSection'
import { fetchUserAppOptions } from '@/api/auth'
import type { UserAppOption } from '@/types/auth'
import styles from './Crud.module.css'

interface Props {
  userId: number | null
  disabled: boolean
  value?: number[]
  onChange?: (ids: number[] | undefined) => void
}

export default function UserAppGrants({ userId, disabled, value, onChange }: Props) {
  const { ui } = useLanguage()
  const [apps, setApps] = useState<UserAppOption[]>()
  const [loading, setLoading] = useState(false)
  const [failed, setFailed] = useState(false)

  async function load() {
    if (loading || disabled) return
    setLoading(true)
    setFailed(false)
    try {
      setApps(await fetchUserAppOptions(userId))
    } catch {
      setFailed(true)
    } finally {
      setLoading(false)
    }
  }

  const original = apps?.filter((app) => app.granted).map((app) => app.id) ?? []
  return (
    <div className={styles.grants}>
      <FormSection
        title="系统授权"
        disabled={disabled}
        summary={apps ? '已选 ' + (value ?? original).length + ' 项' : undefined}
        onOpenChange={(open) => {
          if (open && !apps) void load()
        }}
      >
        {loading && <p role="status">正在加载应用列表…</p>}
        {failed && (
          <div role="alert">
            应用列表加载失败
            <Button type="link" disabled={disabled} onClick={() => void load()}>
              {ui('Button.TryAgain')}
            </Button>
          </div>
        )}
        {apps?.length === 0 && <p role="status">暂无可授权的应用</p>}
        {apps && apps.length > 0 && (
          <fieldset aria-label="系统授权">
            <Checkbox.Group<number>
              className={styles.grantOptions ?? ''}
              disabled={disabled}
              value={value ?? original}
              options={apps.map(({ id, appsName, appsCode }) => ({
                value: id,
                label:
                  appsName && appsCode
                    ? `${appsName}（${appsCode}）`
                    : appsName || appsCode || `应用 ${id}`
              }))}
              onChange={(ids) => {
                const unchanged =
                  ids.length === original.length && ids.every((id) => original.includes(id))
                onChange?.(unchanged ? undefined : ids)
              }}
            />
          </fieldset>
        )}
      </FormSection>
    </div>
  )
}
