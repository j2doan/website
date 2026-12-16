import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'

export interface SlabMeta {
  right?: ReactNode
  sub?: ReactNode
}

export function SlabList<T extends { id: string; title: string }>({
  items,
  activeId,
  onSelect,
  onOpen,
  renderMeta,
  maxVisible = 8,
  label,
  minSlots = 0,
  openId,
  onClose,
  renderOpen,
  renderActive,
  subAll,
}: {
  items: T[]
  activeId: string | null | undefined
  onSelect: (id: string) => void
  onOpen?: (id: string) => void
  renderMeta?: (item: T, index: number) => SlabMeta
  maxVisible?: number
  label: string
  minSlots?: number
  openId?: string | null
  onClose?: () => void
  renderOpen?: (item: T) => ReactNode
  renderActive?: (item: T) => ReactNode
  subAll?: boolean
}) {
  const refs = useRef(new Map<string, HTMLButtonElement>())
  const activeIdx = Math.max(0, items.findIndex((i) => i.id === activeId))

  useEffect(() => {
    refs.current.get(items[activeIdx]?.id)?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIdx, items])

  const move = (e: KeyboardEvent, to: number) => {
    e.preventDefault()
    e.stopPropagation()
    const next = items[(to + items.length) % items.length]
    if (!next) return
    onSelect(next.id)
    refs.current.get(next.id)?.focus({ preventScroll: true })
  }
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape' && openId && onClose) {
      e.stopPropagation()
      refs.current.get(items[activeIdx]?.id)?.focus({ preventScroll: true })
      onClose?.()
    } else if (e.key === 'ArrowDown') move(e, activeIdx + 1)
    else if (e.key === 'ArrowUp') move(e, activeIdx - 1)
    else if (e.key === 'Home') move(e, 0)
    else if (e.key === 'End') move(e, items.length - 1)
  }

  return (
    <ul
      role="list"
      aria-label={label}
      className="kit-slabs"
      data-scroll={items.length > maxVisible ? '' : undefined}
      style={{ ['--kit-max' as string]: maxVisible }}
      onKeyDown={onKey}
    >
      {items.map((item, i) => {
        const on = i === activeIdx
        const isOpen = on && !!renderOpen && openId === item.id
        const meta = renderMeta?.(item, i) ?? {}
        return (
          <li key={item.id} className={isOpen ? 'kit-slab is-on is-open' : on ? 'kit-slab is-on' : 'kit-slab'} style={{ ['--i' as string]: Math.min(i, 8) }}>
            <button
              type="button"
              ref={(el) => {
                if (el) refs.current.set(item.id, el)
                else refs.current.delete(item.id)
              }}
              className="kit-slab__btn"
              data-lock-target="row"
              data-id={item.id}
              aria-current={on ? 'true' : undefined}
              aria-expanded={renderOpen ? isOpen : undefined}
              tabIndex={on ? 0 : -1}
              onClick={() => {
                onSelect(item.id)
                onOpen?.(item.id)
              }}
            >
              <span className="kit-slab__idx">{String(i + 1).padStart(2, '0')}</span>
              <span className="kit-slab__main">
                <span className="kit-slab__title">{item.title}</span>
                {(on || subAll) && meta.sub && <span className="kit-slab__sub">{meta.sub}</span>}
              </span>
              {meta.right && <span className="kit-slab__right">{meta.right}</span>}
            </button>
            {on && renderActive && <div className="kit-slab__act">{renderActive(item)}</div>}
            {isOpen && <div className="kit-slab__open">{renderOpen(item)}</div>}
          </li>
        )
      })}
      {Array.from({ length: Math.max(0, minSlots - items.length) }, (_, k) => (
        <li key={`slot-${k}`} className="kit-slab is-ghost" aria-hidden="true" style={{ ['--i' as string]: Math.min(items.length + k, 8) }}>
          <div className="kit-slab__btn">
            <span className="kit-slab__idx">{String(items.length + k + 1).padStart(2, '0')}</span>
            <span className="kit-slab__main"><span className="kit-slab__title">Paper Title</span></span>
            <span className="kit-slab__right">STATUS / VENUE</span>
          </div>
        </li>
      ))}
    </ul>
  )
}
