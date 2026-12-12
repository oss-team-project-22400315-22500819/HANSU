import { error, json } from '../http'
import type { AppDeps } from '../app'

const NOT_READY = '문제 서비스가 준비되지 않았습니다'

export function handlePuzzleList(deps: AppDeps): Response {
  if (!deps.puzzles) return error(NOT_READY, 503)
  return json({ puzzles: deps.puzzles.list() })
}

export async function handlePuzzle(id: number, deps: AppDeps): Promise<Response> {
  if (!deps.puzzles) return error(NOT_READY, 503)
  try {
    const puzzle = await deps.puzzles.get(id)
    if (!puzzle) return error('없는 문제입니다', 404)
    return json(puzzle)
  } catch (cause) {
    console.error('OGS 문제 가져오기 실패:', cause)
    return error('OGS에서 문제를 가져오지 못했습니다', 502)
  }
}
