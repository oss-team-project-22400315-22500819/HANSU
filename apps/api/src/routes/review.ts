import { DEFAULT_KOMI, gtpToPoint, replayMoves, toGtpMoves, type ReviewPosition } from '@hansu/shared'
import type { AppDeps } from '../app'
import { error, readJson } from '../http'
import { checkBoardSize, checkMoves } from '../validate'

export const REVIEW_VISITS = 40
export const REVIEW_CONCURRENCY = 3
export const REVIEW_PRIORITY = -10

export async function handleReview(req: Request, deps: AppDeps): Promise<Response> {
  const body = await readJson(req)
  if (!body) return error('요청 본문이 JSON 객체가 아닙니다', 400)

  const size = checkBoardSize(body.boardSize)
  if (!size.ok) return error(size.error, 400)
  const moves = checkMoves(body.moves, size.value)
  if (!moves.ok) return error(moves.error, 400)

  const replay = replayMoves(moves.value, size.value)
  if (!replay.ok) return error(`moves[${replay.index}]는 둘 수 없는 수입니다`, 400)

  if (!deps.engine.isRunning()) return error('KataGo 엔진이 꺼져 있습니다', 503)

  let stopStream: (() => void) | undefined
  const stream = new ReadableStream<string>({
    start(controller) {
      const abortController = new AbortController()
      let stopped = false
      let closed = false
      let onAbort: () => void

      const close = () => {
        if (closed) return
        closed = true
        req.signal.removeEventListener('abort', onAbort)
        controller.close()
      }

      const stop = (closeResponse = true) => {
        if (stopped) return
        stopped = true
        abortController.abort()
        if (closeResponse) close()
      }
      onAbort = () => stop()
      stopStream = () => stop(false)

      req.signal.addEventListener('abort', onAbort, { once: true })

      const run = async () => {
        let nextIndex = 0
        const total = moves.value.length + 1

        const worker = async () => {
          while (!stopped) {
            const index = nextIndex++
            if (index >= total) return

            try {
              const analysis = await deps.engine.analyze(
                {
                  boardSize: size.value,
                  komi: DEFAULT_KOMI,
                  moves: toGtpMoves(moves.value.slice(0, index), size.value),
                  maxVisits: REVIEW_VISITS,
                },
                { signal: abortController.signal, priority: REVIEW_PRIORITY },
              )
              if (stopped) return

              const best = analysis.candidates.find((candidate) => candidate.move.toLowerCase() !== 'resign')
              const position: ReviewPosition = {
                index,
                toPlay: analysis.currentPlayer === 'B' ? 1 : -1,
                blackWinRate: analysis.blackWinRate,
                blackLead: analysis.blackLead,
                best: best ? gtpToPoint(best.move, size.value) : null,
              }
              controller.enqueue(`${JSON.stringify(position)}\n`)
            } catch (e) {
              if (stopped || abortController.signal.aborted) return
              stopped = true
              abortController.abort()
              controller.enqueue(`${JSON.stringify({ error: `형세 분석 실패: ${e instanceof Error ? e.message : String(e)}` })}\n`)
              close()
              return
            }
          }
        }

        await Promise.all(Array.from({ length: Math.min(REVIEW_CONCURRENCY, total) }, worker))
        if (!stopped) close()
      }

      if (req.signal.aborted) stop()
      else void run()
    },
    cancel() {
      stopStream?.()
    },
  })

  return new Response(stream, {
    headers: {
      'Content-Type': 'application/x-ndjson; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  })
}
