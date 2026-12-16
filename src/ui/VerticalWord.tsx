import { useLayoutEffect, useRef } from 'react'

export function VerticalWord({ children }: { children: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const fit = () => {
      el.style.fontSize = '100px'
      const len = el.getBoundingClientRect().height || 1
      el.style.fontSize = `${((window.innerHeight * 0.96) / len) * 100}px`
    }
    fit()
    void document.fonts?.ready.then(fit)
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [])
  return (
    <span ref={ref} className="vword" aria-hidden="true">
      {children}
    </span>
  )
}
