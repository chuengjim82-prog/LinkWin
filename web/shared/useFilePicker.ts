import { useRef, type ChangeEvent } from 'react'

// 直接在用户点击时触发系统选框，选好文件后再打开对应的业务表单。
export default function useFilePicker<T = void>(
  onSelect: (file: File, target: T) => void,
  accept?: string
) {
  const input = useRef<HTMLInputElement>(null)
  const pending = useRef<{ target: T } | null>(null)

  function pick(target: T) {
    pending.current = { target }
    input.current?.click()
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0]
    const request = pending.current
    pending.current = null
    // 允许取消确认后再次选择同一个文件。
    event.currentTarget.value = ''
    if (request && file) onSelect(file, request.target)
  }

  return {
    pick,
    inputProps: {
      ref: input,
      hidden: true,
      type: 'file',
      accept,
      onChange: handleChange
    }
  }
}
