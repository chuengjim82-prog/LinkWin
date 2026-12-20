import { createSso } from '../../shared/sso'

export const appsCode = 'BASE'
export const sso = createSso(appsCode, import.meta.env.VITE_API_BASE_URL || '')
