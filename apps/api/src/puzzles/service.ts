import type { PuzzleResponse, PuzzleSummary } from '@hansu/shared'
import { PUZZLE_CATALOG } from './catalog'
import { convertOgsPuzzle, fetchOgsPuzzle } from './ogs'

export interface PuzzleService {
  list(): PuzzleSummary[]
  get(id: number): Promise<PuzzleResponse | null>
}

export function createPuzzleService(fetchFn: typeof fetch = fetch): PuzzleService {
  const cache = new Map<number, Promise<PuzzleResponse>>()

  return {
    list: () => PUZZLE_CATALOG.map((entry, index) => ({ id: entry.id, number: index + 1, question: entry.question, toPlay: entry.toPlay })),
    get: async (id) => {
      const index = PUZZLE_CATALOG.findIndex((entry) => entry.id === id)
      if (index < 0) return null
      const entry = PUZZLE_CATALOG[index]!
      let promise = cache.get(id)
      if (!promise) {
        promise = fetchOgsPuzzle(id, fetchFn).then((raw) => convertOgsPuzzle(raw, entry, index + 1))
        cache.set(id, promise)
      }
      try {
        return await promise
      } catch (error) {
        if (cache.get(id) === promise) cache.delete(id)
        throw error
      }
    },
  }
}
