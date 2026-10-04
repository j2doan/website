// Shared inline SVG icons for the overlay UI.

interface IconProps {
  size?: number
  className?: string
}

/** Section navigation glyphs. Kept inline so the nav has no icon dependency. */
export function SectionIcon({ section, size = 18, className }: IconProps & { section: string }) {
  const paths: Record<string, React.ReactNode> = {
    profile: <><circle cx="10" cy="7" r="2.5" /><path d="M4.5 17c.7-3 2.5-4.5 5.5-4.5s4.8 1.5 5.5 4.5" /></>,
    education: <><path d="M2.5 5.5 10 2l7.5 3.5L10 9 2.5 5.5Z" /><path d="M5 7v5.5c2.7 2 7.3 2 10 0V7M17.5 6v6" /></>,
    publications: <><path d="M4 3.5h9.5A2.5 2.5 0 0 1 16 6v11H6.5A2.5 2.5 0 0 1 4 14.5v-11Z" /><path d="M4 14.5A2.5 2.5 0 0 1 6.5 12H16M7.5 6.5h5" /></>,
    experience: <><rect x="3" y="5.5" width="14" height="10" rx="1" /><path d="M7 5.5V4h6v1.5M3 9h14M8.5 9v2h3V9" /></>,
    projects: <><rect x="3" y="3" width="5" height="5" rx=".5" /><rect x="12" y="3" width="5" height="5" rx=".5" /><rect x="3" y="12" width="5" height="5" rx=".5" /><rect x="12" y="12" width="5" height="5" rx=".5" /></>,
    skills: <><path d="m10 2 1.5 5 4.5 1.5-4.5 1.5L10 15l-1.5-5L4 8.5 8.5 7 10 2Z" /><path d="m16 13 .7 2.3L19 16l-2.3.7L16 19l-.7-2.3L13 16l2.3-.7L16 13Z" /></>,
    linktree: <><path d="M7.5 12.5 12.5 7.5M6 9H4.5a2.5 2.5 0 0 0 0 5H8M14 6h1.5a2.5 2.5 0 0 1 0 5H12" /><path d="M8 9.5h4" /></>,
  }
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 20 20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.35"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {paths[section]}
    </svg>
  )
}

/** Curved back arrow — return from a project to the overview. */
export function BackArrowIcon({ size = 18, className }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <path d="M9.5 14L5.5 10l4-4" />
      <path d="M5.5 10H15a4 4 0 0 1 4 4" />
    </svg>
  )
}
