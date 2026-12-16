import { useRef, useState } from 'react'

function legacyCopy(text: string): boolean {
  const ta = document.createElement('textarea')
  ta.value = text
  ta.setAttribute('readonly', '')
  ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0'
  document.body.appendChild(ta)
  ta.select()
  let ok = false
  try {
    ok = document.execCommand('copy')
  } catch {
    ok = false
  }
  ta.remove()
  return ok
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return legacyCopy(text)
  }
}

export function CopyCite({ apa, bibtex }: { apa?: string; bibtex?: string }) {
  const [done, setDone] = useState<'APA' | 'BibTeX' | null>(null)
  const [msg, setMsg] = useState('')
  const timer = useRef<number>()
  if (!apa && !bibtex) return null

  const copy = async (kind: 'APA' | 'BibTeX', text: string) => {
    const ok = await copyText(text)
    window.clearTimeout(timer.current)
    setDone(ok ? kind : null)
    setMsg(ok ? `${kind} citation copied` : `Could not copy the ${kind} citation`)
    timer.current = window.setTimeout(() => {
      setDone(null)
      setMsg('')
    }, 2200)
  }

  const btn = (kind: 'APA' | 'BibTeX', text?: string) =>
    text ? (
      <button type="button" className="cite__btn" data-lock-target="cite" onClick={() => void copy(kind, text)}>
        <span className="cite__txt">{done === kind ? 'Copied' : `Copy ${kind}`}</span>
      </button>
    ) : null

  return (
    <div className="cite">
      {btn('APA', apa)}
      {btn('BibTeX', bibtex)}
      <span className="sr-only" role="status">
        {msg}
      </span>
    </div>
  )
}
