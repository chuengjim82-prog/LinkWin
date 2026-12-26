import { Modal } from 'antd'
import { useLayoutEffect, useRef } from 'react'
import useLanguage from '../i18n/useLanguage'

export function useEditGuard(close: () => void, session: unknown) {
  const { ui } = useLanguage()
  const changed = useRef(false)
  const prompt = useRef<ReturnType<typeof Modal.confirm> | null>(null)
  useLayoutEffect(() => {
    changed.current = false
    return () => {
      prompt.current?.destroy()
      prompt.current = null
    }
  }, [session])

  function cancel() {
    if (prompt.current) return
    if (!changed.current) return close()
    const dialog = Modal.confirm({
      centered: true,
      title: ui('Message.DiscardChanges'),
      okText: ui('Button.DiscardEdit'),
      cancelText: ui('Button.Cancel'),
      onOk() {
        changed.current = false
        close()
      },
      afterClose() {
        if (prompt.current === dialog) prompt.current = null
      }
    })
    prompt.current = dialog
  }

  return {
    cancel,
    mark: () => {
      changed.current = true
    },
    clear: () => {
      changed.current = false
    }
  }
}
