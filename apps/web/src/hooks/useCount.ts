import { useEffect } from 'react'
import { detectTerritoryDetailed } from '../game/logic'
import type { GameState } from '../game/types'
import type { GameAction } from '../game/reducer'
import { countPosition, toBoardMoves, toBoardSize } from '../services/katagoApi'

export function useCount(state: GameState, dispatch: React.Dispatch<GameAction>) {
  useEffect(() => {
    if (state.countingMode !== 'loading') return

    const controller = new AbortController()
    const moves = state.moves

    Promise.resolve()
      .then(() => countPosition(toBoardSize(state.size), toBoardMoves(moves), controller.signal))
      .then((result) => {
        dispatch({
          type: 'COUNT_RESULT',
          black: result.blackScore,
          white: result.whiteScore,
          territory: result.territory,
          deadStones: result.deadStones,
          source: 'katago',
        })
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        console.warn('KataGo count unavailable, using local count:', error)
        const result = detectTerritoryDetailed(state.board, state.captures, state.komi)
        dispatch({
          type: 'COUNT_RESULT',
          black: result.blackScore,
          white: result.whiteScore,
          territory: result.territory,
          deadStones: result.deadStones.filter((stone) => stone.color !== 0).map((stone) => ({
            ...stone,
            color: stone.color as 1 | -1,
          })),
          source: 'local',
        })
      })

    return () => controller.abort()
  }, [state.board, state.captures, state.countingMode, state.komi, state.moves, state.size, dispatch])
}
