/** 낮을수록 탐색량을 줄이고 일부러 약한 수를 고른다 */
export type AiLevel = 1 | 2 | 3 | 4

export const AI_LEVELS: readonly AiLevel[] = [1, 2, 3, 4]

export const AI_LEVEL_LABELS: Record<AiLevel, string> = { 1: '입문', 2: '초급', 3: '중급', 4: '고급' }

export const LEVEL_VISITS: Record<AiLevel, number> = { 1: 16, 2: 32, 3: 64, 4: 200 }

export function isAiLevel(v: unknown): v is AiLevel {
  return typeof v === 'number' && Number.isInteger(v) && v >= 1 && v <= 4
}
