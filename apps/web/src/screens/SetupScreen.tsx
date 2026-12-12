import { useState } from 'react'
import ui from '../components/ui/ui.module.css'
import TopBar from '../components/ui/TopBar'
import FaceStone from '../components/ui/FaceStone'
import styles from './SetupScreen.module.css'

export type AiLevel = 1 | 2 | 3 | 4

const LEVELS: { level: AiLevel; label: string }[] = [
  { level: 1, label: '입문' },
  { level: 2, label: '초급' },
  { level: 3, label: '중급' },
  { level: 4, label: '고급' },
]

const SIZES: (9 | 13 | 19)[] = [9, 13, 19]

interface SetupScreenProps {
  mode: 'ai' | 'friend'
  onBack: () => void
  onStart: (cfg: { size: 9 | 13 | 19; level: AiLevel; playerColor: 1 | -1 | null }) => void
}

export default function SetupScreen({ mode, onBack, onStart }: SetupScreenProps) {
  const [level, setLevel] = useState<AiLevel>(2)
  const [size, setSize] = useState<9 | 13 | 19>(9)
  const [playerColor, setPlayerColor] = useState<1 | -1>(1)

  const handleStart = () => {
    onStart({
      size,
      level,
      playerColor: mode === 'ai' ? playerColor : null,
    })
  }

  return (
    <div className={`${ui.screen} ${styles.screen}`}>
      <TopBar
        title={mode === 'ai' ? 'AI 대국' : '친구 대국'}
        onBack={onBack}
        backLabel="시작 화면으로 돌아가기"
      />

      {mode === 'ai' && (
        <section className={styles.section}>
          <p className={styles.label}>AI 세기</p>
          <div className={styles.levelGrid}>
            {LEVELS.map(({ level: itemLevel, label }) => {
              const active = level === itemLevel
              return (
                <button
                  key={itemLevel}
                  type="button"
                  aria-pressed={active}
                  className={`${styles.levelBtn} ${active ? styles.levelBtnActive : ''}`}
                  onClick={() => setLevel(itemLevel)}
                >
                  <svg viewBox="0 0 80 16" width="80" height="16" aria-hidden="true">
                    {[0, 1, 2, 3].map((i) =>
                      i < itemLevel ? (
                        <circle key={i} cx={8 + i * 20} cy="8" r="7" fill="#26292b" />
                      ) : (
                        <circle
                          key={i}
                          cx={8 + i * 20}
                          cy="8"
                          r="6"
                          fill="none"
                          stroke={active ? '#9cb892' : '#c9c6b8'}
                          strokeWidth="2"
                        />
                      ),
                    )}
                  </svg>
                  <span className={styles.levelLabel}>{label}</span>
                </button>
              )
            })}
          </div>
        </section>
      )}

      <section className={styles.section}>
        <p className={styles.label}>바둑판 크기</p>
        <div className={styles.segmentTrack}>
          {SIZES.map((s) => {
            const active = size === s
            return (
              <button
                key={s}
                type="button"
                aria-pressed={active}
                className={`${styles.segmentBtn} ${active ? styles.segmentBtnActive : ''}`}
                onClick={() => setSize(s)}
              >
                {s}줄
              </button>
            )
          })}
        </div>
      </section>

      {mode === 'ai' && (
        <section className={styles.section}>
          <p className={styles.label}>내 돌</p>
          <div className={styles.colorRow}>
            <button
              type="button"
              aria-pressed={playerColor === 1}
              className={`${styles.colorBtn} ${playerColor === 1 ? styles.colorBtnActive : ''}`}
              onClick={() => setPlayerColor(1)}
            >
              <FaceStone mood="happy" color="black" size={32} />
              <span className={styles.colorText}>
                <span className={styles.colorTitle}>흑</span>
                <span className={styles.colorSub}>먼저 둬요</span>
              </span>
            </button>
            <button
              type="button"
              aria-pressed={playerColor === -1}
              className={`${styles.colorBtn} ${playerColor === -1 ? styles.colorBtnActive : ''}`}
              onClick={() => setPlayerColor(-1)}
            >
              <FaceStone mood="basic" color="white" size={32} />
              <span className={styles.colorText}>
                <span className={styles.colorTitle}>백</span>
                <span className={styles.colorSub}>나중에 둬요</span>
              </span>
            </button>
          </div>
        </section>
      )}

      <div className={ui.spacer} />

      <button
        type="button"
        className={`${ui.btn} ${ui.btnInk} ${styles.startBtn}`}
        onClick={handleStart}
      >
        대국 시작하기
      </button>
    </div>
  )
}
