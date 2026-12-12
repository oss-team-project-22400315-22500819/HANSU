import type { HealthResponse } from '@hansu/shared'
import { error, json } from './http'
import type { KataGoEngine } from './katago/engine'
import { handleAnalyze } from './routes/analyze'
import { handleCount } from './routes/count'
import { handleMove } from './routes/move'

export interface AppDeps {
  engine: Pick<KataGoEngine, 'isRunning' | 'analyze'>
  random?: () => number
}

// 테스트하기 쉽게 서버 실행(index.ts)과 분리
export async function handleRequest(req: Request, deps: AppDeps): Promise<Response> {
  const { pathname } = new URL(req.url)
  const route = `${req.method} ${pathname}`

  switch (route) {
    case 'GET /api/health': {
      const body: HealthResponse = { status: 'ok', engine: deps.engine.isRunning() }
      return json(body)
    }
    case 'POST /api/move':
      return handleMove(req, deps)
    case 'POST /api/analyze':
      return handleAnalyze(req, deps)
    case 'POST /api/count':
      return handleCount(req, deps)
  }

  return error('없는 경로입니다', 404)
}
