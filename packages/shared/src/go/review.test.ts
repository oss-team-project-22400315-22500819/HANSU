import { describe, expect, test } from 'bun:test'
import type { ReviewPosition } from '../api/review'
import type { BoardMove } from './coords'
import { nextMistake, reviewMove, reviewMoves } from './review'

const pos = (index: number, blackWinRate: number, blackLead: number, best: ReviewPosition['best'] = null): ReviewPosition => ({
  index,
  toPlay: index % 2 === 0 ? 1 : -1,
  blackWinRate,
  blackLead,
  best,
})
const black = (x: number, y: number): BoardMove => ({ x, y, player: 1 })
const white = (x: number, y: number): BoardMove => ({ x, y, player: -1 })

describe('한 수 평가', () => {
  test('승률이 거의 그대로면 좋은 수', () => {
    const r = reviewMove(pos(0, 0.55, 1), pos(1, 0.53, 0.8), black(4, 4))
    expect(r.kind).toBe('good')
    expect(r.better).toBeNull()
  })

  test('승률을 10%p 잃는 정도는 좋은 수로 본다', () => {
    expect(reviewMove(pos(0, 0.6, 2), pos(1, 0.5, 1.5), black(4, 4)).kind).toBe('good')
  })

  test('흑이 승률을 20%p 넘게 잃으면 아쉬운 수', () => {
    const r = reviewMove(pos(0, 0.7, 4, { pass: false, x: 2, y: 2 }), pos(1, 0.45, 1), black(4, 4))
    expect(r.kind).toBe('inaccuracy')
    expect(r.winRateLoss).toBeCloseTo(0.25)
    expect(r.better).toEqual({ pass: false, x: 2, y: 2 })
  })

  test('백은 흑 승률이 오르면 손해', () => {
    const r = reviewMove(pos(1, 0.3, -4), pos(2, 0.7, 3), white(3, 3))
    expect(r.kind).toBe('mistake')
    expect(r.winRateLoss).toBeCloseTo(0.4)
    expect(r.leadLoss).toBeCloseTo(7)
  })

  test('승부가 기울어 승률이 안 변해도 집을 크게 잃으면 실수', () => {
    const r = reviewMove(pos(0, 0.99, 30), pos(1, 0.98, 14), black(0, 0))
    expect(r.kind).toBe('mistake')
  })

  test('집을 10집 이상 잃으면 아쉬운 수, 그보다 적으면 좋은 수', () => {
    expect(reviewMove(pos(0, 0.99, 30), pos(1, 0.99, 19), black(0, 0)).kind).toBe('inaccuracy')
    expect(reviewMove(pos(0, 0.99, 30), pos(1, 0.99, 22), black(0, 0)).kind).toBe('good')
  })

  test('추천 수와 같은 자리면 더 좋은 수를 보여 주지 않는다', () => {
    const r = reviewMove(pos(0, 0.7, 2, { pass: false, x: 4, y: 4 }), pos(1, 0.3, 0), black(4, 4))
    expect(r.kind).toBe('mistake')
    expect(r.better).toBeNull()
  })

  test('패스 추천과 패스는 같은 수로 본다', () => {
    const passMove: BoardMove = { x: 0, y: 0, player: 1, pass: true }
    expect(reviewMove(pos(0, 0.7, 2, { pass: true }), pos(1, 0.3, 0), passMove).better).toBeNull()
    expect(reviewMove(pos(0, 0.7, 2, { pass: true }), pos(1, 0.3, 0), black(1, 1)).better).toEqual({ pass: true })
  })

  test('승률이 오른 수는 손실 0', () => {
    const r = reviewMove(pos(0, 0.4, -1), pos(1, 0.6, 1), black(1, 1))
    expect(r.winRateLoss).toBe(0)
    expect(r.leadLoss).toBe(0)
  })
})

describe('대국 전체', () => {
  const moves = [black(4, 4), white(2, 2), black(0, 0), white(6, 6)]
  const positions = new Map<number, ReviewPosition>([
    [0, pos(0, 0.55, 1)],
    [1, pos(1, 0.56, 1.2)],
    [2, pos(2, 0.57, 1.3)],
    [3, pos(3, 0.2, -6, { pass: false, x: 5, y: 5 })],
    [4, pos(4, 0.6, 2)],
  ])

  test('앞뒤 판이 모두 분석된 수만 평가한다', () => {
    const partial = new Map(positions)
    partial.delete(3)
    const reviews = reviewMoves(partial, moves)
    expect([...reviews.keys()]).toEqual([0, 1])
  })

  test('다음 실수를 찾고, 선수 필터를 적용한다', () => {
    const reviews = reviewMoves(positions, moves)
    expect(reviews.get(2)?.kind).toBe('mistake')
    expect(reviews.get(3)?.kind).toBe('mistake')
    expect(nextMistake(reviews, -1, moves.length, null)).toBe(2)
    expect(nextMistake(reviews, 2, moves.length, null)).toBe(3)
    expect(nextMistake(reviews, -1, moves.length, -1)).toBe(3)
    expect(nextMistake(reviews, 3, moves.length, null)).toBeNull()
  })
})
