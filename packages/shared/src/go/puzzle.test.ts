import { describe, expect, test } from 'bun:test'
import { findPuzzleMove, leadsToCorrect } from './puzzle'
import type { PuzzleNode } from '../api/puzzle'

const correct: PuzzleNode = { x: 1, y: 2, result: 'correct', children: [] }
const wrong: PuzzleNode = { x: 3, y: 4, result: 'wrong', children: [] }

describe('사활 수순 헬퍼', () => {
  test('수순을 찾거나 없으면 null을 돌려준다', () => {
    expect(findPuzzleMove([correct], 1, 2)).toBe(correct)
    expect(findPuzzleMove([correct], 0, 0)).toBeNull()
  })

  test('정답과 오답 잎을 판별한다', () => {
    expect(leadsToCorrect(correct)).toBe(true)
    expect(leadsToCorrect(wrong)).toBe(false)
  })

  test('깊은 경로에 정답이 있으면 정답으로 판별한다', () => {
    expect(leadsToCorrect({ x: 0, y: 0, children: [{ x: 1, y: 1, children: [wrong, correct] }] })).toBe(true)
  })
})
