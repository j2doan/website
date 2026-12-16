import type { PublicationEntry } from './types'

const BIBTEX_ONE = [
  '@article{doering2026structured,',
  '  title   = {Structured Machine Theory of Mind from Agent Trajectories},',
  '  author  = {Doering, Nigel F. and',
  '             Malladi, Rahath and',
  '             Sangwan, Arshia and',
  '             Tonmoy, M. Tanjid Hasan and',
  '             Doan, Jacob and',
  '             Danks, David and',
  '             Rahman, Tauhidur},',
  '  journal = {arXiv preprint arXiv:2611.07208},',
  '  year    = {2026},',
  '  doi     = {10.48550/arXiv.2611.07208},',
  '  url     = {https://arxiv.org/abs/2611.07208}',
  '}',
].join('\n')

const APA_ONE =
  'Doering, N. F., Malladi, R., Sangwan, A., Tonmoy, M. T. H., Doan, J., Danks, D., & Rahman, T. (2026). Structured machine theory of mind from agent trajectories [Preprint]. arXiv. https://doi.org/10.48550/arXiv.2611.07208'

export const publications: (PublicationEntry & { apa?: string; bibtex?: string })[] = [
  {
    id: 'publication-one',
    title: 'Structured Machine Theory of Mind from Agent Trajectories',
    status: 'PUBLISHED',
    venue: 'Transactions on Machine Learning Research (TMLR)',
    url: 'https://arxiv.org/html/2611.07208v1',
    apa: APA_ONE,
    bibtex: BIBTEX_ONE,
  },
  {
    id: 'publication-two',
    title: 'Effects of Wearable Stress Feedback on Perceived Stress, Physiology, and Trust',
    status: 'IN PROGRESS',
    venue: '',
    url: '',
  },
  {
    id: 'publication-three',
    title: 'Drone Degradation Control Adaptation through Proximal Policy Optimization',
    status: 'IN PROGRESS',
    venue: '',
    url: '',
  },
]
