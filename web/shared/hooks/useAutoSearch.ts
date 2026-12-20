import { useLayoutEffect, useRef } from 'react'

// 仅由用户编辑触发。定时器读取最新一轮渲染的关键字和组合条件。
export function useAutoSearch(search: () => void) {
  const latest = useRef(search)
  const timer = useRef<number | undefined>(undefined)
  const composing = useRef(false)
  useLayoutEffect(() => {
    latest.current = search
  }, [search])
  function cancel() {
    window.clearTimeout(timer.current)
  }
  useLayoutEffect(() => cancel, [])

  function schedule(value: string) {
    cancel()
    if (!composing.current) {
      timer.current = window.setTimeout(() => latest.current(), value ? 300 : 0)
    }
  }

  return {
    cancel,
    schedule,
    composition: {
      onCompositionStart() {
        composing.current = true
        cancel()
      },
      onCompositionEnd(event: React.CompositionEvent<HTMLInputElement | HTMLTextAreaElement>) {
        composing.current = false
        schedule(event.currentTarget.value)
      }
    }
  }
}
