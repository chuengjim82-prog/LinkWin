import useLanguage from '@shared/i18n/useLanguage'
import { useEffect, useEffectEvent, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ApiError } from '@/api'
import { loadSeaOptions } from '@/api/Order/SeaOrder'
import type { Options } from '@/types/Order/SeaOrder'
import { statusTabs } from './model'

const empty: Options = {
  statuses: [],
  customers: [],
  types: [],
  suppliers: [],
  custAgents: [],
  carriers: [],
  customs: [],
  consignees: [],
  ports: [],
  fees: [],
  products: [],
  canApprove: false
}

export default function useSeaOptions() {
  const { langCode } = useLanguage()
  const navigate = useNavigate()
  const login = useEffectEvent(() => void navigate('/login', { replace: true }))
  const [options, setOptions] = useState(empty)
  const [attempt, setAttempt] = useState(0)
  const [issue, setIssue] = useState<'request' | 'missing' | 'empty'>()
  const [settled, setSettled] = useState<{ langCode: string; attempt: number }>()
  const loading = settled?.langCode !== langCode || settled.attempt !== attempt

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller
    loadSeaOptions(signal)
      .then((value) => {
        if (signal.aborted) return
        const supplied = Array.isArray(value.statuses)
        const data = { ...empty, ...value, statuses: supplied ? value.statuses : [] }
        const available = statusTabs(data, {})
        setOptions(data)
        setIssue(
          !supplied
            ? 'missing'
            : available.some((s) => s.StatusLevel === 1) &&
                available.some((s) => s.StatusLevel === 2)
              ? undefined
              : 'empty'
        )
      })
      .catch((error: unknown) => {
        if (signal.aborted) return
        if (error instanceof ApiError && error.status === 401) login()
        else setIssue('request')
      })
      .finally(() => {
        if (!signal.aborted) setSettled({ langCode, attempt })
      })
    return () => controller.abort()
  }, [langCode, attempt])

  function reload() {
    setAttempt((n) => n + 1)
  }
  return { options, issue, loading, reload }
}
