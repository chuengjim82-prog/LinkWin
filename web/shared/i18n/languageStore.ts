import { currentZone, setZonePreference } from '../timeZone'
import { referenceTexts } from './reference'
import { common, formatText, type CommonKey, type Parameters } from './common'
import { sso } from '@/sso'
import type { LanguageOption, LanguageResources, Login } from '../sso'

function isCommonKey(key: string): key is CommonKey {
  return Object.hasOwn(common, key)
}

type GuestLanguage = 'zh' | 'en' | 'ar'
let guestLanguage: GuestLanguage = 'zh'
function snapshot(login: Login | null, resources: LanguageResources, languages: LanguageOption[]) {
  setZonePreference(login?.timeZone)
  const langCode = login?.langCode || (login ? 'zh' : guestLanguage)
  const base = langCode.toLowerCase().split('-')[0]
  const index = base === 'ar' ? 2 : base === 'en' ? 1 : 0
  function t(area: string, code: string, fallback?: string) {
    const value = resources?.[area]?.[code]
    if (typeof value === 'string' && value.trim()) return value
    const key = area.startsWith('Common.') ? area.slice(7) + '.' + code : ''
    return (isCommonKey(key) ? common[key][index] : undefined) ?? fallback ?? code
  }
  function ui(key: CommonKey, params?: Parameters) {
    const [group, code] = key.split('.')
    return formatText(t('Common.' + group, code ?? key), params)
  }
  function actionName(action: string, name: string) {
    return name ? ui('Form.ActionNamed', { action, name }) : action
  }
  return {
    langCode,
    base,
    language: login?.language,
    langName: login?.langName || '中文',
    preference: login?.languagePreference,
    timeZone: currentZone(),
    zonePreference: login?.timeZone ?? null,
    rtl: login?.isFromRtl ?? base === 'ar',
    languages,
    defaultCode: languages.find((l) => l.isDefault)?.langCode ?? 'zh',
    t,
    ui,
    actionName,
    reference: referenceTexts(t, index),
    menuLabel: (node: { menuCode?: string; menuName: string; names?: Record<string, string> }) => {
      const names = node.names
      if (names?.zh) {
        const fallback = languages.find((l) => l.isDefault)?.langCode ?? 'zh'
        return names[langCode] || names[fallback] || names.zh
      }
      return node.menuCode ? t('Common.Menu', node.menuCode, node.menuName) : node.menuName
    },
    label: (code: string) => t('Common.Button', code)
  }
}

const listeners = new Set<() => void>()
let active = sso.read()
let resources: LanguageResources = {}
let languages: LanguageOption[] = []
let state = snapshot(active, resources, languages)
sso.setMessageResolver(
  (key) => state.ui(key),
  () => state.langCode
)
let sequence = 0
function publish() {
  state = snapshot(active, resources, languages)
  listeners.forEach((listener) => listener())
}
function sync() {
  const next = sso.read()
  const revision = ++sequence
  const changed = next?.userName !== active?.userName || next?.langCode !== active?.langCode
  active = next
  if (changed) {
    resources = {}
    languages = []
  }
  publish()
  if (!next?.langCode) return
  // 每次会话变更只拉一次，静态弹层和主树共享结果。丢弃上次会话的在途响应。
  void Promise.allSettled([sso.resources(), sso.languages()]).then(([texts, options]) => {
    if (revision !== sequence) return
    if (texts.status === 'fulfilled') resources = texts.value
    if (options.status === 'fulfilled' && Array.isArray(options.value)) languages = options.value
    publish()
  })
}
sso.subscribe(sync)
sync()

export function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function setGuestLanguage(code: GuestLanguage) {
  if (active || guestLanguage === code) return
  guestLanguage = code
  publish()
}
export function getLanguage() {
  return state
}
export { sync as reloadLanguage }
