import type { ElementType } from 'react'

export function SlantTitle({
  title,
  code,
  as: Tag = 'h2',
  hairline = true,
}: {
  title: string
  code?: string
  as?: ElementType
  hairline?: boolean
}) {
  return (
    <header className="kit-title">
      {code && <span className="kit-title__code">{code}</span>}
      <Tag className="kit-title__text">{title}</Tag>
      {hairline && <span className="kit-title__hair" aria-hidden="true" />}
    </header>
  )
}
