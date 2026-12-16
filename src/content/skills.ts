import type { SkillGroup } from './types'

export const skills: SkillGroup[] = [
  { id: 'languages', title: 'Programming Languages', items: ['Python', 'R', 'SQL', 'Java', 'JavaScript', 'TypeScript', 'Bash'] },
  { id: 'ml', title: 'ML & Statistical Computing', items: ['Optuna', 'Gradient Boosting', 'Scikit-learn', 'SciPy', 'Statsmodels'] },
  { id: 'ai', title: 'AI & Inference', items: ['LLM Agent Workflows', 'Generative Models', 'PyTorch', 'Hugging Face'] },
  { id: 'tools', title: 'Infrastructure & Development Tools', items: ['AWS', 'Docker', 'Linux', 'CI/CD', 'LaTeX'] },
  { id: 'data', title: 'Databases & Distributed Computing', items: ['Apache Spark', 'PostgreSQL', 'Dask'] },
  { id: 'robotics', title: 'Robotics & Physics Simulation', items: ['NVIDIA Isaac Sim', 'NVIDIA Isaac Lab', 'MuJoCo'] },
  { id: 'frontend', title: 'Frontend & Web Development', items: ['React', 'HTML', 'CSS', 'D3.js', 'Three.js', 'WebGL', 'Framer Motion', 'Vite'] },
]
