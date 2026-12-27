import { useState } from 'react'
import { Button, Checkbox, ConfigProvider, Empty, Input, Select, Tag } from 'antd'
import { SearchOutlined } from '@ant-design/icons'
import EditorDrawer from '@shared/components/EditorDrawer'
import useLanguage from '@shared/i18n/useLanguage'
import type { GrantInput, ManagedApp, Member } from '@/types/Auth/Access'
import styles from './GrantDrawer.module.css'

type Props = {
  app: ManagedApp
  candidates: Member[]
  empty: string
  value: GrantInput
  onChange: (input: GrantInput) => void
  picked: number[]
  onPick: (ids: number[]) => void
  saving: boolean
  onCancel: () => void
  onConfirm: () => void
}

export default function GrantDrawer({
  app,
  candidates,
  empty,
  value,
  onChange,
  picked,
  onPick,
  saving,
  onCancel,
  onConfirm
}: Props) {
  const {
    ui,
    reference: { text }
  } = useLanguage()
  const [keyword, setKeyword] = useState('')
  const query = keyword.trim().toLowerCase()
  const visible = candidates.filter((row) =>
    (row.userName + ' ' + row.nickName).toLowerCase().includes(query)
  )
  const selected = new Set(picked)
  const count = visible.filter((row) => selected.has(row.id)).length
  function toggle(rows: Member[], checked: boolean) {
    const next = new Set(picked)
    for (const row of rows) {
      if (checked) next.add(row.id)
      else next.delete(row.id)
    }
    onPick([...next])
  }

  return (
    <EditorDrawer
      title={text('AppsUser.Add') + ' · ' + app.name}
      width={640}
      mobileDrawer
      saving={saving}
      onCancel={onCancel}
      footerStart={
        candidates.length > 0 && (
          <div className={styles.tools}>
            <Checkbox
              disabled={saving || !visible.length}
              checked={count > 0 && count === visible.length}
              indeterminate={count > 0 && count < visible.length}
              onChange={(e) => toggle(visible, e.target.checked)}
            >
              {text('AppsUser.SelectResults')}
            </Checkbox>
            <span aria-live="polite">{text('AppsUser.Selected', { count: picked.length })}</span>
            <Button
              type="link"
              size="small"
              disabled={saving || !picked.length}
              onClick={() => onPick([])}
            >
              {ui('Button.Clear')}
            </Button>
          </div>
        )
      }
      submit={
        <Button type="primary" loading={saving} disabled={!picked.length} onClick={onConfirm}>
          {ui('Button.Confirm')}
        </Button>
      }
    >
      {!candidates.length ? (
        <Empty description={empty} />
      ) : (
        <ConfigProvider componentDisabled={saving}>
          <div className={styles.content}>
            {app.canDelegate && (
              <Select
                prefix={text('AppsUser.Type')}
                aria-label={text('AppsUser.Type')}
                value={value.isAdmin ? 'admin' : 'standard'}
                options={[
                  { value: 'standard', label: text('AppsUser.Standard') },
                  { value: 'admin', label: text('AppsUser.Admin') }
                ]}
                onChange={(level) => onChange({ ...value, isAdmin: level === 'admin' })}
              />
            )}
            <div className={styles.dates}>
              {(['begDate', 'endDate'] as const).map((key) => {
                const label = ui(key === 'begDate' ? 'Form.StartDate' : 'Form.EndDate')
                return (
                  <Input
                    key={key}
                    prefix={label}
                    aria-label={label}
                    type="date"
                    value={value[key] ?? ''}
                    onChange={(e) => onChange({ ...value, [key]: e.target.value || null })}
                  />
                )
              })}
            </div>
            <Input
              allowClear
              prefix={<SearchOutlined />}
              placeholder={text('AppsUser.Search')}
              aria-label={text('AppsUser.Search')}
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
            />
            <div className={styles.list} role="group" aria-label={text('AppsUser.Pick')}>
              {visible.map((row) => (
                <Checkbox
                  key={row.id}
                  aria-label={row.userName}
                  checked={selected.has(row.id)}
                  onChange={(e) => toggle([row], e.target.checked)}
                >
                  <span className={styles.account}>
                    <span>
                      <strong>{row.userName}</strong>
                      <small>
                        #{row.id}
                        {row.nickName && ' · ' + row.nickName}
                      </small>
                    </span>
                    <Tag color={row.isActived ? 'blue' : 'default'}>
                      {text(row.isActived ? 'AppsUser.Enabled' : 'AppsUser.Disabled')}
                    </Tag>
                  </span>
                </Checkbox>
              ))}
              {!visible.length && <Empty description={text('AppsUser.NoMatch')} />}
            </div>
          </div>
        </ConfigProvider>
      )}
    </EditorDrawer>
  )
}
