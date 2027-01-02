import { message } from 'antd'
import { getQuoteText } from '@/i18n/useQuoteText'
import {
  useContext,
  useEffect,
  useEffectEvent,
  useLayoutEffect,
  useRef,
  useSyncExternalStore
} from 'react'
import { useBlocker, useLocation } from 'react-router-dom'
import useEditorDrawer from '@shared/components/useEditorDrawer'
import { BeforeLogoutContext } from '@/layouts/beforeLogout'
import { readSession } from '@/session'
import { NarrowDraft } from './InlineCells'
import type { Row } from './fields'
import type { FormSave } from './useFormSave'
import { noSubscription, type InlineEdit } from './useInlineEdit'

export default function SaveGuard<T extends Row>({
  editor,
  form,
  pending
}: {
  editor: InlineEdit<T>
  form?: FormSave
  pending?: Promise<boolean>
}) {
  const desktop = useEditorDrawer()
  const { pathname } = useLocation()
  const changed = useSyncExternalStore(
    editor.draft?.input.subscribe ?? noSubscription,
    editor.hasChanges
  )
  const waitingTask = editor.batchTask ?? pending
  const dirty = changed || !!waitingTask || !!form
  const waiting = useRef<Promise<boolean> | undefined>(undefined)
  const blocker = useBlocker(({ nextLocation }) => {
    if (nextLocation.pathname === '/login' && !readSession()) return false
    waiting.current = form?.waitForLeave() ?? waitingTask
    return !!waiting.current || editor.hasChanges()
  })
  const beforeLogoutRef = useContext(BeforeLogoutContext)
  const { leave } = editor
  useLayoutEffect(() => {
    if (!beforeLogoutRef || !dirty) return
    const beforeLogout = () => form?.waitForLeave() ?? waitingTask ?? leave()
    beforeLogoutRef.current = beforeLogout
    return () => {
      if (beforeLogoutRef.current === beforeLogout) beforeLogoutRef.current = null
    }
  }, [beforeLogoutRef, dirty, leave, waitingTask, form])
  const remind = useEffectEvent(() => {
    if (editor.hasChanges()) message.warning(getQuoteText('AutoLeave'))
  })
  const finish = useEffectEvent(() => waiting.current ?? leave())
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
      else {
        remind()
        blocker.reset()
      }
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
