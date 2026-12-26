import { useEffect } from 'react'

const editor = '[role="dialog"], [data-editor-sheet]'
const editable =
  'input, textarea, select, [contenteditable]:not([contenteditable="false"]), [role="textbox"], [role="combobox"]'

function visible(element: HTMLElement) {
  return (
    !!element.getClientRects().length &&
    !element.closest('[inert], [hidden], [aria-hidden="true"]') &&
    getComputedStyle(element).visibility !== 'hidden'
  )
}

function shortcut(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.keyCode === 229 ||
    event.altKey ||
    event.shiftKey
  )
    return
  const save = (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's'
  const search = !event.ctrlKey && !event.metaKey && event.key === '/'
  if (!save && !search) return
  const target = event.target instanceof Element ? event.target : null
  const dialogs = Array.from(document.querySelectorAll<HTMLElement>('[role="dialog"]')).filter(
    visible
  )
  if (search) {
    if (event.repeat || dialogs.length || target?.closest(editable) || target?.closest(editor))
      return
    const fields = Array.from(
      document.querySelectorAll<HTMLInputElement>('main input[aria-keyshortcuts="/"]:enabled')
    ).filter(visible)
    const current = target?.closest('section')
    const field = fields.find((input) => current?.contains(input)) ?? fields[0]
    if (!field) return
    event.preventDefault()
    field.focus()
    field.select()
    return
  }

  // 只提交当前编辑器明确标记的保存按钮，确认框、搜索表单和登录页不参与。
  const scope = target?.closest<HTMLElement>(editor)
  if (!scope || (dialogs.length && !dialogs.includes(scope))) return
  const button = scope.querySelector<HTMLButtonElement>(
    'button[aria-keyshortcuts~="Control+S"][type="submit"]'
  )
  if (!button || !visible(button) || !button.form || !scope.contains(button.form)) return
  event.preventDefault()
  if (
    event.repeat ||
    button.disabled ||
    button.classList.contains('ant-btn-loading') ||
    scope.querySelector('[aria-expanded="true"][role="combobox"]') ||
    document.querySelector('.ant-modal-confirm:not([aria-hidden="true"])')
  )
    return
  button.click()
}

export default function useWorkspaceShortcuts() {
  useEffect(() => {
    window.addEventListener('keydown', shortcut)
    return () => window.removeEventListener('keydown', shortcut)
  }, [])
}
