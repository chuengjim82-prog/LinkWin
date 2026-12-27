import { loadFeeUnits } from '@/api/Finis/FeeUnit'
import type { Unit } from '@/types/Finis/FeeUnit'
import { columnWidths } from './DesktopTable'
import { cardHeader } from './MobileCards'
import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import type { ResourceDef } from '@/resources'
import { ResourcePage } from '@/components/Resource/ResourcePage'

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
  const [retry, setRetry] = useState(0)
  const [result, setResult] = useState<{
    revision: typeof revision
    retry: number
    units: Unit[]
    failed: boolean
  }>()
  const current = result?.revision === revision && result?.retry === retry ? result : undefined
  const units = current?.units
  const failed = current?.failed
  const options = units?.map((unit) => unitOption(unit, langCode, defaultCode, text))

  useEffect(() => {
    const controller = new AbortController()

    loadFeeUnits(controller.signal)
      .then((units) => {
        if (controller.signal.aborted) return
        setResult({ revision, retry, units, failed: false })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401)
          void navigate('/login', { replace: true })
        else {
          setResult({ revision, retry, units: [], failed: true })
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
