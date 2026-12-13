import { useEffect, useState } from 'react'
import type { AiLevel } from '@hansu/shared'
import type { GameRecord } from '../game/types'
import { useGameContext } from '../hooks/useGameContext'
import { useGameAI } from '../hooks/useGameAI'
import { useCount } from '../hooks/useCount'
import { useGameAutoSave } from '../hooks/useGameAutoSave'
import { useReviewAnalysis } from '../hooks/useReviewAnalysis'
import EvalSheet from './game/EvalSheet'
import GameMenu from './game/GameMenu'
import GameBoardView from './game/GameBoardView'
import ResultView from './game/ResultView'
import ReviewView from './game/ReviewView'
import TryView from './game/TryView'
import styles from './GameScreen.module.css'

export interface GameScreenProps {
  title: string
  playerColor: 1 | -1 | null
  aiLevel?: AiLevel
  onBackToMenu: () => void
  onRestart: () => void
  pendingRecord?: GameRecord | null
  onRecordLoaded?: () => void
  recordPlayerColor?: 1 | -1 | null
}

export default function GameScreen({
  title,
  playerColor,
  aiLevel,
  onBackToMenu,
  onRestart,
  pendingRecord,
  onRecordLoaded,
  recordPlayerColor = null,
}: GameScreenProps) {
  const { state, dispatch } = useGameContext()
  const [resultClosed, setResultClosed] = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [evalOpen, setEvalOpen] = useState(false)

  useGameAI(state, dispatch, aiLevel)
  useCount(state, dispatch)
  useGameAutoSave(state, aiLevel)
  const reviewAnalysis = useReviewAnalysis(state)

  useEffect(() => {
    if (pendingRecord) {
      dispatch({ type: 'LOAD_RECORD', record: pendingRecord })
      // A past game opens straight into review
      dispatch({ type: 'ENTER_REVIEW' })
      onRecordLoaded?.()
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const reviewColor = playerColor ?? recordPlayerColor
  const view = state.gameOver && state.mode === 'play' && !resultClosed
    ? 'result'
    : state.mode

  return (
    <main className={`${styles.screen} ${view === 'result' ? styles.resultScreen : styles.boardLayout}`}>
      {view === 'result' ? (
        <ResultView
          state={state}
          playerColor={playerColor}
          onClose={() => setResultClosed(true)}
          onRestart={onRestart}
          onBackToMenu={onBackToMenu}
        />
      ) : view === 'review' ? (
        <ReviewView
          state={state}
          analysis={reviewAnalysis}
          playerColor={reviewColor}
          onBack={() => dispatch({ type: 'EXIT_REVIEW' })}
          onOpenMenu={() => setMenuOpen(true)}
        />
      ) : view === 'try' ? (
        <TryView state={state} />
      ) : (
        <GameBoardView
          state={state}
          title={title}
          playerColor={playerColor}
          onBackToMenu={onBackToMenu}
          onOpenMenu={() => setMenuOpen(true)}
        />
      )}
      {(view === 'play' || view === 'review') && (
        <>
          <GameMenu
            state={state}
            variant={view === 'review' ? 'review' : state.gameOver ? 'finished' : 'play'}
            open={menuOpen}
            onClose={() => setMenuOpen(false)}
            onOpenEval={() => setEvalOpen(true)}
          />
          <EvalSheet
            open={evalOpen}
            onClose={() => setEvalOpen(false)}
            state={state}
            playerColor={view === 'review' ? reviewColor : playerColor}
          />
        </>
      )}
    </main>
  )
}
