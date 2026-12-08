/**
 * 바둑판과 착수 규칙 (itsmygo에서 가져옴).
 * 판 좌표: board[y][x], y=0이 맨 위, x=0이 맨 왼쪽.
 */
import type { BoardMove } from './coords'

export type Stone = 0 | 1 | -1 // 0=빈 점, 1=흑, -1=백
export type Player = 1 | -1
export type Board = Stone[][]

export function getNeighbors(x: number, y: number, size: number): [number, number][] {
  const r: [number, number][] = []
  if (x > 0) r.push([x - 1, y])
  if (x < size - 1) r.push([x + 1, y])
  if (y > 0) r.push([x, y - 1])
  if (y < size - 1) r.push([x, y + 1])
  return r
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => [...row])
}

export function createEmptyBoard(size: number): Board {
  return Array.from({ length: size }, () => Array<Stone>(size).fill(0))
}

/** (x, y)가 속한 돌 무리와 그 활로(빈 이웃) */
export function findGroup(board: Board, x: number, y: number): { stones: Set<string>; liberties: Set<string> } {
  const size = board.length
  const color = board[y]![x]!
  if (color === 0) return { stones: new Set(), liberties: new Set() }

  const stones = new Set<string>()
  const liberties = new Set<string>()
  const stack: [number, number][] = [[x, y]]

  while (stack.length > 0) {
    const [cx, cy] = stack.pop()!
    const key = `${cx},${cy}`
    if (stones.has(key) || board[cy]![cx] !== color) continue
    stones.add(key)
    for (const [nx, ny] of getNeighbors(cx, cy, size)) {
      const cell = board[ny]![nx]
      if (cell === 0) liberties.add(`${nx},${ny}`)
      else if (cell === color) stack.push([nx, ny])
    }
  }
  return { stones, liberties }
}

function sameBoard(a: Board, b: Board): boolean {
  return a.every((row, y) => row.every((cell, x) => cell === b[y]![x]))
}

/**
 * 돌을 놓는다. 둘 수 없으면 null.
 * @param prevBoard 직전 수를 두기 전의 판 (패 판정용). 없으면 패를 검사하지 않는다
 */
export function placeStone(
  board: Board,
  x: number,
  y: number,
  player: Player,
  prevBoard: Board | null,
): { board: Board; captured: number } | null {
  const size = board.length
  if (board[y]![x] !== 0) return null

  const next = cloneBoard(board)
  next[y]![x] = player

  // 활로가 없어진 상대 돌을 따낸다
  let captured = 0
  for (const [nx, ny] of getNeighbors(x, y, size)) {
    if (next[ny]![nx] !== -player) continue
    const group = findGroup(next, nx, ny)
    if (group.liberties.size > 0) continue
    captured += group.stones.size
    for (const key of group.stones) {
      const [sx, sy] = key.split(',').map(Number) as [number, number]
      next[sy]![sx] = 0
    }
  }

  // 자살수: 따낸 돌 없이 내 무리의 활로가 0
  if (captured === 0 && findGroup(next, x, y).liberties.size === 0) return null

  // 패: 직전 수를 두기 전과 같은 판이 되면 안 됨
  if (prevBoard && sameBoard(next, prevBoard)) return null

  return { board: next, captured }
}

/** 둘 수 없는 수가 있으면 그 index를 돌려준다 */
export function replayMoves(
  moves: readonly BoardMove[],
  size: number,
): { ok: true; board: Board } | { ok: false; index: number } {
  let board = createEmptyBoard(size)
  let prev: Board | null = null
  for (const [index, m] of moves.entries()) {
    if (m.pass) {
      prev = board
      continue
    }
    const result = placeStone(board, m.x, m.y, m.player, prev)
    if (!result) return { ok: false, index }
    prev = board
    board = result.board
  }
  return { ok: true, board }
}
