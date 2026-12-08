/**
 * 계가 (itsmygo에서 가져옴). 중국식 영역 계가: 살아 있는 돌 + 집 (+ 백은 덤).
 * KataGo의 소유권(ownership)으로 집과 죽은 돌을 판정한다.
 */
import type { Board, Stone } from './board'

export interface DeadStone {
  x: number
  y: number
  color: 1 | -1
}

export interface CountResult {
  /** 각 점의 집 주인: 1 흑 집, -1 백 집, 0 중립·살아 있는 돌 */
  territory: Stone[][]
  deadStones: DeadStone[]
  blackScore: number
  whiteScore: number
}

/** 이 값보다 확실해야 누구 땅/죽은 돌로 본다 */
export const OWNERSHIP_THRESHOLD = 0.4

/**
 * @param ownership 길이 size*size, 인덱스 y*size+x, 흑 기준 (+1 흑 땅, -1 백 땅)
 */
export function countFromOwnership(board: Board, ownership: readonly number[], komi: number, threshold = OWNERSHIP_THRESHOLD): CountResult {
  const size = board.length
  if (ownership.length !== size * size) throw new Error('KataGo 소유권 데이터가 올바르지 않습니다')

  const territory: Stone[][] = Array.from({ length: size }, () => Array<Stone>(size).fill(0))
  const deadStones: DeadStone[] = []
  let blackScore = 0
  let whiteScore = komi

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const stone = board[y]![x]!
      const own = ownership[y * size + x] ?? 0
      // 돌이 있는데 상대 땅으로 판정되면 죽은 돌
      const dead = stone !== 0 && own * stone < -threshold

      if (dead) deadStones.push({ x, y, color: stone })
      else if (stone === 1) blackScore++
      else if (stone === -1) whiteScore++

      if (stone === 0 || dead) {
        if (own > threshold) {
          territory[y]![x] = 1
          blackScore++
        } else if (own < -threshold) {
          territory[y]![x] = -1
          whiteScore++
        }
      }
    }
  }
  return { territory, deadStones, blackScore, whiteScore }
}

/** 결과 표기: 'B+3.5' | 'W+0.5' | 'Draw'. 소수 1자리, .0은 생략 */
export function formatMargin(black: number, white: number): string {
  if (black === white) return 'Draw'
  const margin = Math.abs(black - white).toFixed(1).replace(/\.0$/, '')
  return `${black > white ? 'B' : 'W'}+${margin}`
}

/** 계가 신청 최소 수. 19줄 150수를 판 넓이에 비례 (13→70, 9→34) */
export function minCountMoves(size: number): number {
  return Math.round((150 * size * size) / 361)
}
