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

  I am a data scientist interested in the intersection of Explainable AI, Human-Computer Interaction, and Perceptual Encoding. I believe the value of information is determined not only by what it contains, but by how effectively it can be understood.

  My research focuses on the representation and communication of complex, high-dimensional information underlying AI decisions. I am particularly interested in adaptive visual systems that optimize how this information is communicated and perceived, with the goal of enabling humans to better understand, evaluate, and supervise complex AI systems.

`,
  creditsNote: 'All third-party media credits are listed in the source files (credits.txt)',
  contact: [
    { label: 'LINKEDIN', url: 'https://linkedin.com/in/jacob-doan-9b61ba35a' },
    { label: 'GITHUB', url: 'https://github.com/j2doan' },
  ],
}
