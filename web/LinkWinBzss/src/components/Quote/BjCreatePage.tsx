import type { ComponentProps } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import BjInfoDrawer from './BjInfoDrawer'

type Props<T extends object> = Omit<ComponentProps<typeof BjInfoDrawer<T>>, 'onCancel'> & {
  path: string
}

export default function BjCreatePage<T extends object>({ path, ...props }: Props<T>) {
  const navigate = useNavigate()
  const { state } = useLocation()
  function close() {
    if (state?.quoteParent === path) navigate(-1)
    else navigate(path, { replace: true })
  }
  return <BjInfoDrawer<T> {...props} onCancel={close} />
}
