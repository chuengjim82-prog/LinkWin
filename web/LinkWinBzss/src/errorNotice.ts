import { getLanguage } from '@shared/i18n/languageStore'
import { Modal, message } from 'antd'
import type { MessageType } from 'antd/es/message/interface'

const AUTO_CLOSE_MS = 5000

type ErrorArg = Parameters<typeof message.error>[0]

function errorText(content: ErrorArg) {
  if (typeof content === 'string') return content.trim()
  if (
    content &&
    typeof content === 'object' &&
    'content' in content &&
    typeof content.content === 'string'
  ) {
    return content.content.trim()
  }
  return getLanguage().ui('Message.RequestError')
}

let closeTimer = 0
let openDialog: { destroy: () => void } | undefined

function showError(content: ErrorArg, onClose?: () => void) {
  window.clearTimeout(closeTimer)
  openDialog?.destroy()
  const box: { closed: boolean; dialog?: { destroy: () => void } } = { closed: false }
  const finish = () => {
    if (box.closed) return
    box.closed = true
    window.clearTimeout(closeTimer)
    box.dialog?.destroy()
    if (openDialog === box.dialog) openDialog = undefined
    onClose?.()
  }
  box.dialog = Modal.error({
    title: getLanguage().ui('Message.Notice'),
    content: errorText(content) || getLanguage().ui('Message.RequestError'),
    centered: true,
    okText: getLanguage().ui('Message.GotIt'),
    onOk: finish
  })
  openDialog = box.dialog
  closeTimer = window.setTimeout(finish, AUTO_CLOSE_MS)
  return finish
}

function createHandle(dismiss: () => void): MessageType {
  const close = () => dismiss()
  return Object.assign(close, {
    then: <TResult1 = boolean, TResult2 = never>(
      onfulfilled?: ((value: boolean) => TResult1 | PromiseLike<TResult1>) | null,
      onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
    ) => Promise.resolve(true).then(onfulfilled, onrejected)
  })
}

let installed = false

export function installErrorNotice() {
  if (installed) return
  installed = true
  const notifyError: typeof message.error = (content, duration, onClose) => {
    const close = typeof duration === 'function' ? duration : onClose
    return createHandle(showError(content, close))
  }
  message.error = notifyError
}
