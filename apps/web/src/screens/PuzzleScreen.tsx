import { useState } from 'react'
import ui from '../components/ui/ui.module.css'
import TopBar from '../components/ui/TopBar'
import FaceStone from '../components/ui/FaceStone'
import styles from './PuzzleScreen.module.css'

type Coord = [number, number]

const HEART = 'M0 3 C0 -1 5 -2 6 2 C7 -2 12 -1 12 3 C12 7 6 10 6 12 C6 10 0 7 0 3 Z'

const PUZZLE: {
  cols: number
  rows: number
  black: Coord[]
  white: Coord[]
  answer: Coord
  eyes: Coord[]
  question: string
} = {
  cols: 6,
  rows: 5,
  black: [[0, 1], [1, 1], [2, 1], [3, 1], [3, 0]],
  white: [[0, 2], [1, 2], [2, 2], [3, 2], [4, 1], [4, 0]],
  answer: [1, 0],
  eyes: [[0, 0], [2, 0]],
  question: '흑이 살려면 어디에 둘까요?',
}

const OCCUPIED = new Set(
  [...PUZZLE.black, ...PUZZLE.white].map(([x, y]) => `${x},${y}`),
)

const EMPTY_POINTS: Coord[] = []
for (let y = 0; y < PUZZLE.rows; y++) {
  for (let x = 0; x < PUZZLE.cols; x++) {
    if (!OCCUPIED.has(`${x},${y}`)) {
      EMPTY_POINTS.push([x, y])
    }
  }
}

interface PuzzleScreenProps {
  onBack: () => void
}

