import { useCallback, useLayoutEffect, useEffect, useRef, useState, type RefObject } from 'react'
import { createPortal } from 'react-dom'
import { message } from 'antd'
import { CopyOutlined } from '@ant-design/icons'
import useLanguage from '../../i18n/useLanguage'
import styles from './index.module.css'

const controls =
  'input, textarea, select, a, button:not([data-cell-copy]), [role="button"], [role="checkbox"], [contenteditable="true"], [data-no-copy]'
function cellText(cell: HTMLElement) {
  if (cell.querySelector(controls)) return ''
  return cell.innerText.trim()
}

// 只测量悬停单元格的内容，排除复制按钮和固定列的整宽容器。
function positionCopyButton(cell: HTMLElement, button: HTMLButtonElement) {
  const range = document.createRange()
  const content = cell.querySelector(':scope > .ant-table-cell-content')
  if (content) range.selectNodeContents(content)
  else {
    range.setStart(cell, 0)
    range.setEndBefore(button)
  }
  const bounds = cell.getBoundingClientRect()
  const text = range.getBoundingClientRect()
  const rtl = getComputedStyle(cell).direction === 'rtl'
  const after = rtl ? text.left - bounds.left : bounds.right - text.right
  const before = rtl ? bounds.right - text.right : text.left - bounds.left
  const gap = 4
  const required = button.offsetWidth + gap * 2
  if (after >= required) {
    button.style.insetInlineEnd = `${after - button.offsetWidth - gap}px`
  } else if (before >= required) {
    // 右对齐的数值优先利用另一侧留白，避免悬停时数字移动。
    button.style.insetInlineEnd = `${bounds.width - before + gap}px`
  } else {
    cell.dataset.copyClipped = ''
  }
}

// 一个表格只创建一个复制按钮。读取渲染文字，不接触记录中未展示的字段。
export default function CellTools({ viewport }: { viewport: RefObject<HTMLDivElement | null> }) {
  const { ui } = useLanguage()
  const [active, setActive] = useState<HTMLElement | null>(null)
  const copyButton = useRef<HTMLButtonElement>(null)
  const write = useCallback(
    async (cell: HTMLElement) => {
      const text = cellText(cell)
      if (!text) return
      try {
        await navigator.clipboard.writeText(text)
        message.success(ui('Message.Copied'))
      } catch {
        if (!cell.isConnected) return
        const selection = window.getSelection()
        selection?.selectAllChildren(cell)
        message.info(ui('Message.CopyManual'))
      }
    },
    [ui]
  )
  useEffect(() => {
    const root = viewport.current
    if (!root) return
    function find(target: EventTarget | null) {
      return target instanceof Element ? target.closest<HTMLElement>('td.' + styles.copyCell) : null
    }
    function enter(event: MouseEvent) {
      const cell = find(event.target)
      if (!cell || cell === find(event.relatedTarget)) return
      const text = cellText(cell)
      if (!text) return
      setActive(cell)
    }
    function leave(event: MouseEvent) {
      const cell = find(event.target)
      if (!cell || cell === find(event.relatedTarget)) return
      setActive(null)
    }
    function keydown(event: KeyboardEvent) {
      if (
        event.isComposing ||
        event.defaultPrevented ||
        event.altKey ||
        event.shiftKey ||
        !(event.ctrlKey || event.metaKey) ||
        event.key.toLowerCase() !== 'c' ||
        !navigator.clipboard?.writeText ||
        !window.getSelection()?.isCollapsed
      )
        return
      const cell = find(event.target)
      if (!cell || cell !== event.target || !cellText(cell)) return
      event.preventDefault()
      if (!event.repeat) void write(cell)
    }
    function copy(event: ClipboardEvent) {
      const cell = find(event.target)
      if (
        !cell ||
        event.target !== cell ||
        event.defaultPrevented ||
        !event.clipboardData ||
        !window.getSelection()?.isCollapsed
      )
        return
      const text = cellText(cell)
      if (!text) return
      event.clipboardData.setData('text/plain', text)
      event.preventDefault()
      message.success(ui('Message.Copied'))
    }
    root.addEventListener('mouseover', enter)
    root.addEventListener('mouseout', leave)
    root.addEventListener('keydown', keydown)
    root.addEventListener('copy', copy)
    return () => {
      root.removeEventListener('mouseover', enter)
      root.removeEventListener('mouseout', leave)
      root.removeEventListener('keydown', keydown)
      root.removeEventListener('copy', copy)
    }
  }, [viewport, ui, write])

  // 单元格的可访问名称保持为原始文字，操作按钮独立朗读。
  useLayoutEffect(() => {
    const button = copyButton.current
    if (!active || !button) return
    positionCopyButton(active, button)
    const text = cellText(active)
    const clipped =
      active.scrollWidth > active.clientWidth ||
      Array.from(active.children).some(
        (child) => child.clientWidth > 0 && child.scrollWidth > child.clientWidth
      )
    if (clipped) active.title = text
    active.setAttribute('aria-label', text)
    return () => {
      button.style.removeProperty('inset-inline-end')
      delete active.dataset.copyClipped
      if (clipped) active.removeAttribute('title')
      active.removeAttribute('aria-label')
    }
  })
  if (!active) return null
  return createPortal(
    <button
      ref={copyButton}
      type="button"
      data-cell-copy=""
      className={styles.copyButton}
      title={ui('Button.Copy')}
      aria-label={ui('Button.Copy')}
      onMouseDown={(e) => e.preventDefault()}
      onClick={(e) => {
        e.stopPropagation()
        void write(active)
      }}
    >
      <CopyOutlined aria-hidden />
    </button>,
    active
  )
}
