import type { ReviewPosition } from '../api/review'
import type { Player } from './board'
import type { BoardMove, MovePoint } from './coords'

export type MoveKind = 'good' | 'inaccuracy' | 'mistake'

export interface MoveReview {
  moveIndex: number
  player: Player
  kind: MoveKind
  winRateLoss: number
  leadLoss: number
  better: MovePoint | null
}

export const MISTAKE_WIN_RATE = 0.3
export const MISTAKE_LEAD = 15
export const INACCURACY_WIN_RATE = 0.2
export const INACCURACY_LEAD = 10

function samePoint(a: MovePoint, m: BoardMove): boolean {
  if (a.pass) return Boolean(m.pass)
  return !m.pass && a.x === m.x && a.y === m.y
}

export function reviewMove(before: ReviewPosition, after: ReviewPosition, move: BoardMove): MoveReview {
  const sign = move.player
  const winRateLoss = Math.max(0, sign * (before.blackWinRate - after.blackWinRate))
  const leadLoss = Math.max(0, sign * (before.blackLead - after.blackLead))
  const kind: MoveKind =
    winRateLoss >= MISTAKE_WIN_RATE || leadLoss >= MISTAKE_LEAD
      ? 'mistake'
      : winRateLoss >= INACCURACY_WIN_RATE || leadLoss >= INACCURACY_LEAD
        ? 'inaccuracy'
        : 'good'
  const better = kind !== 'good' && before.best && !samePoint(before.best, move) ? before.best : null
  return { moveIndex: before.index, player: move.player, kind, winRateLoss, leadLoss, better }
}

export function reviewMoves(
  positions: ReadonlyMap<number, ReviewPosition>,
  moves: readonly BoardMove[],
): Map<number, MoveReview> {
  const reviews = new Map<number, MoveReview>()
  moves.forEach((move, i) => {
    const before = positions.get(i)
    const after = positions.get(i + 1)
    if (before && after) reviews.set(i, reviewMove(before, after, move))
  })
  return reviews
}

export function nextMistake(
  reviews: ReadonlyMap<number, MoveReview>,
  afterMoveIndex: number,
  totalMoves: number,
  player: Player | null,
): number | null {
  for (let i = afterMoveIndex + 1; i < totalMoves; i++) {
    const r = reviews.get(i)
    if (r && r.kind === 'mistake' && (player === null || r.player === player)) return i
  }
  return null
}
