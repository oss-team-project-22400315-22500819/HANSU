import FaceStone from '../../components/ui/FaceStone'
import TopBar from '../../components/ui/TopBar'
import ui from '../../components/ui/ui.module.css'
import { score } from '../../game/logic'
import type { GameState, Player } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import styles from '../GameScreen.module.css'

const HEART = 'M0 3 C0 -1 5 -2 6 2 C7 -2 12 -1 12 3 C12 7 6 10 6 12 C6 10 0 7 0 3 Z'
const SPARKLE = 'M0 0 l3 -9 l3 9 l9 3 l-9 3 l-3 9 l-3 -9 l-9 -3 Z'

interface ResultViewProps {
  state: GameState
  playerColor: Player | null
  onClose: () => void
  onRestart: () => void
  onBackToMenu: () => void
}

/** Heart-eyed winning stone with sparkles (S5Result design). */
function Celebration({ winner }: { winner: Player }) {
  const white = winner === -1
  const stone = white ? { fill: '#fbfaf4', stroke: '#26292b', strokeWidth: 5 } : { fill: '#26292b' }
  return (
    <svg
      className={styles.celebration}
      viewBox="0 0 160 170"
      role="img"
      aria-label={white ? '기뻐하는 백돌' : '기뻐하는 흑돌'}
    >
      <path transform="translate(14 30) rotate(-30)" d={SPARKLE} fill="#e2893f" />
      <path transform="translate(144 46) rotate(15) scale(0.75)" d={SPARKLE} fill="#9cc285" />
      <path transform="translate(136 12) scale(0.55)" d={SPARKLE} fill="#e2893f" />
      <ellipse cx="80" cy="160" rx="44" ry="6" fill="#26292b" fillOpacity="0.12" />
      <circle cx="80" cy="88" r="64" {...stone} />
      <path
        d="M38 66 A48 48 0 0 1 60 42"
        stroke={white ? '#26292b' : '#ffffff'}
        strokeOpacity={white ? 0.15 : 0.5}
        strokeWidth="6"
        strokeLinecap="round"
        fill="none"
      />
      <path transform="translate(48 70) scale(1.5)" d={HEART} fill="#f08a8a" />
      <path transform="translate(94 70) scale(1.5)" d={HEART} fill="#f08a8a" />
      <ellipse cx="44" cy="104" rx="9" ry="5.5" fill="#e9a07a" />
      <ellipse cx="116" cy="104" rx="9" ry="5.5" fill="#e9a07a" />
      <path d="M66 102 q14 18 28 0 Z" fill="#e9a07a" />
    </svg>
  )
}

function sideLabel(color: Player, playerColor: Player | null): string {
  const stone = color === 1 ? '흑' : '백'
  if (playerColor === null) return stone
  return `${color === playerColor ? '나' : 'AI'} · ${stone}`
}

function subtitleFor(state: GameState, diff: number, playerColor: Player | null): string {
  if (state.gameEndReason === 'resign') return '기권으로 끝났어요'
  if (state.winner === null) return '점수가 같아요'
  const lost = playerColor !== null && state.winner !== playerColor
  return `${Math.abs(diff)}집 차이로 ${lost ? '졌어요' : '이겼어요'}`
}

export default function ResultView({
  state,
  playerColor,
  onClose,
  onRestart,
  onBackToMenu,
}: ResultViewProps) {
  const { dispatch } = useGameContext()
  const scores =
    state.gameEndReason === 'count'
      ? { black: state.countingBlackScore, white: state.countingWhiteScore }
      : score(state.board, state.captures, state.komi)
  const winner = state.winner
  const diff = scores.black - scores.white
  const title = winner === 1 ? '흑 승리' : winner === -1 ? '백 승리' : '무승부'

  return (
    <>
      <TopBar
        title="대국 결과"
        right={
          <button
            type="button"
            className={ui.iconBtn}
            onClick={onClose}
            aria-label="결과 닫고 바둑판 보기"
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
              <path
                d="M6 6 L18 18 M18 6 L6 18"
                stroke="currentColor"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            </svg>
          </button>
        }
      />

      <div className={styles.resultCenter}>
        {winner ? <Celebration winner={winner} /> : <FaceStone mood="basic" size={150} />}
        <h2>{title}</h2>
        <p>{subtitleFor(state, diff, playerColor)}</p>
      </div>

      {state.gameEndReason === 'resign' ? (
        <div className={`${styles.scoreCard} ${styles.resignCard}`}>
          {state.moves.length}수 만에 기권
        </div>
      ) : (
        <div className={styles.scoreCard}>
          <div className={styles.scoreSide}>
            <FaceStone color="black" size={32} />
            <div>
              <p className={styles.scoreLabel}>{sideLabel(1, playerColor)}</p>
              <p className={styles.scoreValue}>{scores.black}</p>
            </div>
          </div>
          <div className={styles.scoreSide}>
            <FaceStone color="white" size={32} />
            <div>
              <p className={styles.scoreLabel}>{sideLabel(-1, playerColor)}</p>
              <p className={styles.scoreValue}>{scores.white}</p>
              <p className={styles.scoreNote}>덤 {state.komi} 포함</p>
            </div>
          </div>
        </div>
      )}

      <div className={styles.resultButtons}>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnBamboo}`}
          onClick={() => dispatch({ type: 'ENTER_REVIEW' })}
        >
          복기하기
        </button>
        <button type="button" className={`${ui.btn} ${ui.btnPaper}`} onClick={onRestart}>
          다시 대국하기
        </button>
      </div>
      <button type="button" className={`${ui.btnText} ${styles.menuBack}`} onClick={onBackToMenu}>
        메뉴로 가기
      </button>
    </>
  )
}
