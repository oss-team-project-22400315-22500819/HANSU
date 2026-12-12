import type {
  AiLevel,
  AnalyzeRequest,
  AnalyzeResponse,
  ApiError,
  BoardMove,
  BoardSize,
  CountRequest,
  CountResponse,
  HealthResponse,
  MoveRequest,
  MoveResponse,
} from '@hansu/shared'
import { isBoardSize } from '@hansu/shared'
import type { Move } from '../game/types'

const API_BASE = ''

/** Passes must be kept: the server derives whose turn it is from the sequence. */
export function toBoardMoves(moves: readonly Move[]): BoardMove[] {
  return moves.map((m) =>
    m.pass ? { x: 0, y: 0, player: m.player, pass: true } : { x: m.x, y: m.y, player: m.player },
  )
}

export function toBoardSize(size: number): BoardSize {
  if (!isBoardSize(size)) throw new Error(`지원하지 않는 바둑판 크기입니다: ${size}줄`)
  return size
}

/** Vite's dev proxy answers 502 with an empty body when the backend is down. */
export async function readJson<T>(res: Response): Promise<T> {
  const text = await res.text()
  if (!text) {
    throw new Error(
      res.status === 502 || res.status === 504
        ? 'AI 서버에 연결할 수 없습니다'
        : `빈 응답 (HTTP ${res.status})`,
    )
  }
  let body: unknown
  try {
    body = JSON.parse(text)
  } catch {
    throw new Error(`JSON 형식이 아닌 응답 (HTTP ${res.status}): ${text.slice(0, 120)}`)
  }
  if (!res.ok) {
    const message = (body as Partial<ApiError>).error
    throw new Error(message ?? `요청 실패 (HTTP ${res.status})`)
  }
  return body as T
}

async function post<T>(path: string, body: unknown, signal?: AbortSignal): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  })
  return readJson<T>(res)
}

export async function requestKatagoMove(
  boardSize: BoardSize,
  moves: BoardMove[],
  level: AiLevel,
): Promise<MoveResponse> {
  const req: MoveRequest = { boardSize, moves, level }
  return post('/api/move', req)
}

export async function analyzePosition(
  boardSize: BoardSize,
  moves: BoardMove[],
  signal?: AbortSignal,
): Promise<AnalyzeResponse> {
  const req: AnalyzeRequest = { boardSize, moves }
  return post('/api/analyze', req, signal)
}

export async function countPosition(
  boardSize: BoardSize,
  moves: BoardMove[],
  signal?: AbortSignal,
): Promise<CountResponse> {
  const req: CountRequest = { boardSize, moves }
  return post('/api/count', req, signal)
}

export async function checkKatagoHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/health`)
  return readJson(res)
}
