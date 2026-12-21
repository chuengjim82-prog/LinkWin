import { useLayoutEffect, useRef, useState } from 'react'
import { LeftOutlined, RightOutlined } from '@ant-design/icons'
import type { SeaCount, SeaCounts, SeaSelection, StatusDef } from '@/types/seaOrder'
import { parentStatus } from './model'
import useSeaText from './useSeaText'
import styles from './StatusStrip.module.css'

type Props = {
  primary?: boolean
  tabs: StatusDef[]
  selection: SeaSelection
  counts?: Partial<SeaCounts>
  onSelect: (next: SeaSelection) => void
}

function count(group?: SeaCount[], code?: number) {
  return group?.reduce((n, row) => n + (code == null || row.Code === code ? row.Qty : 0), 0)
}

export default function StatusStrip({ primary, tabs, selection, counts, onSelect }: Props) {
  const { ui, tr, rtl, base } = useSeaText()
  const track = useRef<HTMLDivElement>(null)
  const [edges, setEdges] = useState({ before: false, after: false })
  const { status, scope, code } = selection
  const group = primary
    ? tr('Management', '一级状态', 'Order status', 'حالة الطلب')
    : tr('Tasks', '二级状态', 'Current tasks', 'المهام الحالية')
  const title = primary
    ? tr('OrderStatus', '管理状态', 'Order status', 'حالة الطلب')
    : tr('TaskLabel', '业务待办', 'Tasks', 'المهام')

  useLayoutEffect(() => {
    const element = track.current
    if (!element) return
    function measure() {
      if (!element) return
      const left = Math.abs(element.scrollLeft)
      const overflow =
        element.scrollWidth > (element.parentElement?.clientWidth ?? element.clientWidth) + 1
      const before = overflow && left > 1
      const after = overflow && element.scrollWidth - element.clientWidth - left > 1
      setEdges((prev) =>
        prev.before === before && prev.after === after ? prev : { before, after }
      )
    }
    // 仅横向移动当前状态栏，避免切换状态或从编辑页返回时带动整页。
    const observer = new ResizeObserver(() => {
      const active = element.querySelector('[aria-pressed="true"]')
      if (active && element.clientWidth) {
        const rect = active.getBoundingClientRect()
        const box = element.getBoundingClientRect()
        if (rect.left < box.left) element.scrollLeft += rect.left - box.left
        if (rect.right > box.right) element.scrollLeft += rect.right - box.right
      }
      measure()
    })
    observer.observe(element)
    if (element.firstElementChild) observer.observe(element.firstElementChild)
    element.addEventListener('scroll', measure)
    return () => {
      observer.disconnect()
      element.removeEventListener('scroll', measure)
    }
  }, [status, scope, code, rtl])

  function scroll(forward: boolean) {
    const element = track.current
    if (element) element.scrollBy((forward !== rtl ? 1 : -1) * element.clientWidth * 0.8, 0)
  }

  function tab(next: SeaSelection, name: string, quantity?: number) {
    const selected = primary ? status === next.status : scope === next.scope && code === next.code
    const byBox = next.scope === 'container'
    const total =
      quantity == null
        ? undefined
        : ui(byBox ? 'Table.Containers' : 'Table.Orders', { count: quantity })
    return (
      <button
        type="button"
        key={primary ? (next.status ?? 'all') : next.scope + next.code}
        title={total ? name + ' · ' + total : name}
        aria-pressed={selected}
        onClick={() => onSelect(next)}
      >
        <span>{name}</span>
        {quantity != null && quantity > 0 && (
          <b>
            {quantity}
            {!primary && base === 'zh' && <small>{byBox ? '柜' : '单'}</small>}
          </b>
        )}
      </button>
    )
  }

  return (
    <div className={primary ? styles.primary : styles.secondary}>
      <span className={styles.label}>{title}</span>
      <div className={styles.strip}>
        {(edges.before || edges.after) && (
          <button
            type="button"
            className={styles.arrow}
            disabled={!edges.before}
            aria-label={tr('PreviousStatuses', '向前查看', 'Previous', 'السابق') + ' · ' + group}
            onClick={() => scroll(false)}
          >
            {rtl ? <RightOutlined /> : <LeftOutlined />}
          </button>
        )}
        <div className={styles.track} ref={track} role="group" aria-label={group}>
          <div className={styles.tabs}>
            {tab(
              { status: primary ? undefined : status, scope: 'all' },
              tr('All', '全部', 'All', 'الكل'),
              count(counts?.primary, primary ? undefined : status)
            )}
            {tabs.map((s) => {
              const name = s.DisplayName || s.Code || String(s.Statusi)
              if (primary) {
                return (
                  s.StatusLevel === 1 &&
                  tab({ status: s.Statusi, scope: 'all' }, name, count(counts?.primary, s.Statusi))
                )
              }
              if (s.StatusLevel !== 2 || (status != null && parentStatus(s) !== status)) return null
              const box = s.ObjectType === 2
              return tab(
                { status, scope: box ? 'container' : 'order', code: s.Statusi },
                name,
                count(box ? counts?.counts : counts?.stages, s.Statusi)
              )
            })}
          </div>
        </div>
        {(edges.before || edges.after) && (
          <button
            type="button"
            className={styles.arrow}
            disabled={!edges.after}
            aria-label={tr('NextStatuses', '向后查看', 'Next', 'التالي') + ' · ' + group}
            onClick={() => scroll(true)}
          >
            {rtl ? <LeftOutlined /> : <RightOutlined />}
          </button>
        )}
      </div>
    </div>
  )
}
