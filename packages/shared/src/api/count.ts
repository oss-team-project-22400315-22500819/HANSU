import type { Stone } from '../go/board'
import type { BoardMove } from '../go/coords'
import type { DeadStone } from '../go/count'
import type { BoardSize } from '../go/rules'

/** POST /api/count. 중국식 영역 계가 */
export interface CountRequest {
  boardSize: BoardSize
  moves: BoardMove[]
}

export interface CountResponse {
  /** 흑 점수 (살아 있는 돌 + 집) */
  blackScore: number
  /** 백 점수 (살아 있는 돌 + 집 + 덤) */
  whiteScore: number
  /** 이긴 쪽 (흑 1, 백 -1, 무승부 0) */
  winner: 1 | -1 | 0
  result: string
  /** board[y][x] 모양. 1 흑 집, -1 백 집, 0 중립·살아 있는 돌 */
  territory: Stone[][]
  deadStones: DeadStone[]
}
