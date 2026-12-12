import { useEffect, useMemo, useRef, useState } from 'react'
import { describePosition } from '@hansu/shared'
import ui from '../../components/ui/ui.module.css'
import { evaluate } from '../../game/evaluate'
import type { GameState, Move, Player } from '../../game/types'
import { analyzePosition, toBoardMoves, toBoardSize } from '../../services/katagoApi'
import styles from '../GameScreen.module.css'

interface EvalSheetProps {
  open: boolean
  onClose: () => void
  state: GameState
  playerColor: Player | null
}

type EvalData =
  | { source: 'katago'; blackLead: number; blackWinRate: number; visits: number }
  | { source: 'fallback'; blackLead: number; blackWinRate: number }

function countCaptures(moves: readonly Move[]): { black: number; white: number } {
  let black = 0
  let white = 0
  for (const m of moves) {
    if (m.pass) continue
    if (m.player === 1) black += m.captured ?? 0
    else white += m.captured ?? 0
  }
  return { black, white }
}

function EvalContent({
  state,
  playerColor,
  onClose,
}: {
  state: GameState
  playerColor: Player | null
  onClose: () => void
}) {
  const [outcome, setOutcome] = useState<{
    key: string
    moves: readonly Move[]
    data: EvalData
  } | null>(null)

  const targetMoves = useMemo(
    () => (state.mode === 'review' ? state.moves.slice(0, state.reviewIndex) : state.moves),
    [state.mode, state.moves, state.reviewIndex],
  )
  const captures = useMemo(
    () => (state.mode === 'review' ? countCaptures(targetMoves) : state.captures),
    [state.mode, state.captures, targetMoves],
  )
  const posKey = `${state.size}:${state.mode}:${state.reviewIndex}:${state.moves.length}`

  useEffect(() => {
    const controller = new AbortController()

    Promise.resolve()
      .then(() =>
        analyzePosition(
          toBoardSize(state.size),
          toBoardMoves(targetMoves),
          controller.signal,
        ),
      )
      .then((res) => {
        if (controller.signal.aborted) return
        setOutcome({
          key: posKey,
          moves: targetMoves,
          data: {
            source: 'katago',
            blackLead: res.blackLead,
            blackWinRate: res.blackWinRate,
            visits: res.visits,
          },
        })
      })
      .catch(() => {
        if (controller.signal.aborted) return
        const fallback = evaluate(state.board, captures, state.komi)
        setOutcome({
          key: posKey,
          moves: targetMoves,
          data: {
            source: 'fallback',
            blackLead: fallback.black - fallback.white,
            blackWinRate: fallback.winRate,
          },
        })
      })

    return () => controller.abort()
  }, [posKey, state.size, state.board, state.komi, targetMoves, captures])

  const data =
    outcome && outcome.key === posKey && outcome.moves === targetMoves
      ? outcome.data
      : null

  const blackPct = data
    ? Math.max(0, Math.min(100, Math.round(data.blackWinRate * 100)))
    : 50
  const whitePct = 100 - blackPct

  return (
    <div className={styles.evalSheet}>
      <h2 className={styles.evalTitle}>형세 판단</h2>
      {!data ? (
        <p className={styles.evalLoading}>KataGo가 판을 살펴보는 중이에요</p>
      ) : (
        <>
          <p className={styles.evalLead}>
            {describePosition(
              {
                blackLead: data.blackLead,
                blackWinRate: data.blackWinRate,
                approximate: data.source === 'fallback',
              },
              playerColor,
            )}
          </p>
          <div className={styles.evalBarWrap}>
            <div className={styles.evalBar}>
              <div className={styles.evalBarBlack} style={{ width: `${blackPct}%` }} />
            </div>
            <div className={styles.evalLabels}>
              <span>흑 {blackPct}%</span>
              <span>백 {whitePct}%</span>
            </div>
          </div>
          <p className={styles.evalSource}>
            {data.source === 'katago'
              ? `KataGo 분석 · ${data.visits}회 탐색`
              : 'KataGo에 연결하지 못해 간이 계산으로 보여 드려요'}
          </p>
        </>
      )}
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
        onClick={onClose}
      >
        닫기
      </button>
    </div>
  )
}

export default function EvalSheet({ open, onClose, state, playerColor }: EvalSheetProps) {
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    else if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog ref={ref} className={styles.menuDialog} onClose={onClose} aria-label="형세 판단">
      {open && (
        <EvalContent state={state} playerColor={playerColor} onClose={onClose} />
      )}
    </dialog>
  )
}
