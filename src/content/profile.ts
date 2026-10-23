import type { Profile } from './types'

// Replace these identity and contact values with the final portfolio content.
export const profile: Profile = {
  codename: 'PORTFOLIO',
  title: '',
  // Tag types: DOMAIN, CRAFT, MINDSET
  tagline: 'MACHINE LEARNING · FULL-STACK DEVELOPMENT · PRODUCT DESIGN',
  tags: ['MACHINE LEARNING', 'FULL-STACK DEVELOPMENT', 'PRODUCT DESIGN'],
  origin: `

  Hello, my name is Jacob.

  I am a data scientist interested in the intersection of Human-Computer Interaction, Visual Design, and Perceptual Encoding. I believe the value of information is determined not only by what it contains, but by how effectively it can be understood.

  My research focuses on measuring whether visual design choices help people perceive and comprehend information, using controlled experiments and predictive modeling to test how much structure good design requires. My goal is to find the balance between designer intuition and rule-based design, so that complex data and model outputs are communicated accurately and with less effort.

`,
  creditsNote: 'All third-party media credits are listed in the source files (credits.txt)',
  contact: [
    { label: 'LINKEDIN', url: 'https://linkedin.com/in/jacob-doan-9b61ba35a' },
    { label: 'GITHUB', url: 'https://github.com/j2doan' },
  ],
}
