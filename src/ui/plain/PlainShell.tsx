import { useEffect, useRef, useState } from 'react'
import { education } from '../../content/education'
import { publications } from '../../content/publications'
import { experience } from '../../content/experience'
import { projects } from '../../content/projects'
import { skills } from '../../content/skills'
import { profile } from '../../content/profile'
import { ARTWORK } from '../../content/artwork'
import { useAppStore, type SectionId } from '../../store/useAppStore'
import { SECTION_META, CATEGORY_LABEL } from '../meta'
import { openProject, stepProject } from '../../three/TransitionManager'
import { rich } from '../RichText'
import { copyText } from '../sections/CopyCite'

const SORTED = [...projects].sort((a, b) => a.position - b.position)
const pad = (n: number) => String(n).padStart(2, '0')
const cat = (c: keyof typeof CATEGORY_LABEL) => CATEGORY_LABEL[c].toLowerCase()
const host = (url: string) => {
  try {
    return new URL(url).hostname.replace(/^www\./, '')
  } catch {
    return ''
  }
}
const thumb = (id: string) => ARTWORK[id]?.src || ''

function Head({ section }: { section: SectionId }) {
  return (
    <header className="pl__head">
      <h2 className="pl__h1">{SECTION_META[section].title}</h2>
      <p className="pl__sub">{SECTION_META[section].subtitle}</p>
    </header>
  )
}

function CopyBtn({ kind, text }: { kind: 'APA' | 'BibTeX'; text: string }) {
  const [done, setDone] = useState(false)
  const [msg, setMsg] = useState('')
  const t = useRef<number>()
  useEffect(() => () => window.clearTimeout(t.current), [])
  return (
    <>
      <button
        type="button"
        className="pl__btn"
        onClick={async () => {
          const ok = await copyText(text)
          setDone(ok)
          setMsg(ok ? `${kind} citation copied` : `Could not copy the ${kind} citation`)
          window.clearTimeout(t.current)
          t.current = window.setTimeout(() => (setDone(false), setMsg('')), 2200)
        }}
      >
        {done ? 'Copied' : `Copy ${kind}`}
      </button>
      <span className="sr-only" role="status">
        {msg}
      </span>
    </>
  )
}

function Education() {
  return (
    <ol className="pl__rows">
      {education.map((e) => (
        <li key={e.id} className={`pl__row${e.degree ? '' : ' is-dim'}`}>
          {e.degree && (
            <p className="pl__ey">{e.start ? `${e.start} – ${e.expected.match(/\d{4}/)?.[0]} (expected)` : e.expected}</p>
          )}
          <h3 className="pl__h2">{e.school}</h3>
          {e.degree && (
            <p className="pl__txt">
              {e.degree.split(';').map((s) => (
                <span key={s} className="pl__ln">
                  {s.trim()}
                </span>
              ))}
            </p>
          )}
        </li>
      ))}
    </ol>
  )
}

function Publications() {
  return (
    <ol className="pl__rows">
      {publications.map((p) => (
        <li key={p.id} className="pl__row">
          <p className="pl__ey">{p.status.toLowerCase()}</p>
          <h3 className="pl__h2">{p.title}</h3>
          {p.venue && <p className="pl__txt">{p.venue}</p>}
          {(p.url || p.apa || p.bibtex) && (
            <div className="pl__acts3">
              {p.url && (
                <a className="pl__btn" href={p.url} target="_blank" rel="noreferrer" aria-label={`View paper: ${p.title} (opens in a new tab)`}>
                  View paper
                </a>
              )}
              {p.apa && <CopyBtn kind="APA" text={p.apa} />}
              {p.bibtex && <CopyBtn kind="BibTeX" text={p.bibtex} />}
            </div>
          )}
        </li>
      ))}
    </ol>
  )
}

function Experience() {
  return (
    <ol className="pl__rows">
      {experience.map((e) => (
        <li key={e.id} className="pl__row">
          <p className="pl__ey">{e.period}</p>
          <h3 className="pl__h2">{e.role}</h3>
          <p className="pl__txt">{e.organization}</p>
          <p className="pl__txt">{e.about}</p>
          <div className="pl__acts">
            <a className="pl__btn" href={e.link.href} target="_blank" rel="noreferrer" aria-label={`Visit website: ${e.link.text} (opens in a new tab)`}>
              Visit website
            </a>
            <span className="pl__mono">{e.link.text}</span>
          </div>
        </li>
      ))}
    </ol>
  )
}

function Projects() {
  return (
    <ol className="pl__rows">
      {SORTED.map((p) => (
        <li key={p.id}>
          <a
            href="#project"
            className="pl__row pl__row--link"
            aria-label={`Open ${p.title}`}
            data-project-id={p.id}
            onClick={(e) => {
              e.preventDefault()
              openProject(p.id)
            }}
          >
            {thumb(p.id) ? <img className="pl__th" src={thumb(p.id)} alt="" /> : <span className="pl__th" />}
            <span className="pl__main">
              <span className="pl__ey">
                {cat(p.category)} · {p.year}
              </span>
              <span className="pl__h2">{p.title}</span>
              <span className="pl__tags">
                {p.tags.map((t) => (
                  <span key={t} className="pl__tag">
                    {t}
                  </span>
                ))}
              </span>
            </span>
            <span className="pl__open" aria-hidden="true">
              Open
            </span>
          </a>
        </li>
      ))}
    </ol>
  )
}