export default function PuzzleScreen({ onBack }: PuzzleScreenProps) {
  const [phase, setPhase] = useState<'solving' | 'correct' | 'wrong'>('solving')
  const [wrongAt, setWrongAt] = useState<Coord | null>(null)

  const handlePointSelect = (x: number, y: number) => {
    if (phase !== 'solving') return
    if (x === PUZZLE.answer[0] && y === PUZZLE.answer[1]) {
      setWrongAt(null)
      setPhase('correct')
    } else {
      setWrongAt([x, y])
      setPhase('wrong')
    }
  }

  const answerX = 20 + PUZZLE.answer[0] * 40
  const answerY = 20 + PUZZLE.answer[1] * 40
  const wrongX = wrongAt ? 20 + wrongAt[0] * 40 : 0
  const wrongY = wrongAt ? 20 + wrongAt[1] * 40 : 0

  const boardLabel =
    phase === 'correct'
      ? '정답 자리에 둔 흑돌'
      : phase === 'wrong'
        ? '오답 자리에 둔 흑돌'
        : '바둑판 왼쪽 위 귀의 사활 문제'

  return (
    <div className={ui.screen}>
      <div className={styles.topGroup}>
        <TopBar
          title="사활 문제"
          onBack={onBack}
          backLabel="시작 화면으로 돌아가기"
          right={<span className={styles.counter}>1/20</span>}
        />
        <div className={ui.progress}>
          <div
            className={ui.progressFill}
            style={{ width: phase === 'correct' ? '10%' : '5%' }}
          />
        </div>
      </div>

      <div className={styles.questionRow}>
        <FaceStone
          mood={phase === 'correct' ? 'happy' : 'thinking'}
          color="black"
          size={44}
        />
        <h2 className={styles.question}>{PUZZLE.question}</h2>
      </div>

      <div className={`${ui.boardFrame} ${styles.board}`}>
        <svg
          className={styles.boardSvg}
          viewBox="0 0 240 200"
          role={phase === 'solving' ? 'group' : 'img'}
          aria-label={boardLabel}
        >
          <path
            d="M20 20 V200 M60 20 V200 M100 20 V200 M140 20 V200 M180 20 V200 M220 20 V200 M20 20 H240 M20 60 H240 M20 100 H240 M20 140 H240 M20 180 H240"
            stroke="#8a6a42"
            strokeWidth="1.2"
            fill="none"
          />
          <circle cx="100" cy="100" r="3" fill="#765b39" />

          {PUZZLE.black.map(([x, y]) => (
            <circle
              key={`b-${x}-${y}`}
              cx={20 + x * 40}
              cy={20 + y * 40}
              r="17"
              fill="#26292b"
            />
          ))}

          {PUZZLE.white.map(([x, y]) => (
            <circle
              key={`w-${x}-${y}`}
              cx={20 + x * 40}
              cy={20 + y * 40}
              r="17"
              fill="#fbfaf4"
              stroke="#bdb9a8"
              strokeWidth="1.2"
            />
          ))}

          {phase === 'correct' && (
            <>
              {PUZZLE.eyes.map(([x, y]) => (
                <circle
                  key={`eye-${x}-${y}`}
                  cx={20 + x * 40}
                  cy={20 + y * 40}
                  r="7"
                  fill="#5b8c51"
                  fillOpacity="0.7"
                />
              ))}
              <circle
                cx={answerX}
                cy={answerY}
                r="22"
                stroke="#3f6b3a"
                strokeWidth="3"
                fill="#9cc285"
                fillOpacity="0.35"
              />
              <circle cx={answerX} cy={answerY} r="17" fill="#26292b" />
              <path
                transform={`translate(${answerX - 7.5} ${answerY - 4.5}) scale(0.55)`}
                d={HEART}
                fill="#f08a8a"
              />
              <path
                transform={`translate(${answerX + 1} ${answerY - 4.5}) scale(0.55)`}
                d={HEART}
                fill="#f08a8a"
              />
              <path
                d={`M${answerX - 4} ${answerY + 6} q4 3.5 8 0`}
                stroke="#ffffff"
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
            </>
          )}

          {phase === 'wrong' && wrongAt !== null && (
            <>
              <circle cx={wrongX} cy={wrongY} r="17" fill="#26292b" />
              <circle cx={wrongX - 5.5} cy={wrongY - 3} r="3.4" fill="#ffffff" />
              <circle cx={wrongX + 5.5} cy={wrongY - 3} r="3.4" fill="#ffffff" />
              <circle
                cx={wrongX}
                cy={wrongY + 6}
                r="2.6"
                stroke="#ffffff"
                strokeWidth="1.6"
                fill="none"
              />
              <circle
                cx={wrongX}
                cy={wrongY}
                r="21.5"
                stroke="#e2893f"
                strokeWidth="3"
                fill="none"
              />
            </>
          )}

          {phase === 'solving' &&
            EMPTY_POINTS.map(([x, y]) => (
              <g
                key={`p-${x}-${y}`}
                role="button"
                tabIndex={0}
                className={styles.pointBtn}
                aria-label={`가로 ${x + 1} 세로 ${y + 1}`}
                onClick={() => handlePointSelect(x, y)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handlePointSelect(x, y)
                  }
                }}
              >
                <circle
                  cx={20 + x * 40}
                  cy={20 + y * 40}
                  r="18"
                  fill="transparent"
                />
              </g>
            ))}
        </svg>
      </div>

      {phase === 'correct' && (
        <div className={`${ui.card} ${ui.cardGood} ${styles.feedbackCard}`}>
          <FaceStone mood="love" color="black" size={52} />
          <div className={styles.feedbackBody}>
            <p className={styles.goodTitle}>정답이에요!</p>
            <p className={styles.goodText}>눈 두 개를 만들어 살았어요</p>
          </div>
        </div>
      )}

      {phase === 'wrong' && (
        <div className={`${ui.card} ${ui.cardBad} ${styles.feedbackCard}`}>
          <FaceStone mood="sad" color="black" size={52} />
          <div className={styles.feedbackBody}>
            <p className={styles.badTitle}>아쉬워요</p>
            <p className={styles.badText}>여기에 두면 눈이 하나만 생겨요</p>
          </div>
        </div>
      )}

      <div className={ui.spacer} />

      {phase === 'solving' && (
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper} ${styles.hintBtn}`}
        >
          힌트 보기
        </button>
      )}

      {phase === 'correct' && (
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnInk} ${styles.fullBtn}`}
        >
          다음 문제 풀기
        </button>
      )}

      {phase === 'wrong' && (
        <div className={styles.wrongActions}>
          <button
            type="button"
            className={`${ui.btn} ${ui.btnSm} ${ui.btnInk} ${styles.retryBtn}`}
            onClick={() => {
              setPhase('solving')
              setWrongAt(null)
            }}
          >
            다시 풀기
          </button>
          <button
            type="button"
            className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper} ${styles.answerBtn}`}
            onClick={() => setPhase('correct')}
          >
            정답 보기
          </button>
        </div>
      )}
    </div>
  )
}
