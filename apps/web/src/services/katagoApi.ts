import type {
  AiLevel,
  AnalyzeRequest,
  AnalyzeResponse,
  ApiError,
  BoardMove,
  BoardSize,
  HealthResponse,
  MoveRequest,
  MoveResponse,
} from '@hansu/shared'
import { isBoardSize } from '@hansu/shared'
import type { Move } from '../game/types'

const API_BASE = ''

/**
 * Converts the game's move history to the API format.
 *
 * Passes must be kept: the server replays the sequence and derives whose turn it is
 * from it, so dropping a pass would silently swap colours for every later move.
 */
export function toBoardMoves(moves: readonly Move[]): BoardMove[] {
  return moves.map((m) =>
    m.pass ? { x: 0, y: 0, player: m.player, pass: true } : { x: m.x, y: m.y, player: m.player },
  )
}

/** The API only accepts 9, 13 and 19 line boards. */
export function toBoardSize(size: number): BoardSize {
  if (!isBoardSize(size)) throw new Error(`지원하지 않는 바둑판 크기입니다: ${size}줄`)
  return size
}

/**
 * Parses a JSON response, turning proxy, network and API failures into readable errors.
 *
 * Vite's dev proxy answers 502 with an empty body when the backend is down, so a bare
 * `res.json()` threw "Unexpected end of JSON input" and hid the actual cause. Failed API
 * calls answer `{ error }` with a 4xx/5xx status; that message is thrown as is.
 */
async function readJson<T>(res: Response): Promise<T> {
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

async function post<T>(path: string, body: unknown): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  return readJson<T>(res)
}

/** Asks the server's KataGo for the next move. Komi is fixed to 6.5 on the server. */
export async function requestKatagoMove(
  boardSize: BoardSize,
  moves: BoardMove[],
  level: AiLevel,
): Promise<MoveResponse> {
  const req: MoveRequest = { boardSize, moves, level }
  return post('/api/move', req)
}

/**
 * Win rate, score lead and up to three candidate moves for the current position.
 * Komi (6.5) and search depth are fixed on the server.
 */
export async function analyzePosition(
  boardSize: BoardSize,
  moves: BoardMove[],
): Promise<AnalyzeResponse> {
  const req: AnalyzeRequest = { boardSize, moves }
  return post('/api/analyze', req)
}

export async function checkKatagoHealth(): Promise<HealthResponse> {
  const res = await fetch(`${API_BASE}/api/health`)
  return readJson(res)
}
