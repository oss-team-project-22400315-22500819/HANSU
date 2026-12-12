// 프론트(apps/web)와 백엔드(apps/api)가 함께 쓰는 코드.
// 규칙: 브라우저 전용(DOM)·서버 전용(node:fs, Bun) API를 여기서 쓰지 않는다.
export * from './go/types'
export * from './go/coords'
export * from './go/rules'
export * from './go/board'
export * from './go/count'
export * from './go/puzzle'
export * from './go/hint'
export * from './go/review'
export * from './ai/level'
export type { ApiError } from './api/error'
export type { HealthResponse } from './api/health'
export type { MoveRequest, MoveResponse } from './api/move'
export type { AnalyzeRequest, AnalyzeResponse, Candidate } from './api/analyze'
export type { CountRequest, CountResponse } from './api/count'
export type {
  PuzzleListResponse,
  PuzzleNode,
  PuzzleResponse,
  PuzzleSource,
  PuzzleSummary,
  PuzzleView,
} from './api/puzzle'
export type { ReviewPosition, ReviewRequest } from './api/review'
