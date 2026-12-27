import useLanguage from '@shared/i18n/useLanguage'
import { LocationError, listLocations, locationPath } from '@/api/Basc/Location'
import type { LocationKind, LocationRow } from '@/types/Basc/Location'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'

export function useLocationList<K extends LocationKind>(
  kind: K,
  enabled: boolean,
  countryId?: number | null
) {
  const navigate = useNavigate()
  const {
    reference: { text },
    ui
  } = useLanguage()
  const [result, setResult] = useState<{ key: string; rows?: LocationRow[K][]; error?: unknown }>()
  const [attempt, setAttempt] = useState(0)

  const endpoint = locationPath(kind, countryId)
  const key = endpoint + ':' + attempt
  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    listLocations(kind, endpoint)
      .then((items) => {
        if (!cancelled) setResult({ key, rows: items })
      })
      .catch((reason) => {
        if (cancelled) return
        if (reason instanceof ApiError && reason.status === 401) {
          void navigate('/login', { replace: true })
          return
        }
        setResult({ key, error: reason ?? true })
      })
    return () => {
      cancelled = true
    }
  }, [kind, enabled, endpoint, key, navigate])

  function retry() {
    setAttempt((current) => current + 1)
  }

  const current = enabled && result?.key === key ? result : undefined
  const reason = current?.error
  const error =
    reason instanceof LocationError
      ? text(reason.key, {
          name: text(kind === 'country' ? 'Customer.countryId' : 'Customer.cityName')
        })
      : reason instanceof Error
        ? reason.message
        : reason
          ? ui('Message.LoadFailed')
          : ''
  return { rows: current?.rows, error, retry }
}