function Skills() {
  return (
    <div className="pl__rows">
      {skills.map((g) => (
        <section key={g.id} className="pl__row">
          <h3 className="pl__h2">{g.title}</h3>
          <ul className="pl__tags" role="list">
            {g.items.map((it) => (
              <li key={it} className="pl__tag">
                {it}
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  )
}

function LinkTree() {
  return (
    <ul className="pl__rows" role="list" aria-label="Links">
      {profile.contact.slice(0, 2).map((c) => {
        const key = c.label.toLowerCase() as 'linkedin' | 'github'
        return (
          <li key={c.label} className="pl__row">
            <p className="pl__ey">{host(c.url)}</p>
            <h3 className="pl__h2">{c.label}</h3>
            <div className="pl__acts">
              <a className="pl__btn" href={c.url} target="_blank" rel="noreferrer" aria-label={`Open ${c.label} (opens in a new tab)`}>
                Open
              </a>
              <button type="button" className="pl__btn" aria-haspopup="dialog" onClick={() => useAppStore.getState().setQrOpen(key)}>
                View QR Code
              </button>
            </div>
          </li>
        )
      })}
    </ul>
  )
}

function ProjectDetail({ id }: { id: string }) {
  const p = projects.find((x) => x.id === id)
  const setView = useAppStore((s) => s.setView)
  const i = SORTED.findIndex((x) => x.id === id)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === 'Escape') setView('overview')
      else if (e.key === 'ArrowLeft') stepProject(-1)
      else if (e.key === 'ArrowRight') stepProject(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setView])
  useEffect(() => {
    document.querySelector<HTMLElement>('.pl__pt')?.focus({ preventScroll: true })
  }, [id])
  if (!p) return null
  const prev = SORTED[(i - 1 + SORTED.length) % SORTED.length]
  const next = SORTED[(i + 1) % SORTED.length]
  const art = ARTWORK[p.id]
  return (
    <article className="pl__detail" aria-label="Project details">
      <div className="pl__top">
        <div className="pl__step" role="group" aria-label="Project navigation">
          <button type="button" className="pl__btn pl__btn--sq" aria-label={`Previous project: ${prev.title}`} onClick={() => stepProject(-1)}>
            &lt;
          </button>
          <span className="pl__mono">
            {pad(p.position)} / {pad(SORTED.length)}
          </span>
          <button type="button" className="pl__btn pl__btn--sq" aria-label={`Next project: ${next.title}`} onClick={() => stepProject(1)}>
            &gt;
          </button>
        </div>
        <button type="button" className="pl__btn" aria-keyshortcuts="Escape" onClick={() => setView('overview')}>
          Main Menu
        </button>
      </div>
      {art?.src && <img className="pl__art" src={art.src} alt={`${p.title} artwork`} style={art.focus ? { objectPosition: art.focus } : undefined} />}
      <p className="pl__ey">
        {p.year} · {cat(p.category)}
      </p>
      <h1 className="pl__pt" tabIndex={-1}>
        {p.title}
      </h1>
      <p className="pl__txt">{rich(p.description)}</p>
      <ul className="pl__tags" role="list">
        {p.tags.map((t) => (
          <li key={t} className="pl__tag">
            {t}
          </li>
        ))}
      </ul>
      {p.links.some((l) => l.url) && (
        <div className="pl__links">
          {p.links
            .filter((l) => l.url)
            .map((l, k) => (
              <a key={`${l.label}-${k}`} className="pl__btn" href={l.url} target="_blank" rel="noreferrer" aria-label={`${l.label} (opens in a new tab)`}>
                {l.label}
              </a>
            ))}
        </div>
      )}
    </article>
  )
}

const BODY: Partial<Record<SectionId, () => JSX.Element>> = {
  education: Education,
  publications: Publications,
  experience: Experience,
  projects: Projects,
  skills: Skills,
  linktree: LinkTree,
}

export function PlainShell() {
  const section = useAppStore((s) => s.section)
  const view = useAppStore((s) => s.view)
  const activeId = useAppStore((s) => s.activeProjectId)
  const detail = view === 'detail' && !!activeId
  const Body = BODY[section]
  const ref = useRef<HTMLDivElement>(null)
  const lastId = useRef<string | null>(null)
  useEffect(() => {
    if (activeId) lastId.current = activeId
    else if (!detail && lastId.current) {
      ref.current?.querySelector<HTMLElement>(`[data-project-id="${lastId.current}"]`)?.focus()
      lastId.current = null
    }
  }, [detail, activeId])
  if (!Body) return null
  return (
    <div className="pl" ref={ref}>
      <div className="pl__dim" aria-hidden="true" />
      <div className="pl__scroll" key={detail ? `p-${activeId}` : section}>
        <div className="pl__col">
          {detail && activeId ? (
            <ProjectDetail id={activeId} />
          ) : (
            <>
              <Head section={section} />
              <Body />
            </>
          )}
        </div>
      </div>
    </div>
  )
}
