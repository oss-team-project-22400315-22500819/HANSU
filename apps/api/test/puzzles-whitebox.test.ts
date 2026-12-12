import { describe, expect, test } from 'bun:test'
import { handleRequest } from '../src/app'
import { PUZZLE_CATALOG } from '../src/puzzles/catalog'
import { convertOgsPuzzle, fetchOgsPuzzle } from '../src/puzzles/ogs'
import { createPuzzleService } from '../src/puzzles/service'
import { fakeEngine } from './helpers'

const entry = PUZZLE_CATALOG[0]!

function raw(size: number, black: string, white: string, branches: unknown[] = []) {
  return {
    puzzle: {
      width: size,
      height: size,
      initial_state: { black, white },
      move_tree: { x: -1, y: -1, branches },
    },
  }
}

const letter = (n: number) => String.fromCharCode(97 + n)
const point = (x: number, y: number) => `${letter(x)}${letter(y)}`

describe('보이는 영역(view) 계산', () => {
  test('판 가운데 문제는 가장자리에 붙지 않고 한 칸씩 넓힌다', () => {
    const p = convertOgsPuzzle(raw(19, point(8, 8) + point(10, 10), point(9, 9)), entry, 1)
    expect(p.view).toEqual({ x: 7, y: 7, width: 5, height: 5 })
  })

  test('돌이 한 점뿐이면 양쪽으로 번갈아 넓혀 5칸을 만든다', () => {
    const p = convertOgsPuzzle(raw(19, point(9, 9), ''), entry, 1)
    expect(p.view).toEqual({ x: 7, y: 7, width: 5, height: 5 })
  })

  test('가장자리에서 2칸 이내면 가장자리까지 붙인다', () => {
    const p = convertOgsPuzzle(raw(19, point(3, 15), point(4, 16)), entry, 1)
    expect(p.view.x).toBe(0)
    expect(p.view.y + p.view.height).toBe(19)
  })

  test('오른쪽 아래 구석 한 점은 안쪽으로만 넓힌다', () => {
    const p = convertOgsPuzzle(raw(19, point(17, 17), ''), entry, 1)
    expect(p.view).toEqual({ x: 14, y: 14, width: 5, height: 5 })
  })

  test('5줄보다 작은 판은 판 전체를 보여 준다', () => {
    const p = convertOgsPuzzle(raw(4, point(1, 1), ''), entry, 1)
    expect(p.view).toEqual({ x: 0, y: 0, width: 4, height: 4 })
  })

  test('돌이 없는 판은 판 전체를 보여 준다', () => {
    const p = convertOgsPuzzle(raw(9, '', ''), entry, 1)
    expect(p.view).toEqual({ x: 0, y: 0, width: 9, height: 9 })
  })

  test('트리의 수도 영역 계산에 들어간다', () => {
    const p = convertOgsPuzzle(raw(19, point(9, 9), '', [{ x: 9, y: 14, correct_answer: true }]), entry, 1)
    expect(p.view.y + p.view.height - 1).toBeGreaterThanOrEqual(15)
  })
})

describe('트리 변환 세부', () => {
  test('정답 노드 아래 수순은 버린다', () => {
    const p = convertOgsPuzzle(
      raw(19, point(0, 0), '', [{ x: 1, y: 1, correct_answer: true, branches: [{ x: 2, y: 2 }] }]),
      entry,
      1,
    )
    expect(p.tree).toEqual([{ x: 1, y: 1, result: 'correct', children: [] }])
  })

  test('표시 없는 중간 노드는 결과 없이 자식을 가진다', () => {
    const p = convertOgsPuzzle(
      raw(19, point(0, 0), '', [{ x: 1, y: 1, branches: [{ x: 2, y: 2, wrong_answer: true }] }]),
      entry,
      1,
    )
    expect(p.tree[0]).toEqual({ x: 1, y: 1, children: [{ x: 2, y: 2, result: 'wrong', children: [] }] })
  })

  test('출처가 없으면 기본 문제집 이름과 OGS를 쓴다', () => {
    const p = convertOgsPuzzle(raw(19, point(0, 0), ''), entry, 3)
    expect(p.number).toBe(3)
    expect(p.source).toEqual({
      collection: 'Exercises for Beginners',
      author: 'OGS',
      url: `https://online-go.com/puzzle/${entry.id}`,
    })
  })

  test('판 밖 돌·판 밖 수·정수가 아닌 좌표는 거부한다', () => {
    expect(() => convertOgsPuzzle(raw(9, point(9, 0), ''), entry, 1)).toThrow()
    expect(() => convertOgsPuzzle(raw(9, '', '', [{ x: 9, y: 0 }]), entry, 1)).toThrow()
    expect(() => convertOgsPuzzle(raw(9, '', '', [{ x: 1.5, y: 0 }]), entry, 1)).toThrow()
    expect(() => convertOgsPuzzle(raw(9, '', '', ['bad']), entry, 1)).toThrow()
    expect(() => convertOgsPuzzle({ puzzle: { width: 9, height: 9 } }, entry, 1)).toThrow()
    expect(() => convertOgsPuzzle(null, entry, 1)).toThrow()
  })
})

describe('OGS 요청', () => {
  test('OGS가 오류 상태를 주면 실패한다', async () => {
    const fetchFn = (async () => new Response('', { status: 500 })) as unknown as typeof fetch
    await expect(fetchOgsPuzzle(1, fetchFn)).rejects.toThrow('500')
  })

  test('문제 주소와 JSON 헤더로 요청한다', async () => {
    let url = ''
    let accept = null as string | null
    const fetchFn = (async (input: string, init: RequestInit) => {
      url = input
      accept = new Headers(init.headers).get('Accept')
      return Response.json({ ok: true })
    }) as unknown as typeof fetch
    expect(await fetchOgsPuzzle(2625, fetchFn)).toEqual({ ok: true })
    expect(url).toBe('https://online-go.com/api/v1/puzzles/2625')
    expect(accept).toBe('application/json')
  })
})

describe('문제 라우트 성공 경로', () => {
  const okFetch = (async () => Response.json(raw(19, point(0, 0), point(1, 1)))) as unknown as typeof fetch

  test('GET /api/puzzles는 20문제 목록을 준다', async () => {
    const res = await handleRequest(new Request('http://localhost/api/puzzles'), {
      ...fakeEngine(),
      puzzles: createPuzzleService(okFetch),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { puzzles: unknown[] }
    expect(body.puzzles).toHaveLength(20)
  })

  test('GET /api/puzzles/:id는 변환된 문제를 준다', async () => {
    const res = await handleRequest(new Request(`http://localhost/api/puzzles/${entry.id}`), {
      ...fakeEngine(),
      puzzles: createPuzzleService(okFetch),
    })
    expect(res.status).toBe(200)
    const body = (await res.json()) as { id: number; black: number[][] }
    expect(body.id).toBe(entry.id)
    expect(body.black).toEqual([[0, 0]])
  })

  test('POST는 문제 라우트로 가지 않는다', async () => {
    const res = await handleRequest(new Request(`http://localhost/api/puzzles/${entry.id}`, { method: 'POST' }), {
      ...fakeEngine(),
      puzzles: createPuzzleService(okFetch),
    })
    expect(res.status).toBe(404)
  })
})
