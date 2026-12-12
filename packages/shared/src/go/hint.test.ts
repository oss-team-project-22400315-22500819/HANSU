import { describe, expect, test } from 'bun:test'
import { describeHintArea, describePosition, hintArea, hintAreaSize, hintAreaTitle } from './hint'

describe('힌트 영역', () => {
  test('판 크기별 영역 크기', () => {
    expect(hintAreaSize(9)).toBe(3)
    expect(hintAreaSize(13)).toBe(4)
    expect(hintAreaSize(19)).toBe(5)
  })

  test('가운데 점은 그 점을 중심으로 잡는다', () => {
    expect(hintArea(4, 4, 9)).toEqual({ x0: 3, y0: 3, x1: 5, y1: 5 })
    expect(hintArea(9, 9, 19)).toEqual({ x0: 7, y0: 7, x1: 11, y1: 11 })
  })

  test('가장자리 점은 판 안으로 밀어 넣는다', () => {
    expect(hintArea(0, 0, 9)).toEqual({ x0: 0, y0: 0, x1: 2, y1: 2 })
    expect(hintArea(18, 18, 19)).toEqual({ x0: 14, y0: 14, x1: 18, y1: 18 })
    expect(hintArea(12, 0, 13)).toEqual({ x0: 9, y0: 0, x1: 12, y1: 3 })
  })
})

describe('힌트 방향 문구', () => {
  test('9줄 판의 아홉 구역', () => {
    expect(describeHintArea(0, 0, 9)).toBe('왼쪽 위')
    expect(describeHintArea(4, 0, 9)).toBe('위쪽')
    expect(describeHintArea(8, 0, 9)).toBe('오른쪽 위')
    expect(describeHintArea(0, 4, 9)).toBe('왼쪽 가운데')
    expect(describeHintArea(4, 4, 9)).toBe('가운데')
    expect(describeHintArea(8, 4, 9)).toBe('오른쪽 가운데')
    expect(describeHintArea(0, 8, 9)).toBe('왼쪽 아래')
    expect(describeHintArea(4, 8, 9)).toBe('아래쪽')
    expect(describeHintArea(6, 6, 9)).toBe('오른쪽 아래')
  })

  test('19줄 판의 화점', () => {
    expect(describeHintArea(3, 15, 19)).toBe('왼쪽 아래')
    expect(describeHintArea(15, 3, 19)).toBe('오른쪽 위')
  })
})

describe('힌트 카드 제목', () => {
  test('받침에 맞춰 을/를을 붙인다', () => {
    expect(hintAreaTitle(8, 8, 9)).toBe('오른쪽 아래를 살펴보세요')
    expect(hintAreaTitle(4, 0, 9)).toBe('위쪽을 살펴보세요')
    expect(hintAreaTitle(4, 8, 9)).toBe('아래쪽을 살펴보세요')
    expect(hintAreaTitle(4, 4, 9)).toBe('가운데를 살펴보세요')
    expect(hintAreaTitle(0, 4, 9)).toBe('왼쪽 가운데를 살펴보세요')
  })
})

describe('형세 문구', () => {
  const read = (blackLead: number, blackWinRate: number, approximate = false) => ({ blackLead, blackWinRate, approximate })

  test('집 차이도 승률 차이도 작으면 비슷하다고 말한다', () => {
    expect(describePosition(read(0.4, 0.55), null)).toBe('비슷해요')
    expect(describePosition(read(-0.7, 0.45), 1)).toBe('비슷해요')
  })

  test('집 차이는 작아도 승률이 기울면 조금 앞선다고 말한다', () => {
    expect(describePosition(read(0.35, 0.82), null)).toBe('흑이 조금 앞서요')
    expect(describePosition(read(-0.2, 0.3), 1)).toBe('AI가 조금 앞서요')
  })

  test('친구 대국은 흑·백으로 말한다', () => {
    expect(describePosition(read(3.4, 0.7), null)).toBe('흑이 약 3.5집 앞서요')
    expect(describePosition(read(-12.1, 0.1), null)).toBe('백이 약 12집 앞서요')
  })

  test('AI 대국은 나·AI로 말한다', () => {
    expect(describePosition(read(5, 0.8), 1)).toBe('내가 약 5집 앞서요')
    expect(describePosition(read(5, 0.8), -1)).toBe('AI가 약 5집 앞서요')
    expect(describePosition(read(-2, 0.4), -1)).toBe('내가 약 2집 앞서요')
  })

  test('간이 계산은 집 수를 말하지 않는다', () => {
    expect(describePosition(read(20, 0.92, true), null)).toBe('흑이 앞서 보여요')
    expect(describePosition(read(0.2, 0.52, true), null)).toBe('비슷해요')
  })
})
