import { useState } from 'react'
import { motion } from 'framer-motion'
import { education } from '../../../content/education'
import { EASE_OUT } from '../../../config/motionTokens'
import { VerticalWord } from '../../VerticalWord'
import { spellKick } from '../../../three/spellKick'

export function EducationPage() {
  const [activeId, setActiveId] = useState(education[0]?.id)
  return (
    <div className="pe">
      <h2 className="sr-only">Education</h2>
      <VerticalWord>ACADEMICS</VerticalWord>
      <div className="pe__col">
        <ol className="pe__rail" aria-label="Education timeline">
          {education.map((e, i) => {
            const on = e.id === activeId
            const year = e.expected.match(/\d{4}/)?.[0]
            return (
              <motion.li key={e.id} layout transition={{ duration: 0.2, ease: EASE_OUT }} className="pe__node" data-on={on ? '' : undefined}>
                <span className="pe__marker" aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                {on ? (
                  <article className="pe__card">
                    <h3 className="pe__school">{e.school}</h3>
                    <p className="pe__degree">
                      {e.degree.split(';').map((s) => (
                        <span key={s} className="pe__degree-line">{s.trim()}</span>
                      ))}
                    </p>
                    <p className="pe__exp">{e.start ? `${e.start} - ${year} (expected)` : `EXPECTED ${year}`}</p>
                  </article>
                ) : !e.degree ? (
                  <div className="pe__row pe__row--tbc">
                    <span>{e.school}</span>
                  </div>
                ) : (
                  <button type="button" className="pe__row" onClick={() => (setActiveId(e.id), void spellKick.n++)} data-lock-target="row">
                    <span>{e.school}</span>
                    <span>{year}</span>
                  </button>
                )}
              </motion.li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}
