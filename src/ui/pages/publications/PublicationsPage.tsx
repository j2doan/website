import { useEffect, useState } from 'react'
import { publications } from '../../../content/publications'
import { useAppStore } from '../../../store/useAppStore'
import { CopyCite } from '../../sections/CopyCite'
import { SheetLink } from '../../kit'
import { VerticalWord } from '../../VerticalWord'

export function PublicationsPage() {
  const section = useAppStore((s) => s.section)
  const [id, setId] = useState(publications[0]?.id)
  useEffect(() => {
    if (section === 'publications') setId(publications[0]?.id)
  }, [section])
  if (!publications.length) return <div className="pgc pub-page" />
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !(e.target as HTMLElement).matches?.('.pgp__plate')) return
    e.preventDefault()
    e.stopPropagation()
    const i = Math.max(0, publications.findIndex((x) => x.id === id))
    const next = publications[(i + d + publications.length) % publications.length]
    setId(next.id)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.pgp__plate[data-key="${next.id}"]`)?.focus())
  }
  return (
    <div className="pgc pub-page">
      <div className="pub-plane" aria-hidden="true">
        <div className="pub-black pub-black--l" />
        <div className="pub-gray"><i className="pub-gray__a" /><i className="pub-gray__b" /><i className="pub-gray__ab" /></div>
        <div className="pub-black pub-black--r" />
      </div>
      <VerticalWord>RESEARCH</VerticalWord>
      <ul className="pgp__entries" role="radiogroup" aria-label="Publications" onKeyDown={onKey}>
        {publications.map((p, i) => {
          const on = p.id === id
          return (
            <li key={p.id} className="pgp__entry" data-on={on || undefined}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className="pgp__plate"
                data-key={p.id}
                data-lock-target="row"
                onClick={() => setId(p.id)}
              >
                <span className="pgp__top">
                  <span className="pgp__idx">{String(i + 1).padStart(2, '0')}</span>
                  <span className="pgp__st">{p.status}</span>
                </span>
                <span className="pgp__nm">{p.title}</span>
                <span className="pgp__more"><span className="pgp__venue">{p.venue}</span></span>
              </button>
              <div className="pgp__more pgp__acts-wrap" aria-hidden={on ? undefined : true}>
                <div className="pgp__acts">
                  {on && p.url && <SheetLink href={p.url} label="View paper" />}
                  {on && <CopyCite apa={p.apa} bibtex={p.bibtex} />}
                </div>
              </div>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
