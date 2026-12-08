import type { BoardMove, MovePoint } from '../go/coords'
import type { BoardSize } from '../go/rules'

/**
 * POST /api/analyze — 형세(승률·집 차이)와 추천 수를 받는다. 덤은 6.5 고정.
 * 화면이 다음 수로 넘어가면 이전 요청은 취소(AbortController)하는 것을 권장.
 */
export interface AnalyzeRequest {
  boardSize: BoardSize
  /** 지금까지 둔 수 (판 좌표, 흑=1 백=-1, 패스는 pass: true) */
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
  /** 지금 둘 차례 (흑=1, 백=-1) */
  toPlay: 1 | -1
  /** 흑 승률 0~1 */
  blackWinRate: number
  /** 흑이 앞선 집 수. 음수면 백 우세 */
  blackLead: number
  /** 실제로 탐색한 횟수 (탐색량은 서버가 정한다) */
  visits: number
  /** 추천 수, 좋은 순서로 최대 3개 */
  candidates: Candidate[]
}
