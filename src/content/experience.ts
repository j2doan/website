import type { ExperienceEntry } from './types'

export const experience: ExperienceEntry[] = [
  {
    id: 'entry-one',
    role: 'Undergraduate Research Assistant',
    organization: 'MOSAIC Laboratory, Halıcıoğlu Data Science Institute',
    period: 'June 2025 — Present',
    about: 'Mobile sensing lab building AI-enabled systems that turn sensor signals into health insights.',
    link: { href: 'https://mosaic-laboratory.github.io/', text: 'mosaic-laboratory.github.io' },
  },
  {
    id: 'entry-two',
    role: 'Guest Lecturer & Project Mentor',
    organization: 'DataJam, Canyon Crest Academy',
    period: 'Fall 2025 — Present',
    about: 'Nonprofit running data science competitions for students, guided by college mentors.',
    link: { href: 'https://thedatajam.org/', text: 'thedatajam.org' },
  },
  {
    id: 'entry-three',
    role: 'Instructional Assistant',
    organization: 'Halıcıoğlu Data Science Institute',
    period: 'March 2025 — Present',
    about: 'UC San Diego program where undergraduates tutor and support data science courses.',
    link: { href: 'https://datascience.ucsd.edu/current-students/dsc-tutors/', text: 'datascience.ucsd.edu' },
  },
]
