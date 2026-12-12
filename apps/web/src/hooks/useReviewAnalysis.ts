import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { reviewMoves, type MoveReview, type ReviewPosition } from '@hansu/shared'
import type { GameState, Move } from '../game/types'
import { toBoardMoves, toBoardSize } from '../services/katagoApi'
import { streamReview } from '../services/reviewApi'

export type ReviewStatus = 'idle' | 'loading' | 'done' | 'error'

export interface ReviewAnalysis {
  status: ReviewStatus
  positions: Map<number, ReviewPosition>
  reviews: Map<number, MoveReview>
  done: number
  total: number
  error: string | null
  retry: () => void
}

interface AnalysisState {
  status: ReviewStatus
  moves: readonly Move[] | null
  size: number
  positions: Map<number, ReviewPosition>
  error: string | null
}

const EMPTY_POSITIONS = new Map<number, ReviewPosition>()

const INITIAL_STATE: AnalysisState = {
  status: 'idle',
  moves: null,
  size: 0,
  positions: EMPTY_POSITIONS,
  error: null,
}

export function useReviewAnalysis(state: GameState): ReviewAnalysis {
  const [analysis, setAnalysis] = useState<AnalysisState>(INITIAL_STATE)
  const [retryCount, setRetryCount] = useState(0)
  const abortRef = useRef<AbortController | null>(null)
  const activeTargetRef = useRef<{
    moves: readonly Move[]
    size: number
    attempt: number
  } | null>(null)

  useEffect(() => {
    return () => {
      abortRef.current?.abort()
      abortRef.current = null
      activeTargetRef.current = null
    }
  }, [state.moves, state.size, retryCount])

  useEffect(() => {
    if (state.mode !== 'review' || state.moves.length === 0) return

    const target = activeTargetRef.current
    if (
      target &&
      target.moves === state.moves &&
      target.size === state.size &&
      target.attempt === retryCount
    ) {
      return
    }

    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const currentMoves = state.moves
    const currentSize = state.size
    activeTargetRef.current = { moves: currentMoves, size: currentSize, attempt: retryCount }

    const collected = new Map<number, ReviewPosition>()
    let rafId: number | null = null

    controller.signal.addEventListener(
      'abort',
      () => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId)
          rafId = null
        }
      },
      { once: true },
    )

    Promise.resolve()
      .then(() => {
        if (controller.signal.aborted) return
        setAnalysis({
          status: 'loading',
          moves: currentMoves,
          size: currentSize,
          positions: new Map(),
          error: null,
        })
        return streamReview(
          toBoardSize(currentSize),
          toBoardMoves(currentMoves),
          (position) => {
            if (controller.signal.aborted) return
            collected.set(position.index, position)
            if (rafId === null) {
              rafId = requestAnimationFrame(() => {
                rafId = null
                if (controller.signal.aborted) return
                setAnalysis((prev) =>
                  prev.moves === currentMoves && prev.size === currentSize
                    ? { ...prev, positions: new Map(collected) }
                    : prev,
                )
              })
            }
          },
          controller.signal,
        )
      })
      .then(() => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId)
          rafId = null
        }
        if (controller.signal.aborted) return
        setAnalysis({
          status: 'done',
          moves: currentMoves,
          size: currentSize,
          positions: new Map(collected),
          error: null,
        })
      })
      .catch((err: unknown) => {
        if (rafId !== null) {
          cancelAnimationFrame(rafId)
          rafId = null
        }
        if (controller.signal.aborted) return
        setAnalysis({
          status: 'error',
          moves: currentMoves,
          size: currentSize,
          positions: new Map(collected),
          error: err instanceof Error ? err.message : String(err),
        })
      })
  }, [state.mode, state.moves, state.size, retryCount])

  const retry = useCallback(() => {
    setRetryCount((c) => c + 1)
  }, [])

  const matchesCurrent =
    state.moves.length > 0 &&
    analysis.moves === state.moves &&
    analysis.size === state.size

  const status = state.moves.length === 0 ? 'done' : matchesCurrent ? analysis.status : 'idle'
  const positions = matchesCurrent ? analysis.positions : EMPTY_POSITIONS
  const error = matchesCurrent ? analysis.error : null

  const reviews = useMemo(
    () => reviewMoves(positions, state.moves),
    [positions, state.moves],
  )

  return {
    status,
    positions,
    reviews,
    done: positions.size,
    total: state.moves.length + 1,
    error,
    retry,
  }
}
