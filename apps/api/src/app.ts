import type { HealthResponse } from '@hansu/shared'
import type { VisitConfig } from './config'
import { error, json } from './http'
import type { KataGoEngine } from './katago/engine'
import { handleAnalyze } from './routes/analyze'
import { handleCount } from './routes/count'
import { handleMove } from './routes/move'
import { handleReview } from './routes/review'
import type { PuzzleService } from './puzzles/service'
import { handlePuzzle, handlePuzzleList } from './routes/puzzles'

export interface AppDeps {
  engine: Pick<KataGoEngine, 'isRunning' | 'analyze'>
  random?: () => number
  puzzles?: PuzzleService
  visits?: VisitConfig
}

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
    case 'POST /api/review':
      return handleReview(req, deps)
  }

  if (route === 'GET /api/puzzles') return handlePuzzleList(deps)
  const puzzleMatch = req.method === 'GET' ? pathname.match(/^\/api\/puzzles\/(\d+)$/) : null
  if (puzzleMatch) return handlePuzzle(Number(puzzleMatch[1]), deps)

  return error('없는 경로입니다', 404)
}
