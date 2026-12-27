import { useEffect, useState } from 'react'
import { managedApps, members } from '@/api/Auth/Access'
import type { ManagedApp, Member } from '@/types/Auth/Access'

export type AppMember = Member & { app: ManagedApp }

export default function useAppMembers(id: number, version: number) {
  const [apps, setApps] = useState<ManagedApp[]>([])
  const [rows, setRows] = useState<AppMember[]>([])
  const [result, setResult] = useState<{ id: number; version: number; failed: boolean }>()
  const current = result?.id === id && result.version === version
  useEffect(() => {
    const req = new AbortController()
    managedApps(req.signal)
      .then(async (list) => {
        if (req.signal.aborted) return
        const active = list.find((a) => a.id === id) ?? list[0]
        if (!active) throw Error()
        setApps(list)
        const groups = await Promise.all(
          (id === 0 ? list : [active]).map(async (app) => {
            const users = await members(app.id, req.signal)
            return users.map((user) => ({ ...user, app }))
          })
        )
        if (req.signal.aborted) return
        setRows(groups.flat())
        setResult({ id, version, failed: false })
      })
      .catch(() => {
        if (!req.signal.aborted) setResult({ id, version, failed: true })
      })
    return () => req.abort()
  }, [id, version])
  return { apps, rows, ready: current && !result.failed, failed: current && result.failed }
}
