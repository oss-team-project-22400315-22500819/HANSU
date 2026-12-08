import type { BoardMove, MovePoint } from '../go/coords'
import type { BoardSize } from '../go/rules'

/** POST /api/analyze. 다음 수로 넘어가면 이전 요청은 취소하는 것을 권장 */
export interface AnalyzeRequest {
  boardSize: BoardSize
  moves: BoardMove[]
}

/** 추천 수 하나. 승률·집 차이는 이 수를 둔 뒤의 흑 기준 값 */
export type Candidate = MovePoint & {
  /** 1이 최선 */
  rank: number
  blackWinRate: number
  blackLead: number
}

export interface AnalyzeResponse {
  toPlay: 1 | -1
  blackWinRate: number
  /** 음수면 백 우세 */
  blackLead: number
  visits: number
  /** 좋은 순서로 최대 3개 */
  candidates: Candidate[]
}
