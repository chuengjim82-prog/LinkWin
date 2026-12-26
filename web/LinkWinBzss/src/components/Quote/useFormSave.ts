import { useRef, useState } from 'react'

export type FormSave = { waitForLeave: () => Promise<boolean> | undefined }

// 提交期间如果用户已经请求后退、跳转或退出，成功后只执行这个请求，
// 避免抽屉默认的 navigate(-1) 又回退一次。
export default function useFormSave() {
  const [pending, setPending] = useState<FormSave>()
  const busy = useRef(false)

  async function submit(write: () => Promise<() => void>, onError: (error: unknown) => void) {
    if (busy.current) return
    busy.current = true
    let leaving = false
    const result = write().then(
      (finish) => {
        busy.current = false
        if (!leaving) finish()
        return true
      },
      (error: unknown) => {
        busy.current = false
        onError(error)
        return false
      }
    )
    setPending({
      waitForLeave() {
        if (!busy.current) return
        leaving = true
        return result
      }
    })
    try {
      await result
    } finally {
      setPending(undefined)
    }
  }

  return { pending, saving: !!pending, submit }
}
