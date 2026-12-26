import { useEffect, useRef } from 'react'
import guide from './ServicesPage.module.css'
export function ServiceTabs({
  label,
  panel,
  kinds,
  selectedId,
  select
}: {
  label: string
  panel: string
  kinds: { id: number; displayName: string; code: string }[]
  selectedId?: number
  select: (id: number) => void
}) {
  const active = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    active.current?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [selectedId])
  return (
    <div className={guide.kindTabs} role="tablist" aria-label={label}>
      {kinds.map((kind, index) => {
        const selected = kind.id === selectedId
        return (
          <button
            type="button"
            role="tab"
            id={`${panel}-tab-${kind.id}`}
            aria-controls={panel}
            key={kind.id}
            ref={selected ? active : undefined}
            aria-selected={selected}
            tabIndex={selected ? 0 : -1}
            title={kind.code ? kind.displayName + '（' + kind.code + '）' : kind.displayName}
            onClick={() => select(kind.id)}
            onKeyDown={(event) => {
              let next: number
              switch (event.key) {
                case 'ArrowRight':
                  next = (index + 1) % kinds.length
                  break
                case 'ArrowLeft':
                  next = (index + kinds.length - 1) % kinds.length
                  break
                case 'Home':
                  next = 0
                  break
                case 'End':
                  next = kinds.length - 1
                  break
                default:
                  return
              }
              event.preventDefault()
              event.currentTarget.parentElement?.querySelectorAll('button')[next]?.focus()
              select(kinds[next].id)
            }}
          >
            <span>{kind.displayName}</span>
          </button>
        )
      })}
    </div>
  )
}
