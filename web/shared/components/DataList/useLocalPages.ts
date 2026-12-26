import { useCallback, useState } from 'react'
import { usePageSize } from '../../hooks/useListPreferences'
import type { ListPage, MobileFeedOptions } from './types'

/** 本地完整数据集。移动端追加展示，桌面端按页切片，传入 resourceKey 时持久化每页条数。 */
export default function useLocalPages<T>(
  rows: T[],
  mobile: boolean,
  refresh: () => void,
  batch = 20,
  resourceKey?: string
) {
  const [number, setNumber] = useState(1)
  const [size, setSize] = usePageSize(resourceKey, batch)
  const [limit, setLimit] = useState(batch)
  const [resetKey, setResetKey] = useState(0)
  const current = Math.min(number, Math.max(1, Math.ceil(rows.length / size)))
  const visible = mobile ? rows.slice(0, limit) : rows.slice((current - 1) * size, current * size)
  function resetFeed() {
    setLimit(batch)
    setResetKey((key) => key + 1)
  }
  const page: ListPage = {
    current,
    size,
    total: rows.length,
    onChange: (next, nextSize) => {
      setNumber(next)
      setSize(nextSize)
    }
  }
  const mobileFeed: MobileFeedOptions = {
    total: rows.length,
    resetKey,
    onRefresh: () => {
      resetFeed()
      refresh()
    },
    onLoadMore: useCallback(() => setLimit((n) => n + batch), [batch])
  }
  return {
    page,
    visible,
    mobileFeed,
    reload: mobileFeed.onRefresh,
    resetPages: () => {
      setNumber(1)
      resetFeed()
    }
  }
}
