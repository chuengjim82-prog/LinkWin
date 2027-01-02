import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import useLanguage from '@shared/i18n/useLanguage'
import { ApiError } from '@/api'
import { loadRoutePorts } from '@/api/Base/DlvRoute'
import { loadDeliveryRoutes, loadCityStations } from '@/api/Base/DlvStation'
import type { DeliveryOption } from '@/types/Base/DlvStation'

type Source =
  { kind: 'routes'; revision: number } | { kind: 'ports' | 'stations'; id: number | undefined }

export function useDeliveryOptions(source: Source) {
  const { kind } = source
  const id = source.kind === 'routes' ? source.revision : source.id
  const navigate = useNavigate()
  const { langCode, defaultCode, ui } = useLanguage()
  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{ key: string; rows?: DeliveryOption[]; error?: boolean }>()
  const key = kind + ':' + id + ':' + attempt

  useEffect(() => {
    if (id === undefined) return
    const ctrl = new AbortController()
    const request =
      kind === 'routes'
        ? loadDeliveryRoutes(ctrl.signal)
        : kind === 'ports'
          ? loadRoutePorts(id, ctrl.signal)
          : loadCityStations(id, ctrl.signal)
    request
      .then((rows) => {
        if (!ctrl.signal.aborted) setResult({ key, rows })
      })
      .catch((e) => {
        if (ctrl.signal.aborted) return
        if (e instanceof ApiError && e.status === 401) void navigate('/login', { replace: true })
        else setResult({ key, error: true })
      })
    return () => ctrl.abort()
  }, [id, kind, key, navigate])

  const current = result?.key === key ? result : undefined
  const options = current?.rows?.map(({ id, code, names, displayName, cityNames }) => ({
    value: id,
    label: [
      code,
      cityNames?.[langCode] || cityNames?.[defaultCode] || cityNames?.zh,
      names[langCode] || names[defaultCode] || names.zh || displayName
    ]
      .filter(Boolean)
      .join(' · '),
    search: [code, ...Object.values(names), ...Object.values(cityNames ?? {})].join(' ')
  }))
  return {
    options,
    error: current?.error ? ui('Message.LoadFailed') : '',
    retry: () => setAttempt((n) => n + 1)
  }
}
