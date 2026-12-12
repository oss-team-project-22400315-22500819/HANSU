import type { BoardMove, MovePoint } from '../go/coords'
import type { BoardSize } from '../go/rules'

export interface ReviewRequest {
  boardSize: BoardSize
  moves: BoardMove[]
}

export interface ReviewPosition {
  index: number
  toPlay: 1 | -1
  blackWinRate: number
  blackLead: number
  best: MovePoint | null
}
