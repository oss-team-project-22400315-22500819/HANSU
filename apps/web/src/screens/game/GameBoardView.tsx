import { useState } from 'react'
import FaceStone from '../../components/ui/FaceStone'
import TopBar, { MoreDots } from '../../components/ui/TopBar'
import ui from '../../components/ui/ui.module.css'
import type { GameState, Player } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import BoardStage from './BoardStage'
import styles from '../GameScreen.module.css'

interface GameBoardViewProps {
  state: GameState
  title: string
  playerColor: Player | null
  onBackToMenu: () => void
  onOpenMenu: () => void
}

function isAiTurn(state: GameState): boolean {
  if (state.aiMode === 'none') return false
  return state.aiMode.endsWith(state.currentPlayer === 1 ? 'black' : 'white')
}

function playerName(color: Player, playerColor: Player | null): string {
  if (playerColor === null) return color === 1 ? '흑' : '백'
  return color === playerColor ? '나' : 'AI'
}

function turnText(state: GameState, playerColor: Player | null): string {
  if (isAiTurn(state)) return 'AI가 생각하는 중이에요'
  if (playerColor === null) return state.currentPlayer === 1 ? '흑 차례예요' : '백 차례예요'
  return '내 차례예요'
}

function PlayerCards({ state, playerColor }: { state: GameState; playerColor: Player | null }) {
  const aiTurn = isAiTurn(state)
  const colors: Player[] = [1, -1]

  return (
    <div className={styles.players}>
      {colors.map((color) => {
        const active = state.currentPlayer === color && !state.gameOver
        const mood = active ? (aiTurn ? 'thinking' : 'happy') : 'basic'
        const captures = color === 1 ? state.captures.black : state.captures.white
        return (
          <div
            key={color}
            className={`${styles.playerCard} ${active ? styles.activePlayer : ''}`}
          >
            <FaceStone color={color === 1 ? 'black' : 'white'} mood={mood} size={36} />
            <div className={styles.playerInfo}>
              <p className={styles.playerName}>{playerName(color, playerColor)}</p>
              <p className={styles.captures}>따낸 돌 {captures}</p>
            </div>
          </div>
        )
      })}
    </div>
  )
}

function StatusCard({
  state,
  playerColor,
  hintOpen,
}: {
  state: GameState
  playerColor: Player | null
  hintOpen: boolean
}) {
  if (state.countingMode === 'requested') {
    const black = state.countingBlackScore
    const white = state.countingWhiteScore
    const verdict =
      black > white ? `흑 ${black - white}집 승` : white > black ? `백 ${white - black}집 승` : '무승부'
    return (
      <div className={`${ui.card} ${styles.countStatus}`}>
        <p className={ui.cardTitle}>
          흑 {black}집 · 백 {white}집 (덤 {state.komi} 포함)
        </p>
        <p className={ui.cardText}>{verdict}</p>
      </div>
    )
  }

  if (hintOpen) {
    return (
      <div className={`${ui.card} ${ui.cardGood}`}>
        <FaceStone mood="thinking" size={40} />
        <div>
          <p className={ui.cardTitle}>힌트는 곧 열려요</p>
          <p className={ui.cardText}>어디를 보면 좋을지 단계별로 알려 드릴게요</p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${ui.card} ${styles.status}`}>
      <span className={`${styles.dot} ${state.currentPlayer === -1 ? styles.dotWhite : ''}`} />
      <p className={ui.cardTitle}>{turnText(state, playerColor)}</p>
      <span className={styles.statusMeta}>{state.moves.length}수</span>
    </div>
  )
}

export default function GameBoardView({
  state,
  title,
  playerColor,
  onBackToMenu,
  onOpenMenu,
}: GameBoardViewProps) {
  const { dispatch } = useGameContext()
  // Move number when the hint was opened; playing the next move closes it.
  const [hintAt, setHintAt] = useState<number | null>(null)
  const hintOpen = hintAt === state.moves.length
  const aiTurn = isAiTurn(state)
  // In an AI game, undo only once the human has a move to take back
  const canUndo =
    playerColor === null
      ? state.history.length > 0
      : state.moves.some((move) => move.player === playerColor)

  let actions: React.ReactNode
  if (state.gameOver) {
    actions = (
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
        onClick={() => dispatch({ type: 'ENTER_REVIEW' })}
      >
        복기하기
      </button>
    )
  } else if (state.countingMode === 'requested') {
    actions = (
      <div className={styles.actions}>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnInk}`}
          onClick={() => dispatch({ type: 'ACCEPT_COUNT' })}
        >
          결과 확인
        </button>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          onClick={() => dispatch({ type: 'REJECT_COUNT' })}
        >
          계속 두기
        </button>
      </div>
    )
  } else if (hintOpen) {
    actions = (
      <div className={styles.actions}>
        {/* Placeholder until step-by-step hints exist */}
        <button type="button" className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}>
          다음 힌트 보기
        </button>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          onClick={() => setHintAt(null)}
        >
          힌트 닫기
        </button>
      </div>
    )
  } else {
    actions = (
      <div className={styles.actions}>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
          disabled={aiTurn}
          onClick={() => setHintAt(state.moves.length)}
        >
          힌트 보기
        </button>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          disabled={aiTurn || !canUndo}
          onClick={() => dispatch({ type: 'UNDO' })}
        >
          한 수 무르기
        </button>
      </div>
    )
  }

  return (
    <>
      <TopBar
        title={title}
        onBack={onBackToMenu}
        backLabel="메뉴로 돌아가기"
        right={
          <button
            type="button"
            className={ui.iconBtn}
            onClick={onOpenMenu}
            aria-label="더 보기 (패스, 집 세기, 기권, 기보 저장)"
          >
            <MoreDots />
          </button>
        }
      />
      <PlayerCards state={state} playerColor={playerColor} />
      <BoardStage>
        <StatusCard state={state} playerColor={playerColor} hintOpen={hintOpen} />
      </BoardStage>
      {actions}
    </>
  )
}
