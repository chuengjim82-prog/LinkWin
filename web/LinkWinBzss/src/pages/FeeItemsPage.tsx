import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadAll } from '@/api/loadAll'
import type { ResourceDef } from '@/resources'
import { ResourcePage } from './ResourcePage'

type Unit = { id: number; names: Record<string, string>; displayName: string; isActived: boolean }

function unitOption(unit: Unit, code: string, fallback: string) {
  const name =
    unit.names[code] || unit.names[fallback] || unit.names.zh || unit.displayName || '单位不可用'
  return {
    value: unit.id,
    label: name + (unit.isActived ? '' : '（停用）'),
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
  const { langCode, defaultCode } = useLanguage()
  const [units, setUnits] = useState<Unit[]>()
  const options = units?.map((unit) => unitOption(unit, langCode, defaultCode))
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setUnits(undefined)
    setFailed(false)
    loadAll<Unit>('/bzss/api/base/fee-unit', {}, controller.signal)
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
          title="费用单位加载失败"
          action={
            <Button size="small" onClick={() => setRetry((n) => n + 1)}>
              重新加载
            </Button>
          }
        />
      )}
      <ResourcePage resource={{ ...resource, fields }} />
    </>
  )
}
