import { useSyncExternalStore } from 'react'
import { getLanguage, subscribe } from './languageStore'
export { getLanguage, reloadLanguage, setGuestLanguage } from './languageStore'
export default function useLanguage() {
  return useSyncExternalStore(subscribe, getLanguage)
}
