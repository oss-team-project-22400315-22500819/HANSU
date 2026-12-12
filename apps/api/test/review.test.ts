import { describe, expect, test } from 'bun:test'
import type { ReviewPosition } from '@hansu/shared'
import { handleRequest } from '../src/app'
import { REVIEW_CONCURRENCY, REVIEW_PRIORITY, REVIEW_VISITS } from '../src/routes/review'
import { candidate, fakeEngine, post } from './helpers'

const valid = {
  boardSize: 9,
  moves: [
    { x: 0, y: 0, player: 1 },
    { x: 1, y: 0, player: -1 },
    { x: 0, y: 1, player: 1 },
  ],
}

describe('POST /api/review', () => {
  test('대국의 모든 형세를 NDJSON으로 돌려준다', async () => {
    const { engine, calls } = fakeEngine({ candidates: [candidate('resign', 0), candidate('C3', 2)] })
    const res = await handleRequest(post('/api/review', valid), { engine })
    expect(res.status).toBe(200)
    expect(res.headers.get('Content-Type')).toBe('application/x-ndjson; charset=utf-8')
    const lines = (await res.text()).trim().split('\n').map((line) => JSON.parse(line) as ReviewPosition)
    expect(lines).toHaveLength(4)
    expect(lines.map((line) => line.index).sort()).toEqual([0, 1, 2, 3])
    for (const line of lines) expect(line).toMatchObject({ toPlay: 1, blackWinRate: 0.5, blackLead: 0, best: { pass: false, x: 2, y: 6 } })
    expect(calls).toHaveLength(4)
    expect(calls.map(({ query }) => query.moves)).toEqual([
      [],
      [['B', 'A9']],
      [['B', 'A9'], ['W', 'B9']],
      [['B', 'A9'], ['W', 'B9'], ['B', 'A8']],
    ])
    expect(calls.every(({ query, options }) => query.maxVisits === REVIEW_VISITS && options.priority === REVIEW_PRIORITY)).toBe(true)
  })

  test('resign 후보를 빼고 후보가 없으면 best를 null로 보낸다', async () => {
    const { engine } = fakeEngine({ currentPlayer: 'W', candidates: [candidate('resign', 0)] })
    const lines = (await (await handleRequest(post('/api/review', { boardSize: 9, moves: [] }), { engine })).text())
      .trim()
      .split('\n')
      .map((line) => JSON.parse(line) as ReviewPosition)
    expect(lines[0]).toMatchObject({ toPlay: -1, best: null })
  })

  test('동시에 실행하는 분석은 3개를 넘지 않는다', async () => {
    let active = 0
    let maximum = 0
    const engine = {
      isRunning: () => true,
      analyze: async () => {
        active++
        maximum = Math.max(maximum, active)
        await Promise.resolve()
        active--
        return { currentPlayer: 'B' as const, blackWinRate: 0.5, blackLead: 0, visits: 1, candidates: [] }
      },
    }
    await (await handleRequest(post('/api/review', valid), { engine })).text()
    expect(maximum).toBeLessThanOrEqual(REVIEW_CONCURRENCY)
  })

  test('엔진이 꺼져 있으면 503을 돌려준다', async () => {
    const res = await handleRequest(post('/api/review', valid), fakeEngine({}, false))
    expect(res.status).toBe(503)
  })

  test('잘못된 boardSize와 둘 수 없는 수는 400을 돌려준다', async () => {
    const { engine, calls } = fakeEngine()
    const invalidSize = await handleRequest(post('/api/review', { boardSize: 7, moves: [] }), { engine })
    const invalidMoves = await handleRequest(post('/api/review', { boardSize: 9, moves: [{ x: 0, y: 0, player: 1 }, { x: 0, y: 0, player: -1 }] }), { engine })
    expect(invalidSize.status).toBe(400)
    expect(invalidMoves.status).toBe(400)
    expect(calls).toHaveLength(0)
  })

  test('엔진 오류를 마지막 줄로 보낸다', async () => {
    let count = 0
    const engine = {
      isRunning: () => true,
      analyze: async () => {
        count++
        if (count === 1) throw new Error('테스트 오류')
        return { currentPlayer: 'B' as const, blackWinRate: 0.5, blackLead: 0, visits: 1, candidates: [] }
      },
    }
    const lines = (await (await handleRequest(post('/api/review', valid), { engine })).text()).trim().split('\n')
    expect(JSON.parse(lines.at(-1)!)).toEqual({ error: '형세 분석 실패: 테스트 오류' })
  })

  test('클라이언트가 취소하면 새 분석을 시작하지 않는다', async () => {
    const controller = new AbortController()
    const req = new Request('http://localhost/api/review', { method: 'POST', body: JSON.stringify(valid), signal: controller.signal })
    let calls = 0
    const engine = {
      isRunning: () => true,
      analyze: async (_query: unknown, options: { signal?: AbortSignal }) => {
        calls++
        if (calls === 1) {
          return { currentPlayer: 'B' as const, blackWinRate: 0.5, blackLead: 0, visits: 1, candidates: [] }
        }
        if (calls > 1) {
          await new Promise<void>((resolve) => options.signal?.addEventListener('abort', () => resolve(), { once: true }))
        }
        throw new Error('취소됨')
      },
    }
    const res = await handleRequest(req, { engine })
    const reader = res.body!.getReader()
    await reader.read()
    const callsBeforeAbort = calls
    controller.abort()
    await reader.read()
    await new Promise((resolve) => setTimeout(resolve, 0))
    expect(calls).toBe(callsBeforeAbort)
  })
})
