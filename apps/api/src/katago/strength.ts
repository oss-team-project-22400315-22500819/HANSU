/**
 * 난이도별 AI 착수 고르기.
 * 1~3단계: 일정 확률로만 최선의 수를 두고, 나머지는 신경망 정책(사람이 둘 법한 수)에서 무작위로 고른다.
 * 4단계: 최선의 수와 1.5집 이내로 차이 나는 후보 중에서 고른다 (거의 최선).
 */
import { indexToGtp, type AiLevel } from '@hansu/shared'
import type { EngineAnalysis } from './types'

type Rng = () => number

/** 단계별 설정: 최선의 수를 둘 확률, 정책 후보 수, 온도(클수록 엉뚱한 수가 잘 나옴) */
const WEAK_SETTINGS: Record<1 | 2 | 3, { bestRate: number; topK: number; temperature: number }> = {
  1: { bestRate: 0.15, topK: 40, temperature: 1.6 },
  2: { bestRate: 0.3, topK: 20, temperature: 1.2 },
  3: { bestRate: 0.5, topK: 10, temperature: 0.9 },
}

const STRONG_MAX_LOSS = 1.5

function weightedPick<T>(items: T[], weights: number[], rng: Rng): T {
  const total = weights.reduce((sum, w) => sum + w, 0)
  let target = rng() * total
  for (let i = 0; i < items.length; i++) {
    target -= weights[i]!
    if (target < 0) return items[i]!
  }
  return items[items.length - 1]!
}

const isPass = (move: string) => move.toLowerCase() === 'pass'
/** KataGo가 돌을 던지라고 해도(resign) 앱에서는 패스로 처리 */
const normalize = (move: string) => (move.toLowerCase() === 'resign' ? 'pass' : move)

export function chooseMove(analysis: EngineAnalysis, level: AiLevel, boardSize: number, rng: Rng = Math.random): string {
  const best = analysis.candidates[0]
  if (!best) return 'pass'
  const bestMove = normalize(best.move)
  if (isPass(bestMove)) return 'pass'

  if (level === 4) {
    const side = analysis.currentPlayer === 'B' ? 1 : -1
    const near = analysis.candidates.filter(
      (c) => c.visits >= 2 && side * (best.blackLead - c.blackLead) <= STRONG_MAX_LOSS && !isPass(normalize(c.move)),
    )
    if (near.length === 0) return bestMove
    return weightedPick(near.map((c) => c.move), near.map((c) => c.visits), rng)
  }

  const { bestRate, topK, temperature } = WEAK_SETTINGS[level]
  if (rng() < bestRate) return bestMove

  const policy = analysis.policy
  if (!policy || policy.length !== boardSize * boardSize + 1) return bestMove
  const options = policy
    .slice(0, boardSize * boardSize) // 마지막(패스)은 제외
    .map((p, index) => ({ p, index }))
    .filter((o) => o.p > 0) // -1은 둘 수 없는 점
    .sort((a, b) => b.p - a.p)
    .slice(0, topK)
  if (options.length === 0) return bestMove
  return weightedPick(
    options.map((o) => indexToGtp(o.index, boardSize)),
    options.map((o) => o.p ** (1 / temperature)),
    rng,
  )
}
