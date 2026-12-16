import { profile } from '../../../content/profile'
import { heroCopy } from '../../../content/heroCopy'

export function ProfileBody() {
  const copy = heroCopy
  return (
    <div className="pf-body">
      <h2 className="sr-only">
        {[copy.eyebrow, ...copy.headline].filter(Boolean).join(' ')}
      </h2>
      <p className="sr-only">{copy.sub}</p>
      <ul className="sr-only" aria-label="Focus areas">
        {profile.tags.map((t) => (
          <li key={t}>{t}</li>
        ))}
      </ul>
    </div>
  )
}
