import type { ApiError, BoardMove, BoardSize, ReviewPosition, ReviewRequest } from '@hansu/shared'
import { readJson } from './katagoApi'

function handleLine(line: string, onPosition: (p: ReviewPosition) => void) {
  const parsed = JSON.parse(line) as ReviewPosition | Partial<ApiError>
  if ('error' in parsed && typeof parsed.error === 'string') {
    throw new Error(parsed.error || '분석 중 오류가 발생했습니다')
  }
  onPosition(parsed as ReviewPosition)
}

export async function streamReview(
  boardSize: BoardSize,
  moves: BoardMove[],
  onPosition: (p: ReviewPosition) => void,
  signal: AbortSignal,
): Promise<void> {
  const req: ReviewRequest = { boardSize, moves }
  const res = await fetch('/api/review', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
    signal,
  })

  if (!res.ok) {
    await readJson<never>(res)
    return
  }

  if (!res.body) {
    throw new Error('응답 본문을 읽을 수 없습니다')
  }

  const reader = res.body.getReader()
  const decoder = new TextDecoder()
  let buffer = ''
  let finished = false

  try {
    while (true) {
      const { value, done } = await reader.read()
      if (done) break
      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() ?? ''
      for (const line of lines) {
        const trimmed = line.trim()
        if (trimmed) handleLine(trimmed, onPosition)
      }
    }
    buffer += decoder.decode()
    const rest = buffer.trim()
    if (rest) handleLine(rest, onPosition)
    finished = true
  } catch (err) {
    if (!finished) {
      await reader.cancel().catch(() => {})
    }
    throw err
  } finally {
    reader.releaseLock()
  }
}
