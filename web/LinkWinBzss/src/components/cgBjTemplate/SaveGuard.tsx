import { useContext, useEffect, useEffectEvent, useLayoutEffect, useSyncExternalStore } from 'react'
import { useBlocker, useLocation } from 'react-router-dom'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { BeforeLogoutContext } from '@/layouts/beforeLogout'
import { readSession } from '@/session'
import { NarrowDraft } from './InlineCells'
import type { Row } from './fields'
import { noSubscription, type InlineEdit } from './useInlineEdit'

export default function SaveGuard<T extends Row>({ editor }: { editor: InlineEdit<T> }) {
  const desktop = useEditorDrawer()
  const { pathname } = useLocation()
  const dirty = useSyncExternalStore(
    editor.draft?.input.subscribe ?? noSubscription,
    editor.hasChanges
  )
  const blocker = useBlocker(
    ({ nextLocation }) =>
      editor.hasChanges() && (nextLocation.pathname !== '/login' || !!readSession())
  )
  const beforeLogoutRef = useContext(BeforeLogoutContext)
  const { leave } = editor
  useLayoutEffect(() => {
    if (!beforeLogoutRef || !dirty) return
    beforeLogoutRef.current = leave
    return () => {
      if (beforeLogoutRef.current === leave) beforeLogoutRef.current = null
    }
  }, [beforeLogoutRef, dirty, leave])
  const finish = useEffectEvent(() => editor.leave())
  const closeIdleCell = useEffectEvent(() => {
    if (editor.draft && !editor.hasChanges()) editor.discard()
  })
  // 手机承接编辑期间，即使输入前缀恰好等于旧值，也要保留同一个输入框。
  // 保存成功后会生成新的输入对象，这时才关闭已完成的编辑。
  const narrowInput = desktop ? undefined : editor.draft?.input
  useEffect(() => {
    closeIdleCell()
  }, [pathname, desktop, narrowInput])
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    let active = true
    void finish().then((ok) => {
      if (!active) return
      if (ok) blocker.proceed()
      else blocker.reset()
    })
    return () => {
      active = false
    }
  }, [blocker])

  useEffect(() => {
    if (!dirty) return
    function warn(event: BeforeUnloadEvent) {
      event.preventDefault()
      event.returnValue = true
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])
  return desktop ? null : <NarrowDraft editor={editor} />
}
