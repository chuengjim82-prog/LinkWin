import { optionsCache } from '@/api/Common/OptionCache'
import { createSso } from '../../shared/sso'

export const sso = createSso('FMIS', import.meta.env.VITE_API_BASE_URL || '', () =>
  optionsCache.invalidate()
)
