import type { ReactNode } from 'react'
import ui from './ui.module.css'
import styles from './TopBar.module.css'

export function ChevronLeft() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M15 5 L8 12 L15 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

export function ChevronRight() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <path d="M9 5 L16 12 L9 19" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </svg>
  )
}

export function MoreDots() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="5" cy="12" r="2" fill="currentColor" />
      <circle cx="12" cy="12" r="2" fill="currentColor" />
      <circle cx="19" cy="12" r="2" fill="currentColor" />
    </svg>
  )
}

/** Screen header: back button on the left, Jua title in the middle, optional slot on the right. */
export default function TopBar({
  title,
  onBack,
  backLabel,
  right,
}: {
  title: ReactNode
  onBack?: () => void
  backLabel?: string
  right?: ReactNode
}) {
  return (
    <header className={styles.bar}>
      <div className={styles.slot} style={{ justifyContent: 'flex-start' }}>
        {onBack && (
          <button type="button" className={ui.iconBtn} onClick={onBack} aria-label={backLabel ?? '뒤로 가기'}>
            <ChevronLeft />
          </button>
        )}
      </div>
      <h1 className={styles.title}>{title}</h1>
      <div className={styles.slot}>{right}</div>
    </header>
  )
}
