import type { ComponentProps } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import BjInfoDrawer from './BjInfoDrawer'

type Props<T extends object> = Omit<ComponentProps<typeof BjInfoDrawer<T>>, 'onCancel'> & {
  path: string
}

export default function BjCreatePage<T extends object>({ path, ...props }: Props<T>) {
  const navigate = useNavigate()
  const state: unknown = useLocation().state
  function close() {
    if (state && typeof state === 'object' && 'quoteParent' in state && state.quoteParent === path)
      void navigate(-1)
    else void navigate(path, { replace: true })
  }
  return <BjInfoDrawer<T> {...props} onCancel={close} />
}
