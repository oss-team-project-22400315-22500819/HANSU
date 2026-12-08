import { DEFAULT_KOMI, gtpToPoint, toGtpMoves, type AnalyzeResponse, type Candidate } from '@hansu/shared'
import type { AppDeps } from '../app'
import { CLIENT_CLOSED, error, json, readJson } from '../http'
import { checkBoardSize, checkMoves } from '../validate'

/** 형세 분석 탐색량. 클라이언트가 정하지 못하게 서버에서 고정 (서버 보호) */
export const ANALYZE_VISITS = 200
/** 화면에 보여 줄 추천 수 개수 */
export const MAX_CANDIDATES = 3

export async function handleAnalyze(req: Request, deps: AppDeps): Promise<Response> {
  const body = await readJson(req)
  if (!body) return error('요청 본문이 JSON 객체가 아닙니다', 400)

  const size = checkBoardSize(body.boardSize)
  if (!size.ok) return error(size.error, 400)
  const moves = checkMoves(body.moves, size.value)
  if (!moves.ok) return error(moves.error, 400)

  if (!deps.engine.isRunning()) return error('KataGo 엔진이 꺼져 있습니다', 503)

  try {
    const analysis = await deps.engine.analyze(
      { boardSize: size.value, komi: DEFAULT_KOMI, moves: toGtpMoves(moves.value, size.value), maxVisits: ANALYZE_VISITS },
      { signal: req.signal },
    )
    const candidates: Candidate[] = analysis.candidates
      .filter((c) => c.move.toLowerCase() !== 'resign')
      .slice(0, MAX_CANDIDATES)
      .map((c, i) => ({
        ...gtpToPoint(c.move, size.value),
        rank: i + 1,
        blackWinRate: c.blackWinRate,
        blackLead: c.blackLead,
      }))
    const res: AnalyzeResponse = {
      toPlay: analysis.currentPlayer === 'B' ? 1 : -1,
      blackWinRate: analysis.blackWinRate,
      blackLead: analysis.blackLead,
      visits: analysis.visits,
      candidates,
    }
    return json(res)
  } catch (e) {
    if (req.signal.aborted) return error('요청이 취소되었습니다', CLIENT_CLOSED)
    return error(`형세 분석 실패: ${e instanceof Error ? e.message : String(e)}`, 500)
  }
}
