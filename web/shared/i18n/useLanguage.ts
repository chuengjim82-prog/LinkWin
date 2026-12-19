import { useSyncExternalStore } from 'react'
import { sso } from '@/sso'
import type { LanguageOption, LanguageResources, Login } from '../sso'

type Labels = Record<string, [string, string, string]>
const common: Labels = {
  Language: ['切换语言', 'Change language', 'تغيير اللغة'],
  Follow: ['跟随系统默认语言', 'Use system default', 'اتباع لغة النظام'],
  Failed: [
    '语言加载失败，请重试',
    'Could not load languages. Try again.',
    'تعذّر تحميل اللغات. أعد المحاولة.'
  ],
  SaveFailed: [
    '切换语言失败，请重试',
    'Could not change language. Try again.',
    'تعذّر تغيير اللغة. أعد المحاولة.'
  ],
  SwitchApp: ['切换系统', 'Switch app', 'تبديل التطبيق'],
  Account: ['账号菜单', 'Account menu', 'قائمة الحساب'],
  Logout: ['退出登录', 'Sign out', 'تسجيل الخروج'],
  Navigation: ['打开导航菜单', 'Open navigation', 'فتح قائمة التنقل'],
  Expand: ['展开菜单', 'Expand menu', 'توسيع القائمة'],
  Collapse: ['收起菜单', 'Collapse menu', 'طي القائمة'],
  Theme: ['切换主题', 'Change theme', 'تغيير المظهر'],
  system: ['跟随系统', 'System', 'النظام'],
  light: ['浅色主题', 'Light', 'فاتح'],
  dark: ['深色主题', 'Dark', 'داكن'],
  Save: ['保存', 'Save', 'حفظ'],
  Cancel: ['取消', 'Cancel', 'إلغاء'],
  Back: ['返回', 'Back', 'رجوع'],
  Create: ['新增', 'Add', 'إضافة'],
  Edit: ['编辑', 'Edit', 'تعديل'],
  Delete: ['删除', 'Delete', 'حذف'],
  ConfirmDelete: ['确认删除？', 'Delete this record?', 'هل تريد حذف هذا السجل؟'],
  Search: ['查询', 'Search', 'بحث'],
  Empty: ['暂无数据', 'No data', 'لا توجد بيانات'],
  Actions: ['操作', 'Actions', 'الإجراءات'],
  Loading: ['正在加载…', 'Loading…', 'جارٍ التحميل…'],
  NoApps: ['暂无其他可切换的系统', 'No other apps available', 'لا توجد تطبيقات أخرى'],
  Retry: ['加载失败，请重新展开', 'Reopen to retry', 'أعد الفتح للمحاولة مجددًا'],
  InvalidUrl: ['（网址未配置或无效）', ' (invalid URL)', ' (رابط غير صالح)']
}

function snapshot(login: Login | null, resources: LanguageResources, languages: LanguageOption[]) {
  const langCode = login?.langCode || 'zh'
  const base = langCode.toLowerCase().split('-')[0]
  const index = base === 'ar' ? 2 : base === 'en' ? 1 : 0
  function t(area: string, code: string, fallback?: string) {
    const value = resources?.[area]?.[code]
    if (typeof value === 'string' && value.trim()) return value
    return (area === 'Common.Button' ? common[code]?.[index] : undefined) ?? fallback ?? code
  }
  return {
    langCode,
    base,
    language: login?.language,
    langName: login?.langName || '中文',
    preference: login?.languagePreference,
    rtl: login?.isFromRtl ?? false,
    languages,
    defaultCode: languages.find((l) => l.isDefault)?.langCode ?? 'zh',
    t,
    label: (code: string) => t('Common.Button', code)
  }
}

const listeners = new Set<() => void>()
let active = sso.read()
let resources: LanguageResources = {}
let languages: LanguageOption[] = []
let state = snapshot(active, resources, languages)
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

function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export default function useLanguage() {
  return useSyncExternalStore(subscribe, () => state)
}
export { sync as reloadLanguage }
