import { createSso } from '../../shared/sso'

export const sso = createSso('BASE', import.meta.env.VITE_API_BASE_URL || '')
