import { useCallback, useState } from 'react'
import {
  DEFAULT_PAGE_SIZE,
  isSupportedPageSize,
  readPageSize,
  writePageSize
} from './listPreferencesStore'

export {
  LIST_PAGE_SIZE_OPTIONS,
  readHiddenColumns,
  writeHiddenColumns,
  readPageSize,
  writePageSize
} from './listPreferencesStore'

/** 按资源键管理并持久化每页条数；切换资源键时自动切换对应偏好。 */
export function usePageSize(resourceKey?: string, fallback = DEFAULT_PAGE_SIZE) {
  const [state, setState] = useState<{ key: string | undefined; size: number }>(() => ({
    key: resourceKey,
    size: readPageSize(resourceKey, fallback)
  }))
  const size = state.key === resourceKey ? state.size : readPageSize(resourceKey, fallback)
  if (state.key !== resourceKey) {
    setState({ key: resourceKey, size })
  }
  const setSize = useCallback(
    (next: number) => {
      if (!isSupportedPageSize(next)) return
      writePageSize(resourceKey, next)
      setState({ key: resourceKey, size: next })
    },
    [resourceKey]
  )
  return [size, setSize] as const
}
