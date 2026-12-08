import type { AiLevel } from '../ai/level'
import type { BoardMove, MovePoint } from '../go/coords'
import type { BoardSize } from '../go/rules'

/** POST /api/move. 다음 차례(AI)의 수를 돌려준다 */
export interface MoveRequest {
  boardSize: BoardSize
  moves: BoardMove[]
  level: AiLevel
}

export interface MoveResponse {
  move: MovePoint
}
