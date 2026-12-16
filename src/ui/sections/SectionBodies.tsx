import { education } from '../../content/education'
import type { SectionId } from '../../store/useAppStore'
import { Projects } from './ProjectsBody'
import { PublicationsPage } from '../pages/publications/PublicationsPage'
import { SECTIONS } from '../../config/sections'
import { ProfileBody } from '../pages/profile/ProfileBody'
import { EducationPage } from '../pages/education/EducationPage'
import { ExperiencePage } from '../pages/experience/ExperiencePage'
import { SkillsPage } from '../pages/skills/SkillsPage'
import { LinkTreePage } from '../pages/linktree/LinkTreePage'


export function Education() {
  return (
    <>
      {education.map((e) => (
        <article key={e.id} className="ly ly--edu">
          <h3 className="ly__title">{e.school}</h3>
          <p className="ly__text">{e.degree}</p>
          <p className="ly__meta">
            <span>GPA {e.gpa}</span>
            <span className="ly__tab">{e.expected}</span>
          </p>
        </article>
      ))}
    </>
  )
}

const BODIES: Record<SectionId, () => JSX.Element> = {
  profile: ProfileBody,
  education: EducationPage,
  publications: PublicationsPage,
  experience: ExperiencePage,
  projects: Projects,
  skills: SkillsPage,
  linktree: LinkTreePage,
}

export function SectionBody({ section }: { section: SectionId }) {
  const Body = BODIES[section]
  const word = SECTIONS.find((x) => x.id === section)
  const ghost = (word?.kineticWord_bottom || word?.kineticWord_top || '').trim()
  return (
    <div className={`sx-body sx-body--${section}`} data-shell="on">
      <Body />
      {section !== 'profile' && ghost && (
        <div className="sx-ghost" aria-hidden="true">
          <span className="sx-ghost__word">{ghost}</span>
        </div>
      )}
    </div>
  )
}
