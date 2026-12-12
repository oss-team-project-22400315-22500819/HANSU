import type { PuzzleListResponse, PuzzleResponse } from '@hansu/shared'
import { readJson } from './katagoApi'

export async function fetchPuzzleList(): Promise<PuzzleListResponse> {
  const res = await fetch('/api/puzzles')
  return readJson<PuzzleListResponse>(res)
}

export async function fetchPuzzle(id: number): Promise<PuzzleResponse> {
  const res = await fetch(`/api/puzzles/${id}`)
  return readJson<PuzzleResponse>(res)
}
