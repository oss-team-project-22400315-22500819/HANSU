import { describe, expect, test } from 'bun:test'
import type { AppDeps } from '../src/app'
import { handleRequest } from '../src/app'
import { post } from './helpers'

const moves = Array.from({ length: 8 }, (_, i) => ({ x: i, y: 0, player: i % 2 === 0 ? 1 : -1 }))

function slowEngine() {
  const started: number[] = []
  const aborted: number[] = []
  const engine: AppDeps['engine'] = {
    isRunning: () => true,
    analyze: (query, options = {}) =>
      new Promise((resolve, reject) => {
        const n = query.moves?.length ?? 0
        started.push(n)
        const timer = setTimeout(
          () => resolve({ currentPlayer: 'B', blackWinRate: 0.5, blackLead: 0, visits: 1, candidates: [] }),
          20,
        )
        options.signal?.addEventListener('abort', () => {
          clearTimeout(timer)
          aborted.push(n)
          reject(new Error('aborted'))
        })
      }),
  }
  return { engine, started, aborted }
}

describe('POST /api/review 스트림 취소', () => {
  test('응답 본문을 cancel하면 진행 중 분석을 멈추고 새 분석을 시작하지 않는다', async () => {
    const { engine, started, aborted } = slowEngine()
    const res = await handleRequest(post('/api/review', { boardSize: 9, moves }), { engine })
    const reader = res.body!.getReader()
    await reader.read()
    await reader.cancel()
    const startedAtCancel = started.length
    await Bun.sleep(80)
    expect(started.length).toBe(startedAtCancel)
    expect(started.length).toBeLessThan(moves.length + 1)
    expect(aborted.length).toBeGreaterThan(0)
  })

  test('이미 취소된 요청은 분석을 시작하지 않고 빈 스트림을 닫는다', async () => {
    const { engine, started } = slowEngine()
    const controller = new AbortController()
    const req = post('/api/review', { boardSize: 9, moves })
    const aborted = new Request(req, { signal: controller.signal })
    controller.abort()
    const res = await handleRequest(aborted, { engine })
    expect(await res.text()).toBe('')
    expect(started).toHaveLength(0)
  })
})
