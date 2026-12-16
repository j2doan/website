import { profile } from '../content/profile'
import { education } from '../content/education'
import { publications } from '../content/publications'
import { experience } from '../content/experience'
import { projects } from '../content/projects'
import { skills } from '../content/skills'
import { SECTIONS, type SectionId } from '../config/sections'
import { CATEGORY_LABEL } from './meta'
import { rich } from './RichText'
import { ExtMark } from './ExtMark'

function ExtLink({ href, label, name }: { href: string; label: string; name?: string }) {
  return (
    <a
      className="fb-link"
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={`${name ?? label} (opens in a new tab)`}
    >
      {label} <ExtMark />
    </a>
  )
}

function Profile() {
  const paras = profile.origin.trim().split(/\n\s*\n/).map((p) => p.trim())
  return (
    <>
      {paras.map((p) => (
        <p key={p}>{rich(p)}</p>
      ))}
      <ul className="fb-tags" aria-label="Focus areas">
        {profile.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
      <p className="fb-note">{profile.creditsNote}</p>
    </>
  )
}

function Education() {
  return (
    <>
      {education.map((e) => (
        <article key={e.id} className="fb-entry">
          <h3>{e.school}</h3>
          <p>{e.degree}</p>
          <p className="fb-meta">
            {e.gpa && `GPA ${e.gpa} · `}{e.expected}
          </p>
        </article>
      ))}
    </>
  )
}

function Publications() {
  return (
    <>
      {publications.map((p) => (
        <article key={p.id} className="fb-entry">
          <p className="fb-meta">{p.status}</p>
          <h3>{p.title}</h3>
          <p>{p.venue}</p>
          {p.url && <ExtLink href={p.url} label="VIEW PAPER" />}
        </article>
      ))}
    </>
  )
}

function Experience() {
  return (
    <>
      {experience.map((e) => (
        <article key={e.id} className="fb-entry">
          <h3>{e.role}</h3>
          <p>{e.organization}</p>
          <p className="fb-meta">{e.period}</p>
          <p>{e.about}</p>
          <ExtLink href={e.link.href} label={e.link.text} />
        </article>
      ))}
    </>
  )
}

function Projects() {
  return (
    <>
      {projects.map((p) => (
        <article key={p.id} className="fb-entry">
          <p className="fb-meta">
            {CATEGORY_LABEL[p.category]} · {p.year}
          </p>
          <h3>{p.title}</h3>
          <p>{p.description}</p>
          {p.tags.length > 0 && (
            <ul className="fb-tags" aria-label={`${p.title} tags`}>
              {p.tags.map((t) => (
                <li key={t}>{t}</li>
              ))}
            </ul>
          )}
          {p.links.length > 0 && (
            <ul className="fb-links">
              {p.links.map((l) => (
                <li key={l.url}>
                  <ExtLink href={l.url} label={l.label} name={`${l.label}, ${p.title}`} />
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </>
  )
}

function Skills() {
  return (
    <>
      {skills.map((g) => (
        <div key={g.id} className="fb-entry">
          <h3>{g.title}</h3>
          <ul className="fb-tags">
            {g.items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </div>
      ))}
    </>
  )
}

function LinkTree() {
  return (
    <ul className="fb-links">
      {profile.contact.map((c) => (
        <li key={c.label}>
          <ExtLink href={c.url} label={c.label} name={`${c.label} contact link`} />
        </li>
      ))}
    </ul>
  )
}

const BODIES: Record<SectionId, () => JSX.Element> = {
  profile: Profile,
  education: Education,
  publications: Publications,
  experience: Experience,
  projects: Projects,
  skills: Skills,
  linktree: LinkTree,
}

export function Fallback() {
  return (
    <div className="fallback">
      <main className="fallback__col">
        <header>
          <h1>{profile.codename}</h1>
          <p className="fb-meta">{profile.tagline}</p>
          <p className="fallback__notice" role="note">
            The interactive 3D experience needs WebGL, which is not available here. All of the
            content is below.
          </p>
        </header>
        {SECTIONS.map((s) => {
          const Body = BODIES[s.id]
          return (
            <section key={s.id} aria-labelledby={`fb-${s.id}`}>
              <h2 id={`fb-${s.id}`}>{s.title}</h2>
              <p className="fb-sub">{s.subtitle}</p>
              <Body />
            </section>
          )
        })}
      </main>
    </div>
  )
}
