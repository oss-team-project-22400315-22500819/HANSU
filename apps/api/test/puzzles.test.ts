import { describe, expect, test } from 'bun:test'
import { handleRequest } from '../src/app'
import { convertOgsPuzzle } from '../src/puzzles/ogs'
import { PUZZLE_CATALOG } from '../src/puzzles/catalog'
import { createPuzzleService } from '../src/puzzles/service'
import { fakeEngine } from './helpers'

function ogsPuzzle() {
  return {
    id: 2625,
    owner: { username: 'tester' },
    collection: { name: '테스트 문제집' },
    puzzle: {
      width: 19,
      height: 19,
      initial_player: 'black',
      initial_state: { black: 'aa', white: 'bb' },
      move_tree: {
        x: -1,
        y: -1,
        branches: [
          { x: 2, y: 2, correct_answer: true, branches: [{ x: 3, y: 3 }] },
          { x: 0, y: 1, branches: [{ x: 1, y: 1 }] },
          { x: -1, y: 0, branches: [{ x: 4, y: 4 }] },
        ],
      },
    },
  }
}

function fetchWith(raw: unknown, calls: { count: number } = { count: 0 }): typeof fetch {
  return (async () => {
    calls.count++
    return new Response(JSON.stringify(raw), { status: 200 })
  }) as unknown as typeof fetch
}

describe('OGS 사활 문제 API', () => {
  test('목록은 카탈로그 순서와 번호를 보존한다', () => {
    const service = createPuzzleService()
    const list = service.list()
    expect(list).toHaveLength(20)
    expect(list.map((item) => item.number)).toEqual(Array.from({ length: 20 }, (_, i) => i + 1))
    expect(list[0]!.id).toBe(2625)
  })

  test('상세 문제를 변환하고 패스 수를 제외하며 뷰를 가장자리에 붙인다', async () => {
    const service = createPuzzleService(fetchWith(ogsPuzzle()))
    const puzzle = await service.get(2625)
    expect(puzzle?.black).toEqual([[0, 0]])
    expect(puzzle?.white).toEqual([[1, 1]])
    expect(puzzle?.tree).toEqual([
      { x: 2, y: 2, result: 'correct', children: [] },
      { x: 0, y: 1, children: [{ x: 1, y: 1, result: 'wrong', children: [] }] },
    ])
    expect(puzzle?.view.x).toBe(0)
    expect(puzzle?.view.y).toBe(0)
    expect(puzzle?.view.width).toBeGreaterThanOrEqual(5)
    expect(puzzle?.view.height).toBeGreaterThanOrEqual(5)
  })

  test('동시 요청은 캐시하고 실패한 요청은 다음에 다시 시도한다', async () => {
    const calls = { count: 0 }
    const service = createPuzzleService(fetchWith(ogsPuzzle(), calls))
    await Promise.all([service.get(2625), service.get(2625)])
    expect(calls.count).toBe(1)

    let fail = true
    const retryCalls = { count: 0 }
    const retryService = createPuzzleService((async () => {
      retryCalls.count++
      if (fail) {
        fail = false
        throw new Error('network')
      }
      return new Response(JSON.stringify(ogsPuzzle()))
    }) as unknown as typeof fetch)
    await expect(retryService.get(2625)).rejects.toThrow('network')
    await retryService.get(2625)
    expect(retryCalls.count).toBe(2)
  })

  test('라우트는 준비 상태와 OGS 오류를 알맞은 상태로 응답한다', async () => {
    const noService = await handleRequest(new Request('http://localhost/api/puzzles'), fakeEngine())
    expect(noService.status).toBe(503)
    expect((await noService.json() as { error: string }).error).toBe('문제 서비스가 준비되지 않았습니다')

    const missing = await handleRequest(new Request('http://localhost/api/puzzles/999999'), { ...fakeEngine(), puzzles: createPuzzleService() })
    expect(missing.status).toBe(404)

    const failed = await handleRequest(new Request('http://localhost/api/puzzles/2625'), {
      ...fakeEngine(),
      puzzles: createPuzzleService((async () => { throw new Error('network') }) as unknown as typeof fetch),
    })
    expect(failed.status).toBe(502)

    const nonNumeric = await handleRequest(new Request('http://localhost/api/puzzles/abc'), fakeEngine())
    expect(nonNumeric.status).toBe(404)
  })

  test('잘못된 OGS 원본을 거부한다', () => {
    const badSize = structuredClone(ogsPuzzle())
    badSize.puzzle.height = 18
    expect(() => convertOgsPuzzle(badSize, PUZZLE_CATALOG[0]!, 1)).toThrow()

    const badCoordinates = structuredClone(ogsPuzzle())
    badCoordinates.puzzle.initial_state.black = 'a'
    expect(() => convertOgsPuzzle(badCoordinates, PUZZLE_CATALOG[0]!, 1)).toThrow()
  })
})
