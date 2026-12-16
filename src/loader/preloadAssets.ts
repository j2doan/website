import { ARTWORK } from '../content/artwork'

function collectImageManifest(): string[] {
  const seen = new Set<string>()
  const urls: string[] = []
  for (const def of Object.values(ARTWORK)) {
    const src = (def?.src ?? '').trim()
    if (src && !seen.has(src)) {
      seen.add(src)
      urls.push(src)
    }
  }
  return urls
}

export function preloadImages(): Promise<void> {
  const urls = collectImageManifest()
  if (urls.length === 0) return Promise.resolve()
  return Promise.all(
    urls.map(
      (url) =>
        new Promise<void>((resolve) => {
          const img = new Image()
          const done = () => resolve()
          img.onload = () => {
            void img.decode().catch(() => undefined).finally(done)
          }
          img.onerror = done
          img.src = url
        }),
    ),
  ).then(() => undefined)
}
