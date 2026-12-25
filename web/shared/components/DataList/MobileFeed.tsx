import { useEffect, useRef, useState, type ReactNode, type RefObject } from 'react'
import { ArrowDownOutlined } from '@ant-design/icons'
import { Button } from 'antd'
import useLanguage from '../../i18n/useLanguage'
import type { MobileFeedOptions } from './types'
import styles from './index.module.css'

type Props = {
  viewport: RefObject<HTMLDivElement | null>
  options: MobileFeedOptions
  count: number
  blocked: boolean
  children: ReactNode
}

const threshold = 52

export default function MobileFeed({ viewport, options, count, blocked, children }: Props) {
  const { ui } = useLanguage()
  const { total, resetKey, onLoadMore, onRefresh } = options
  const more = count < total
  const footer = useRef<HTMLDivElement>(null)
  const [pull, setPull] = useState(0)

  useEffect(() => {
    viewport.current?.scrollTo({ top: 0, behavior: 'instant' })
    setPull(0)
  }, [viewport, resetKey])

  useEffect(() => {
    const root = viewport.current
    const target = footer.current
    if (!root || !target || blocked || !more || !window.IntersectionObserver) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          observer.disconnect()
          onLoadMore()
        }
      },
      { root, rootMargin: '0px 0px 160px' }
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [viewport, blocked, count, more, onLoadMore, resetKey])

  useEffect(() => {
    const root = viewport.current
    if (!root || blocked) return
    let start: Touch | undefined
    let distance = 0
    function cancel() {
      start = undefined
      distance = 0
      setPull(0)
    }
    const begin = (event: TouchEvent) => {
      cancel()
      if (root.scrollTop <= 0 && event.touches.length === 1) start = event.touches[0]
    }
    const move = (event: TouchEvent) => {
      const touch = event.touches[0]
      if (!start || !touch) return
      const dy = touch.clientY - start.clientY
      const dx = Math.abs(touch.clientX - start.clientX)
      if (event.touches.length !== 1 || root.scrollTop > 0 || dy <= dx || !event.cancelable) {
        cancel()
        return
      }
      event.preventDefault()
      distance = Math.min(76, dy * 0.55)
      setPull(distance)
    }
    const end = () => {
      const refresh = distance >= threshold
      cancel()
      if (refresh) onRefresh()
    }
    root.addEventListener('touchstart', begin, { passive: true })
    root.addEventListener('touchmove', move, { passive: false })
    root.addEventListener('touchend', end)
    root.addEventListener('touchcancel', cancel)
    return () => {
      root.removeEventListener('touchstart', begin)
      root.removeEventListener('touchmove', move)
      root.removeEventListener('touchend', end)
      root.removeEventListener('touchcancel', cancel)
    }
  }, [viewport, blocked, onRefresh, resetKey])

  return (
    <>
      {pull > 0 && (
        <div className={styles.pull} style={{ height: pull }}>
          <ArrowDownOutlined rotate={pull >= threshold ? 180 : 0} />
          {ui(pull >= threshold ? 'Table.Release' : 'Table.Pull')}
        </div>
      )}
      {children}
      {!blocked && (count > 0 || more) && (
        <div className={styles.feedFooter} ref={footer}>
          <span role="status">{ui('Table.Loaded', { count, total })}</span>
          {more ? (
            <Button type="link" size="small" onClick={onLoadMore}>
              {ui('Table.More')}
            </Button>
          ) : (
            <span>{ui('Table.End')}</span>
          )}
        </div>
      )}
    </>
  )
}
