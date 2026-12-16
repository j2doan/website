export interface ArtworkDef {
  src: string
  focus?: string
  title: string
  caption: string
}

import dscforgeImage from './images/dscforge.jpg'
import droneImage from './images/drone.jpg'
import datajamImage from './images/datajam.jpg'
import wildfireImage from './images/wildfire.jpg'
import goodreadsImage from './images/goodreads.jpg'
import quoridorImage from './images/quoridor.jpg'
import candyImage from './images/candy.jpg'

export const ARTWORK: Record<string, ArtworkDef> = {
  'project-one': { src: dscforgeImage, focus: '50% 62%', title: '', caption: 'CLI · DOCKER · AGENTIC-PLANNING' },
  'project-two': { src: droneImage, focus: '50% 35%', title: '', caption: 'CAPSTONE · REINFORCEMENT-LEARNING · SIMULATION' },
  'project-four': { src: datajamImage, title: '', caption: 'JUPYTER · ANIMATIONS · EDUCATION' },
  'project-three': { src: wildfireImage, title: '', caption: 'GEOSPATIAL · CLASSIFICATION · STORYTELLING' },
  'project-five': { src: goodreadsImage, title: '', caption: 'RECOMMENDER-SYSTEMS · MODELING · LEADERBOARDS' },
  'project-six': { src: candyImage, title: '', caption: 'DASHBOARD · STATISTICS · TRACKING' },
  'project-seven': { src: quoridorImage, focus: '50% 40%', title: '', caption: 'PYGAME · LAN-MULTIPLAYER · BOARD-GAME' },
}
