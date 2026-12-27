import useLanguage from '@shared/i18n/useLanguage'
import { useState } from 'react'
import { Button, Checkbox, Input } from 'antd'
import FormSection from '@shared/components/FormSection'
import { fetchUserAppOptions } from '@/api/Auth/Login'
import type { UserAppOption, UserGrant } from '@/types/Auth/User'
import styles from './Crud.module.css'

interface Props {
  userId: number | null
  disabled: boolean
  value?: UserGrant[]
  onChange?: (ids: UserGrant[]) => void
}

export default function UserAppGrants({ userId, disabled, value, onChange }: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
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

  const selected =
    value ??
    apps
      ?.filter((a) => a.granted)
      .map((a) => ({
        appsId: a.id,
        isAdmin: a.isAdmin ?? false,
        begDate: a.begDate?.slice(0, 10) ?? null,
        endDate: a.endDate?.slice(0, 10) ?? null
      })) ??
    []
  function change(id: number, next: UserGrant | null) {
    const rest = selected.filter((a) => a.appsId !== id)
    onChange?.(next ? [...rest, next] : rest)
  }
  return (
    <div className={styles.grants}>
      <FormSection
        title={text('User.Grants')}
        disabled={disabled}
        summary={apps ? text('User.Selected', { count: selected.length }) : undefined}
        onOpenChange={(open) => {
          if (open && !apps) void load()
        }}
      >
        {loading && <p role="status">{text('User.LoadingApps')}</p>}
        {failed && (
          <div role="alert">
            {text('User.LoadFailed')}
            <Button type="link" disabled={disabled} onClick={() => void load()}>
              {ui('Button.TryAgain')}
            </Button>
          </div>
        )}
        {apps?.length === 0 && <p role="status">{text('User.EmptyApps')}</p>}
        {apps && apps.length > 0 && (
          <fieldset aria-label={text('User.Grants')}>
            {apps.map((app) => {
              const row = selected.find((a) => a.appsId === app.id)
              const name = app.appsName || app.appsCode || String(app.id)
              return (
                <div key={app.id} className={styles.grantLine}>
                  <Checkbox
                    disabled={disabled}
                    checked={!!row}
                    onChange={(e) =>
                      change(
                        app.id,
                        e.target.checked
                          ? { appsId: app.id, isAdmin: false, begDate: null, endDate: null }
                          : null
                      )
                    }
                  >
                    {name}
                  </Checkbox>
                  {row && (
                    <>
                      <Checkbox
                        disabled={disabled}
                        checked={row.isAdmin}
                        onChange={(e) => change(app.id, { ...row, isAdmin: e.target.checked })}
                      >
                        {text('AppsUser.Admin')}
                      </Checkbox>
                      <label>
                        {ui('Form.StartDate')}
                        <Input
                          type="date"
                          value={row.begDate ?? ''}
                          disabled={disabled}
                          onChange={(e) =>
                            change(app.id, { ...row, begDate: e.target.value || null })
                          }
                        />
                      </label>
                      <label>
                        {ui('Form.EndDate')}
                        <Input
                          type="date"
                          min={row.begDate ?? undefined}
                          value={row.endDate ?? ''}
                          disabled={disabled}
                          onChange={(e) =>
                            change(app.id, { ...row, endDate: e.target.value || null })
                          }
                        />
                      </label>
                    </>
                  )}
                </div>
              )
            })}
          </fieldset>
        )}
      </FormSection>
    </div>
  )
}
