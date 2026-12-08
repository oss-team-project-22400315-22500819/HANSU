import { useEffect, useRef } from 'react'
import type { GameState } from '../game/types'
import type { GameAction } from '../game/reducer'
import { selectMove } from '../game/ai/heuristicAi'
import type { AiLevel } from '@hansu/shared'
import { requestKatagoMove, toBoardMoves, toBoardSize } from '../services/katagoApi'

/** KataGo strength used for every game until a level picker exists (2 = 초급). */
const KATAGO_LEVEL: AiLevel = 2

function isKatagoMode(mode: string): boolean {
  return mode === 'katago-black' || mode === 'katago-white'
}

export function useGameAI(state: GameState, dispatch: React.Dispatch<GameAction>) {
  const aiThinking = useRef(false)
  const stateRef = useRef(state)

  useEffect(() => {
    stateRef.current = state
  }, [state])

  useEffect(() => {
    if (state.mode !== 'play' || state.gameOver || state.aiMode === 'none') return
    const isAITurn =
      (state.aiMode === 'black' && state.currentPlayer === 1) ||
      (state.aiMode === 'white' && state.currentPlayer === -1) ||
      (state.aiMode === 'katago-black' && state.currentPlayer === 1) ||
      (state.aiMode === 'katago-white' && state.currentPlayer === -1)
    if (!isAITurn) { aiThinking.current = false; return }
    if (aiThinking.current) return

    aiThinking.current = true

    if (isKatagoMode(state.aiMode)) {
      // KataGo via backend API (async)
      const s = stateRef.current

      Promise.resolve()
        .then(() => requestKatagoMove(toBoardSize(s.size), toBoardMoves(s.moves), KATAGO_LEVEL))
        .then(({ move }) => {
          if (move.pass) dispatch({ type: 'PASS' })
          else dispatch({ type: 'PLACE_STONE', x: move.x, y: move.y })
        })
        .catch((err) => {
          // The backend may be down or the engine not started. Fall back to the
          // local AI so the game stays playable instead of silently passing.
          console.warn('KataGo unavailable, using local AI:', err)
          const prevBoard =
            s.history.length > 0 ? s.history[s.history.length - 1] : null
          const move = selectMove(s.board, s.currentPlayer, prevBoard)
          if (move) dispatch({ type: 'PLACE_STONE', x: move.x, y: move.y })
          else dispatch({ type: 'PASS' })
        })
        .finally(() => {
          aiThinking.current = false
        })
    } else {
      // Heuristic AI (synchronous, with delay for UX)
      const timer = setTimeout(() => {
        const s = stateRef.current
        const prevBoard = s.history.length > 0 ? s.history[s.history.length - 1] : null
        const move = selectMove(s.board, s.currentPlayer, prevBoard)
        if (move) {
          dispatch({ type: 'PLACE_STONE', x: move.x, y: move.y })
        } else {
          dispatch({ type: 'PASS' })
        }
        aiThinking.current = false
      }, 300)
      return () => { clearTimeout(timer); aiThinking.current = false }
    }
  }, [state.history.length, state.currentPlayer, state.aiMode, state.mode, state.gameOver, dispatch])
}
