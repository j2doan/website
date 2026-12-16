import type { ReactNode } from 'react'

export function NavSafe({ children, fill = false, className = '' }: { children: ReactNode; fill?: boolean; className?: string }) {
  return <div className={`nav-safe${fill ? ' nav-safe--fill' : ''} ${className}`.trim()}>{children}</div>
}
