import { experience } from '../../../content/experience'
import { SECTION_META } from '../../meta'
import { VerticalWord } from '../../VerticalWord'
import { useActiveRole } from './activeRole'

export function ExperiencePage() {
  const id = useActiveRole((s) => s.id)
  const setId = useActiveRole((s) => s.set)
  const entry = experience.find((e) => e.id === id) ?? experience[0]
  const meta = SECTION_META.experience
  if (!entry) return <div className="pgc" />
  const onKey = (e: React.KeyboardEvent) => {
    const d = e.key === 'ArrowDown' || e.key === 'ArrowRight' ? 1 : e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 0
    if (!d || !(e.target as HTMLElement).matches?.('.pgx__plate')) return
    e.preventDefault()
    e.stopPropagation()
    const i = experience.findIndex((x) => x.id === entry.id)
    const next = experience[(i + d + experience.length) % experience.length]
    setId(next.id)
    requestAnimationFrame(() => document.querySelector<HTMLElement>(`.pgx__plate[data-key="${next.id}"]`)?.focus())
  }
  return (
    <div className="pgc pgx">
      <h2 className="sr-only">{meta.title}</h2>
      <VerticalWord>PROFESSION</VerticalWord>
      <div className="sr-only" key={entry.id} aria-live="polite">
        <p className="pgx__desc">{entry.about}</p>
      </div>
      <ul className="pgx__entries" role="radiogroup" aria-label="Experience entries" onKeyDown={onKey}>
        {experience.map((e) => {
          const on = e.id === entry.id
          return (
            <li key={e.id} className="pgx__entry" data-on={on || undefined}>
              <button
                type="button"
                role="radio"
                aria-checked={on}
                tabIndex={on ? 0 : -1}
                className="pgx__plate"
                data-key={e.id}
                onClick={() => setId(e.id)}
              >
                <span className="pgx__nm">{e.role}</span>
                <span className="pgx__pd">{e.period}</span>
                <span className="pgx__og">{e.organization}</span>
              </button>
              <button
                type="button"
                className="pgx__open"
                tabIndex={on ? 0 : -1}
                aria-hidden={on ? undefined : true}
                aria-label={`Visit website: ${e.link.text}, opens in a new tab`}
                data-lock-target="button"
                onClick={() => window.open(e.link.href, '_blank', 'noopener,noreferrer')}
              >
                Visit website
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
