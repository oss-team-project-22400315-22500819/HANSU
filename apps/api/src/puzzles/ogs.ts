import type { PuzzleNode, PuzzleResponse } from '@hansu/shared'
import type { CatalogEntry } from './catalog'
import { PUZZLE_COLLECTION } from './catalog'

type OgsPoint = { x: number; y: number }

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readCoordinateString(value: unknown, size: number): [number, number][] {
  if (typeof value !== 'string' || value.length % 2 !== 0) throw new Error('OGS 돌 좌표가 잘못되었습니다')
  const points: [number, number][] = []
  for (let i = 0; i < value.length; i += 2) {
    const x = value.charCodeAt(i) - 'a'.charCodeAt(0)
    const y = value.charCodeAt(i + 1) - 'a'.charCodeAt(0)
    if (x < 0 || y < 0 || x >= size || y >= size) throw new Error('OGS 돌 좌표가 판 밖입니다')
    points.push([x, y])
  }
  return points
}

function readNodeCoordinate(node: Record<string, unknown>, size: number): OgsPoint | null {
  if (!Number.isInteger(node.x) || !Number.isInteger(node.y)) throw new Error('OGS 수 좌표가 잘못되었습니다')
  const x = node.x as number
  const y = node.y as number
  if (x < 0 || y < 0) return null
  if (x >= size || y >= size) throw new Error('OGS 수 좌표가 판 밖입니다')
  return { x, y }
}

function convertNodes(value: unknown, size: number, points: OgsPoint[]): PuzzleNode[] {
  if (!Array.isArray(value)) return []
  const nodes: PuzzleNode[] = []
  for (const valueNode of value) {
    if (!isRecord(valueNode)) throw new Error('OGS 수 노드가 잘못되었습니다')
    const point = readNodeCoordinate(valueNode, size)
    if (!point) continue
    points.push(point)
    const result = valueNode.correct_answer === true
      ? 'correct'
      : valueNode.wrong_answer === true || !Array.isArray(valueNode.branches) || valueNode.branches.length === 0
        ? 'wrong'
        : undefined
    nodes.push({
      x: point.x,
      y: point.y,
      ...(result ? { result } : {}),
      children: result ? [] : convertNodes(valueNode.branches, size, points),
    })
  }
  return nodes
}

function expandRange(min: number, max: number, size: number): { start: number; length: number } {
  let start = Math.max(0, min - 1)
  let end = Math.min(size - 1, max + 1)
  if (start <= 2) start = 0
  if (end >= size - 3) end = size - 1

  while (end - start + 1 < 5) {
    if (start > 0) start--
    else if (end < size - 1) end++
    else break
    if (end - start + 1 >= 5) break
    if (end < size - 1) end++
    else if (start > 0) start--
  }
  return { start, length: end - start + 1 }
}

export function convertOgsPuzzle(raw: unknown, entry: CatalogEntry, number: number): PuzzleResponse {
  if (!isRecord(raw) || !isRecord(raw.puzzle)) throw new Error('OGS 문제 형식이 잘못되었습니다')
  const puzzle = raw.puzzle
  const width = puzzle.width
  const height = puzzle.height
  if (typeof width !== 'number' || typeof height !== 'number' || !Number.isInteger(width) || !Number.isInteger(height) || width !== height || width < 2 || width > 19) {
    throw new Error('OGS 판 크기가 잘못되었습니다')
  }
  const size = width as number
  if (!isRecord(puzzle.initial_state) || !isRecord(puzzle.move_tree)) throw new Error('OGS 문제 형식이 잘못되었습니다')

  const black = readCoordinateString(puzzle.initial_state.black, size)
  const white = readCoordinateString(puzzle.initial_state.white, size)
  const points: OgsPoint[] = [...black.map(([x, y]) => ({ x, y })), ...white.map(([x, y]) => ({ x, y }))]
  const tree = convertNodes(puzzle.move_tree.branches, size, points)
  const xs = points.map((point) => point.x)
  const ys = points.map((point) => point.y)
  const xView = expandRange(xs.length ? Math.min(...xs) : 0, xs.length ? Math.max(...xs) : size - 1, size)
  const yView = expandRange(ys.length ? Math.min(...ys) : 0, ys.length ? Math.max(...ys) : size - 1, size)

  return {
    id: entry.id,
    number,
    question: entry.question,
    toPlay: entry.toPlay,
    boardSize: size,
    black,
    white,
    tree,
    view: { x: xView.start, y: yView.start, width: xView.length, height: yView.length },
    source: {
      collection: isRecord(raw.collection) && typeof raw.collection.name === 'string' ? raw.collection.name : PUZZLE_COLLECTION,
      author: isRecord(raw.owner) && typeof raw.owner.username === 'string' ? raw.owner.username : 'OGS',
      url: `https://online-go.com/puzzle/${entry.id}`,
    },
  }
}

export async function fetchOgsPuzzle(id: number, fetchFn: typeof fetch = fetch): Promise<unknown> {
  const response = await fetchFn(`https://online-go.com/api/v1/puzzles/${id}`, {
    headers: { Accept: 'application/json' },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`OGS 응답 오류: ${response.status}`)
  return response.json()
}
