import { optionsCache } from './api/optionCache'
import { createSso } from '../../shared/sso'

export const sso = createSso(
  'BZSS',
  import.meta.env.VITE_API_BASE_URL || '',
  import.meta.env.VITE_OTHER_APP_URL,
  () => optionsCache.invalidate()
)
