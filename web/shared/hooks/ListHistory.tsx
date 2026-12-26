import {
  createContext,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
  type RefObject
} from 'react'

// 仅保留工作区内最近的历史条目。新导航有独立的 key，退出登录后释放整个缓存。
function createHistory() {
  const entries = new Map<string, Map<string, unknown>>()
  return {
    read(entry: string, name: string) {
      return entries.get(entry)?.get(name)
    },
    save(entry: string, name: string, value: unknown) {
      const record = entries.get(entry) ?? new Map<string, unknown>()
      record.set(name, value)
      entries.delete(entry)
      entries.set(entry, record)
      if (entries.size > 40) entries.delete(entries.keys().next().value!)
    }
  }
}
const History = createContext<{ entry: string; store: ReturnType<typeof createHistory> } | null>(
  null
)
export function ListHistory({ entry, children }: { entry: string; children: ReactNode }) {
  const [store] = useState(createHistory)
  const value = useMemo(() => ({ entry, store }), [entry, store])
  return <History.Provider value={value}>{children}</History.Provider>
}

export function useListState<T>(name: string, initial: T | (() => T)) {
  const history = useContext(History)
  const [value, setValue] = useState<T>(() => {
    const previous = history?.store.read(history.entry, name)
    if (previous !== undefined) return previous as T
    return typeof initial === 'function' ? (initial as () => T)() : initial
  })
  useLayoutEffect(() => {
    history?.store.save(history.entry, name, value)
  }, [history, name, value])
  return [value, setValue] as const
}

export function useListScroll(
  viewport: RefObject<HTMLDivElement | null>,
  key: string | undefined,
  ready: boolean,
  mobile: boolean
) {
  const history = useContext(History)
  const restored = useRef<string>('')
  useLayoutEffect(() => {
    const node = viewport.current
    if (!ready || !history || !key || !node) return
    const name = 'scroll:' + key + ':' + (mobile ? 'cards' : 'table')
    const body = node.querySelector<HTMLElement>('.ant-table-body, .ant-table-content')
    const id = history.entry + ':' + name
    if (restored.current !== id) {
      const position = history.store.read(history.entry, name) as
        { top: number; left: number } | undefined
      if (position) {
        node.scrollTop = position.top
        if (body) body.scrollLeft = position.left
      }
      restored.current = id
    }
    const save = () =>
      history.store.save(history.entry, name, { top: node.scrollTop, left: body?.scrollLeft ?? 0 })
    node.addEventListener('scroll', save)
    body?.addEventListener('scroll', save)
    return () => {
      node.removeEventListener('scroll', save)
      body?.removeEventListener('scroll', save)
    }
  }, [viewport, history, key, ready, mobile])
}
