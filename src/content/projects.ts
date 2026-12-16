import type { Project } from './types'
import { ORB_PALETTE } from '../theme/palette'

export const projects: Project[] = [
  {
    id: 'project-one',
    title: 'DSCForge',
    description:
      'An open-source Python package published on PyPI designed to streamline data science workflows. Developed a modular command-line interface (CLI), standardized project architecture, and comprehensive documentation to enhance reproducibility and developer efficiency across the lifecycle of data projects.',
    category: 'software-engineering',
    tags: ['cli', 'docker', 'agentic-planning'],
    year: '2026',
    featured: true,
    position: 1,
    accent: ORB_PALETTE[0],
    links: [
      { label: 'GITHUB', url: 'https://github.com/j2doan/dscforge' },
      { label: 'PYPI', url: 'https://pypi.org/project/dscforge/' },
    ],
  },
  {
    id: 'project-two',
    title: 'Drone Degradation Control',
    description:
      'A quadrotor simulation study of flying through a sudden motor thrust loss. Compared a PID baseline against learned PPO controllers, cutting crash rates on survivable faults from 31.0% to under 6% on a held-out test.',
    category: 'machine-learning',
    tags: ['capstone', 'reinforcement-learning', 'simulation'],
    year: '2026',
    featured: false,
    position: 2,
    accent: ORB_PALETTE[1],
    links: [
      { label: 'GITHUB', url: 'https://github.com/j2doan/drone-degradation-control' },
    ],
  },
  {
    id: 'project-four',
    title: 'DataJam Lecture Animations & Notebooks',
    description:
      'An interactive website that turns Jupyter-notebook DataJam lectures into live, hands-on lessons for classroom demonstrations. In development; no repository yet.',
    category: 'software-engineering',
    tags: ['jupyter', 'animations', 'education'],
    year: '2026',
    featured: false,
    position: 3,
    accent: ORB_PALETTE[2],
    links: [],
  },
  {
    id: 'project-three',
    title: 'Interactive Wildfire Narrative Website',
    description:
      'An interactive data storytelling platform analyzing 2,380+ NASA MODIS wildfire records. Features a time-animated geospatial map and a dynamic ranking system to visualize 10-year fire trends. Implemented a supervised classification model to predict wildfire occurrence from minimal temporal and regional inputs using custom preprocessing and feature encoding pipelines.',
    category: 'machine-learning',
    tags: ['geospatial', 'classification', 'storytelling'],
    year: '2025',
    featured: true,
    position: 4,
    accent: ORB_PALETTE[3],
    links: [
      { label: 'GITHUB', url: 'https://github.com/j2doan/wildfire-interactive-narrative' },
      { label: 'Website', url: 'https://j2doan.github.io/wildfire-interactive-narrative/' },
    ],
  },
  {
    id: 'project-five',
    title: 'Goodreads Behavior Prediction Modeling',
    description:
      'Recommender-systems project predicting whether a user read a book, its star rating and its genre from Goodreads data. Built seven model versions, from a simple baseline to stacked matrix factorization, gradient-boosted tree and RoBERTa text models, and benchmarked them on a held-out split.',
    category: 'machine-learning',
    tags: ['recommender-systems', 'modeling', 'leaderboards'],
    year: '2025',
    featured: false,
    position: 5,
    accent: ORB_PALETTE[4],
    links: [{ label: 'GITHUB', url: 'https://github.com/j2doan/user-behavior-modeling' }],
  },
  {
    id: 'project-six',
    title: 'Community Candy Event Analytics Dashboard',
    description:
      'An archive and statistics dashboard for every Candy Event, a community Discord event. Tracks participant candy totals, rankings and event-wide statistics across years with interactive progression charts and z-score visualizations.',
    category: 'data-viz',
    tags: ['dashboard', 'statistics', 'tracking'],
    year: '2025',
    featured: false,
    position: 6,
    accent: ORB_PALETTE[5],
    links: [
      { label: 'GITHUB', url: 'https://github.com/j2doan/asianhood-candy' },
    ],
  },
  {
    id: 'project-seven',
    title: 'Quoridor KitPvP Networked Multiplayer Gaming',
    description:
      'A Pygame version of the board game Quoridor with LAN multiplayer and one-use ability kits. A host-authoritative design validates each action and relays it to both players, using UDP room discovery and TCP gameplay to keep matches in sync.',
    category: 'software-engineering',
    tags: ['pygame', 'lan-multiplayer', 'board-game'],
    year: '2026',
    featured: false,
    position: 7,
    accent: ORB_PALETTE[6],
    links: [{ label: 'GITHUB', url: 'https://github.com/j2doan/quoridor-kit-pvp' }],
  },
]
