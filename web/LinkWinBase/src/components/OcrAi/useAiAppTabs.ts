import useLanguage from '@shared/i18n/useLanguage'
import { fetchGrantedApps } from '@/api/Auth/Login'
import { useLookup } from '@/hooks/useLookup'
import type { Query } from '@/types/OcrAi/Common'

export function useAiAppTabs(appId: Query['appId'], change: (patch: Partial<Query>) => void) {
  const { ui } = useLanguage()
  const apps = useLookup(fetchGrantedApps, ui('Message.AppsFailed'))
  return {
    tabs: {
      'aria-label': ui('Form.App'),
      activeKey: String(appId ?? 'all'),
      items: [
        { key: 'all', label: ui('Form.AllApps') },
        ...(apps.data ?? []).map((app) => ({
          key: String(app.id),
          label: app.appsName.trim() || app.appsCode || String(app.id)
        }))
      ],
      onChange: (key: string) => change({ appId: key === 'all' ? undefined : Number(key) })
    },
    failure: apps.failure
  }
}
