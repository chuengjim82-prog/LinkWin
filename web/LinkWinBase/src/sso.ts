import { createSso } from '../../shared/sso'

export const sso = createSso(
  'BASE',
  import.meta.env.VITE_API_BASE_URL || '',
  import.meta.env.VITE_OTHER_APP_URL
)
