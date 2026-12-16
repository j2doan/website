import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html } from '@react-three/drei'
import * as THREE from 'three'
import { ThinkingOrb } from 'thinking-orbs'
import { projects } from '../../content/projects'
import { useAppStore } from '../../store/useAppStore'
import { floorState, ledgerCam, orbitState, updateOrbits } from '../regions/positions'
import { floorLayout } from '../regions/keyframes'
import { openProject } from '../TransitionManager'
import { PROJECT_ORB_STATES } from '../../config/orb'
import { motionClock } from '../motionClock'
import { BEATS, easeOutBack, intro, ramp, smooth } from '../introClock'

const LEAVE_DELAY_MS = 120
const noRaycast = () => {}
const ORB_REF_HEIGHT = 900
const _p = new THREE.Vector3()

export function ProjectOrbits() {
  const activeProjectId = useAppStore((s) => s.activeProjectId)
  const view = useAppStore((s) => s.view)
  const loadPhase = useAppStore((s) => s.loadPhase)
  const hoveredProjectId = useAppStore((s) => s.hoveredProjectId)
  const motionPaused = useAppStore((s) => s.motionPaused)
  const lowTier = useAppStore((s) => s.quality.tier === 'low')
  const skillsHidden = useAppStore((s) => s.section === 'skills' && s.view === 'overview')
  const setHovered = useAppStore((s) => s.setHoveredProjectId)
  const onProjects = useAppStore((s) => s.section === 'projects')

  const selectableRef = useRef(false)

  const groups = useRef<(THREE.Group | null)[]>([])
  const visuals = useRef<(HTMLDivElement | null)[]>([])
  const anchors = useRef<(HTMLDivElement | null)[]>([])
  const sparks = useRef<(HTMLSpanElement | null)[]>([])
  const hits = useRef<(THREE.Mesh | null)[]>([])
  const igniteDirty = useRef(false)
  const leaveTimer = useRef<number | undefined>(undefined)
  const orbK = useThree((s) => s.size.height) / ORB_REF_HEIGHT
  const distances = useRef(new Float32Array(projects.length))
  const activeIndex = useMemo(
    () => (activeProjectId ? Math.max(0, (projects.find((p) => p.id === activeProjectId)?.position ?? 1) - 1) : -1),
    [activeProjectId],
  )

  const hoverable = view !== 'detail' && loadPhase === 'access' && onProjects
  useEffect(() => {
    if (hoverable) return
    window.clearTimeout(leaveTimer.current)
    document.body.style.cursor = ''
    if (!onProjects) setHovered(null)
  }, [hoverable, onProjects, setHovered])
  useEffect(
    () => () => {
      window.clearTimeout(leaveTimer.current)
      document.body.style.cursor = ''
    },
    [],
  )

  useFrame(({ camera, size }, dt) => {
    const st = useAppStore.getState()
    const want = floorLayout() && st.section === 'projects' && st.view === 'overview' && st.loadPhase === 'access' ? 1 : 0
    if (st.motionPaused || st.view === 'detail') floorState.t = want
    else floorState.t += Math.sign(want - floorState.t) * Math.min(dt, 0.05) / 0.8
    if (Math.abs(want - floorState.t) < 0.03) floorState.t = want
    floorState.t = Math.min(1, Math.max(0, floorState.t))
    floorState.w = size.width
    floorState.h = size.height
    camera.updateMatrixWorld()
    floorState.cam = camera
    floorState.arrive = Math.min(1, Math.max(0, (3 - camera.position.distanceTo(ledgerCam.position)) / 2.2))
    updateOrbits(motionClock.orbitT, projects.length)
    const skillsRing = st.section === 'skills' && st.view === 'overview'

    let nearest = Infinity
    let farthest = 0
    for (let i = 0; i < projects.length; i++) {
      const group = groups.current[i]
      if (group) {
        group.position.set(
          orbitState.positions[i * 3],
          orbitState.positions[i * 3 + 1],
          orbitState.positions[i * 3 + 2],
        )
        if (st.view === 'detail' && i === activeIndex && floorLayout()) group.position.set(2.66, 2.94, 0)
      }

      if (group) group.scale.setScalar(1)
      if (group) {
        const distance = camera.position.distanceTo(group.position)
        const hit = hits.current[i]
        if (hit) {
          const base = projects[i].featured ? 1.3 : 1.15
          const px = (2 * distance * Math.tan((camera as THREE.PerspectiveCamera).fov * Math.PI / 360)) / size.height
          hit.scale.setScalar(skillsRing ? 0.0001 : base + (Math.min(base, 46 * orbK * px) - base) * floorState.t)
        }
        distances.current[i] = distance
        if (distance < nearest) nearest = distance
        if (distance > farthest) farthest = distance
      }
    }

    const igniting = intro.mode !== 'plain' && intro.t < BEATS.orbStart + BEATS.orbStep * projects.length + BEATS.orbDur
    if (igniting || igniteDirty.current) {
      igniteDirty.current = igniting
      for (let i = 0; i < projects.length; i++) {
        const anchor = anchors.current[i]
        const spark = sparks.current[i]
        if (!anchor || !spark) continue
        if (!igniting) {
          anchor.style.willChange = ''
          anchor.style.opacity = ''
          anchor.style.scale = ''
          spark.style.opacity = ''
          continue
        }
        const k = ramp(intro.t, BEATS.orbStart + i * BEATS.orbStep, BEATS.orbStart + i * BEATS.orbStep + BEATS.orbDur)
        anchor.style.willChange = 'opacity, scale'
        anchor.style.opacity = String(smooth(ramp(k, 0, 0.3)))
        anchor.style.scale = String(k <= 0 ? 0 : easeOutBack(k))
        spark.style.opacity = String(k > 0 && k < 0.5 ? 0.85 * (1 - k * 2) ** 2 : 0)
      }
    }

    if (floorState.t > 0) {
      camera.updateMatrixWorld()
      const op = floorState.arrive * Math.min(1, Math.max(0, (floorState.t - 0.7) / 0.3))
      for (let i = 0; i < projects.length; i++) {
        const row = floorState.rows[i]
        const group = groups.current[i]
        if (!row || !group) continue
        _p.copy(group.position).project(camera)
        const x = (_p.x * 0.5 + 0.5) * size.width
        const y = (-_p.y * 0.5 + 0.5) * size.height
        const left = x + 54 * orbK
        row.style.transform = `translate3d(${left.toFixed(1)}px, ${y.toFixed(1)}px, 0)`
        row.style.width = `${Math.max(240, floorState.right - left).toFixed(0)}px`
        row.style.opacity = op.toFixed(3)
        row.style.pointerEvents = op > 0.5 ? 'auto' : 'none'
      }
    }

    if (nearest === Infinity) return

    const range = Math.max(0.001, farthest - nearest)
    for (let i = 0; i < projects.length; i++) {
      const visual = visuals.current[i]
      if (!visual) continue
      const relativeDistance = (distances.current[i] - nearest) / range
      visual.style.opacity = skillsRing ? '0' : String(1 - relativeDistance * 0.35)
    }
  })

  return (
    <group>
      {projects.map((p, i) => (
        <group
          key={p.id}
          ref={(el) => {
            groups.current[i] = el
          }}
        >
          <Html
            center
            zIndexRange={[1, 0]}
            className={`project-orb-html${onProjects ? '' : ' is-off'}${
              view === 'detail' && i === activeIndex
                ? ' is-active'
                : view === 'detail'
                  ? ' is-dim'
                  : hoveredProjectId === p.id
                    ? ' is-hover'
                    : ''
            }`}
            style={{ pointerEvents: 'none' }}
          >
            <div
              className="project-orb__anchor"
              ref={(element) => {
                anchors.current[i] = element
              }}
            >
              <span
                className="project-orb__spark"
                aria-hidden="true"
                ref={(element) => {
                  sparks.current[i] = element
                }}
              />
              <div className="project-orb__scale" style={{ scale: String(orbK) }}>
                <div
                  ref={(element) => {
                    visuals.current[i] = element
                  }}
                  className="project-orb__visual"
                  data-project-id={p.id}
                  aria-hidden={onProjects ? undefined : true}
                >
                  <ThinkingOrb
                    state={PROJECT_ORB_STATES[i]}
                    size={64}
                    theme="dark"
                    paused={motionPaused || lowTier || skillsHidden || (view === 'detail' && i !== activeIndex)}
                    aria-label={`${p.title} project orb`}
                  />
                </div>
              </div>
            </div>
          </Html>
          <mesh
            ref={(el) => {
              hits.current[i] = el
            }}
            scale={p.featured ? 1.3 : 1.15}
            raycast={onProjects ? THREE.Mesh.prototype.raycast : noRaycast}
            onPointerDown={() => {
              if (useAppStore.getState().section !== 'projects') return
              selectableRef.current = loadPhase === 'access' && !intro.active
            }}
            onPointerOver={(e) => {
              if (!hoverable || e.nativeEvent.pointerType === 'touch' || useAppStore.getState().section !== 'projects') return
              e.stopPropagation()
              window.clearTimeout(leaveTimer.current)
              document.body.style.cursor = 'pointer'
              setHovered(p.id)
            }}
            onPointerOut={() => {
              window.clearTimeout(leaveTimer.current)
              leaveTimer.current = window.setTimeout(() => {
                document.body.style.cursor = ''
                if (useAppStore.getState().hoveredProjectId === p.id) setHovered(null)
              }, LEAVE_DELAY_MS)
            }}
            onClick={(e) => {
              e.stopPropagation()
              if (view === 'detail' || !selectableRef.current || useAppStore.getState().section !== 'projects') return
              openProject(p.id)
            }}
          >
            <sphereGeometry args={[1, 16, 16]} />
            <meshBasicMaterial colorWrite={false} depthWrite={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}
