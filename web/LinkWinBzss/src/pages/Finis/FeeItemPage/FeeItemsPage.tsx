import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadAll } from '@/api/loadAll'
import type { ResourceDef } from '@/resources'
import { ResourcePage } from '@/components/Resource/ResourcePage'

type Unit = { id: number; names: Record<string, string>; displayName: string; isActived: boolean }

function unitOption(
  unit: Unit,
  code: string,
  fallback: string,
  text: ReturnType<typeof useLanguage>['reference']['text']
) {
  const name =
    unit.names[code] ||
    unit.names[fallback] ||
    unit.names.zh ||
    unit.displayName ||
    text('FeeUnit.Unavailable')
  return {
    value: unit.id,
    label: unit.isActived ? name : text('FeeUnit.Disabled', { name }),
    searchText: Object.values(unit.names).join(' '),
    disabled: !unit.isActived || unit.id > 2147483647
  }
}

export default function FeeItemsPage({
  resource,
  revision
}: {
  resource: ResourceDef
  revision: number
}) {
  const navigate = useNavigate()
  const {
    ui,
    langCode,
    defaultCode,
    reference: { text }
  } = useLanguage()
  const [units, setUnits] = useState<Unit[]>()
  const options = units?.map((unit) => unitOption(unit, langCode, defaultCode, text))
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setUnits(undefined)
    setFailed(false)
    loadAll<Unit>('/bzss/api/finis/fee-unit', {}, controller.signal)
      .then((units) => {
        if (controller.signal.aborted) return
        setUnits(units)
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
        else {
          setFailed(true)
          setUnits([])
        }
      })
    return () => controller.abort()
  }, [revision, retry, navigate])

  const fields = resource.fields.map((field) =>
    field.name === 'feeUnitId' ? { ...field, options } : field
  )
  return (
    <>
      {failed && (
        <Alert
          type="error"
          title={text('FeeUnit.Failed')}
          action={
            <Button size="small" onClick={() => setRetry((n) => n + 1)}>
              {ui('Button.Reload')}
            </Button>
          }
        />
      )}
      <ResourcePage
        columnWidths={columnWidths}
        cardHeader={cardHeader}
        resource={{ ...resource, fields }}
      />
    </>
  )
}
