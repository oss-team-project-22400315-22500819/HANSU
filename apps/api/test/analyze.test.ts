import { describe, expect, test } from 'bun:test'
import type { AnalyzeResponse } from '@hansu/shared'
import { handleRequest } from '../src/app'
import { candidate, fakeEngine, post } from './helpers'

const valid = { boardSize: 9, moves: [{ x: 4, y: 4, player: 1 }] }

describe('POST /api/analyze', () => {
  test('형세와 추천 수 3개를 판 좌표로 돌려준다', async () => {
    const { engine, calls } = fakeEngine({
      currentPlayer: 'W',
      blackWinRate: 0.7,
      blackLead: 3.5,
      visits: 180,
      candidates: [candidate('C3', 3), candidate('pass', 4), candidate('G7', 5), candidate('A1', 9)],
    })
    const res = await handleRequest(post('/api/analyze', valid), { engine })
    expect(res.status).toBe(200)
    const body = (await res.json()) as AnalyzeResponse
    expect(body).toMatchObject({ toPlay: -1, blackWinRate: 0.7, blackLead: 3.5, visits: 180 })
    expect(body.candidates).toEqual([
      { pass: false, x: 2, y: 6, rank: 1, blackWinRate: 0.5, blackLead: 3 },
      { pass: true, rank: 2, blackWinRate: 0.5, blackLead: 4 },
      { pass: false, x: 6, y: 2, rank: 3, blackWinRate: 0.5, blackLead: 5 },
    ])
    // 덤 6.5, 탐색량은 서버 고정값
    expect(calls[0]!.query).toMatchObject({ boardSize: 9, komi: 6.5, moves: [['B', 'E5']], maxVisits: 200 })
  })

  test('resign 후보는 빼고 순위를 매긴다', async () => {
    const { engine } = fakeEngine({ candidates: [candidate('resign', 0), candidate('E5', 0)] })
    const body = (await (await handleRequest(post('/api/analyze', valid), { engine })).json()) as AnalyzeResponse
    expect(body.candidates).toEqual([{ pass: false, x: 4, y: 4, rank: 1, blackWinRate: 0.5, blackLead: 0 }])
  })

  test('클라이언트가 탐색량을 보내도 무시한다', async () => {
    const { engine, calls } = fakeEngine()
    await handleRequest(post('/api/analyze', { ...valid, maxVisits: 100000 }), { engine })
    expect(calls[0]!.query.maxVisits).toBe(200)
  })

  test('요청 취소 신호를 엔진에 넘긴다', async () => {
    const { engine, calls } = fakeEngine()
    const req = post('/api/analyze', valid)
    await handleRequest(req, { engine })
    expect(calls[0]!.options.signal).toBe(req.signal)
  })

  test('클라이언트가 요청을 끊으면 499', async () => {
    const controller = new AbortController()
    const req = new Request('http://localhost/api/analyze', { method: 'POST', body: JSON.stringify(valid), signal: controller.signal })
    const engine = {
      isRunning: () => true,
      analyze: async () => {
        controller.abort()
        throw new Error('분석 요청이 취소되었습니다')
      },
    }
    const res = await handleRequest(req, { engine })
    expect(res.status).toBe(499)
  })

  test('잘못된 요청은 400', async () => {
    const { engine, calls } = fakeEngine()
    const res = await handleRequest(post('/api/analyze', { boardSize: 9, moves: [{ x: -1, y: 0, player: 1 }] }), { engine })
    expect(res.status).toBe(400)
    expect(calls).toHaveLength(0)
  })

  test('엔진이 꺼져 있으면 503', async () => {
    const res = await handleRequest(post('/api/analyze', valid), fakeEngine({}, false))
    expect(res.status).toBe(503)
  })
})
