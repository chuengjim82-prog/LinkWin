import { useEffect, useState } from 'react'
import { Alert, Button } from 'antd'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadAll } from '@/api/loadAll'
import type { ResourceDef, FieldDef } from '@/resources'
import { ResourcePage } from './ResourcePage'

type Unit = { id: number; nameCn: string; nameEn: string; nameAr: string; isActived: boolean }

function unitOption(unit: Unit) {
  return {
    value: unit.id,
    label:
      [unit.nameCn, unit.nameEn, unit.nameAr].filter(Boolean).join(' / ') +
      (unit.isActived ? '' : '（停用）'),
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
  const [options, setOptions] = useState<FieldDef['options']>()
  const [failed, setFailed] = useState(false)
  const [retry, setRetry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    setOptions(undefined)
    setFailed(false)
    loadAll<Unit>('/bzss/api/base/fee-unit', {}, controller.signal)
      .then((units) => {
        if (controller.signal.aborted) return
        setOptions(units.map(unitOption))
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        if (error instanceof ApiError && error.status === 401) navigate('/login', { replace: true })
        else {
          setFailed(true)
          setOptions([])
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
