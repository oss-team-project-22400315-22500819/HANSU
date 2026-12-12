import ui from '../components/ui/ui.module.css'
import { HansuHangul, HansuLatin } from '../components/brand/Lettering'
import styles from './StartScreen.module.css'

const LEAF = 'M0 0 C14 -9 38 -9 54 0 C38 9 14 9 0 0 Z'

interface StartScreenProps {
  onPlayAi: () => void
  onPlayFriend: () => void
  onPuzzle: () => void
  onRecords: () => void
}

/** Tilted board with a black and a white stone greeting each other (S1StartA design). */
function BoardHero() {
  return (
    <svg
      className={styles.hero}
      viewBox="0 0 320 320"
      role="img"
      aria-label="바둑판 위에서 인사하는 흑돌과 백돌"
    >
      <ellipse cx="160" cy="306" rx="120" ry="10" fill="#26292b" fillOpacity="0.1" />
      <rect x="16" y="8" width="288" height="288" rx="24" fill="#c99a5e" />
      <rect x="16" y="0" width="288" height="288" rx="24" fill="#e8c48a" />
      <path
        d="M60 44 V244 M126 44 V244 M194 44 V244 M260 44 V244 M60 44 H260 M60 110 H260 M60 178 H260 M60 244 H260"
        stroke="#a8834f"
        strokeWidth="2.4"
        fill="none"
      />
      <circle cx="194" cy="178" r="5" fill="#8a6a42" />
      <path transform="translate(262 36) rotate(150) scale(0.9)" d={LEAF} fill="#5b8c51" />
      <path transform="translate(262 40) rotate(120) scale(0.7)" d={LEAF} fill="#79a865" />

      {/* Black stone, eyes closed in a smile */}
      <ellipse cx="126" cy="214" rx="34" ry="7" fill="#7a5a33" fillOpacity="0.25" />
      <circle cx="126" cy="178" r="38" fill="#26292b" />
      <path
        d="M100 160 A28 28 0 0 1 114 148"
        stroke="#ffffff"
        strokeOpacity="0.5"
        strokeWidth="5"
        strokeLinecap="round"
        fill="none"
      />
      <path d="M106 178 q6 -7 12 0" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" />
      <path d="M134 178 q6 -7 12 0" stroke="#ffffff" strokeWidth="4" strokeLinecap="round" fill="none" />
      <ellipse cx="104" cy="190" rx="6" ry="4" fill="#e9a07a" />
      <ellipse cx="148" cy="190" rx="6" ry="4" fill="#e9a07a" />
      <path d="M119 192 q7 7 14 0" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" fill="none" />

      {/* White stone, waving */}
      <ellipse cx="194" cy="146" rx="34" ry="7" fill="#7a5a33" fillOpacity="0.25" />
      <circle cx="194" cy="110" r="38" fill="#fbfaf4" stroke="#26292b" strokeWidth="3.5" />
      <circle cx="180" cy="108" r="5.5" fill="#26292b" />
      <circle cx="208" cy="108" r="5.5" fill="#26292b" />
      <ellipse cx="170" cy="122" rx="6" ry="4" fill="#e9a07a" />
      <ellipse cx="218" cy="122" rx="6" ry="4" fill="#e9a07a" />
      <path d="M187 122 q7 7 14 0" stroke="#26292b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
      <path d="M232 92 q10 -6 14 -18" stroke="#26292b" strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </svg>
  )
}

export default function StartScreen({
  onPlayAi,
  onPlayFriend,
  onPuzzle,
  onRecords,
}: StartScreenProps) {
  return (
    <div className={styles.screen}>
      <div className={styles.brand}>
        <HansuHangul width={154} />
        <HansuLatin width={84} />
      </div>

      <div className={styles.heroArea}>
        <BoardHero />
      </div>

      <div className={styles.sheet}>
        <button type="button" className={`${ui.btn} ${ui.btnInk}`} onClick={onPlayAi}>
          AI와 대국하기
        </button>
        <button type="button" className={`${ui.btn} ${ui.btnBamboo}`} onClick={onPuzzle}>
          사활 문제 풀기
        </button>
        <div className={styles.subActions}>
          <button type="button" className={`${ui.btnText} ${styles.linkBtn}`} onClick={onPlayFriend}>
            친구와 대국하기
          </button>
          <span className={styles.dot} aria-hidden="true">·</span>
          <button type="button" className={`${ui.btnText} ${styles.linkBtn}`} onClick={onRecords}>
            지난 대국 보기
          </button>
        </div>
      </div>
    </div>
  )
}
