import type { CSSProperties } from 'react'
import { SECTION_ORDER } from '../../config/sections'
import { projects } from '../../content/projects'
import { useAppStore } from '../../store/useAppStore'

const pad = (n: number) => String(n).padStart(2, '0')

export function useVectorheartAttrs() {
  const section = useAppStore((s) => s.section)
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const tier = useAppStore((s) => s.quality.tier)
  const idx = SECTION_ORDER.indexOf(section)
  const pIdx = projects.findIndex((p) => p.id === activeProjectId)
  const chrome = {
    'data-shell': 'console',
    'data-tier': tier,
  }
  return {
    ...chrome,
    'data-vectorheart': 'on',
    'data-vh-flip': idx % 2,
    style: {
      '--vh-pcode': `"PRJ_${pad(pIdx + 1)} // DTL"`,
    } as CSSProperties,
  }
}
