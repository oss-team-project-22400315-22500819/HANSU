import type { GtpColor, GtpMove } from './types'

/**
 * GTP 좌표 변환.
 * GTP 열: A-H, J-T ('I' 없음). 행: 아래에서부터 1.
 * 내부 좌표: (x, y), y=0이 맨 위, x=0이 맨 왼쪽.
 */

export const GTP_COLUMNS = 'ABCDEFGHJKLMNOPQRST'

/** 내부 (x, y) → "D4" */
export function moveToGtp(x: number, y: number, size: number): string {
  return `${GTP_COLUMNS[x]}${size - y}`
}

/** "D4" → 내부 (x, y). 범위를 벗어나면 throw */
export function gtpToMove(coord: string, size: number): [number, number] {
  const x = GTP_COLUMNS.indexOf(coord.charAt(0))
  const y = size - parseInt(coord.substring(1), 10)
  if (x === -1 || x >= size || !(y >= 0 && y < size)) {
    throw new Error(`Invalid GTP coordinate: ${coord}`)
  }
  return [x, y]
}

/** 평면 인덱스(y*size+x, size*size는 패스) → "D4" | "pass". KataGo policy 배열용 */
export function indexToGtp(index: number, size: number): string {
  if (index === size * size) return 'pass'
  return moveToGtp(index % size, Math.floor(index / size), size)
}

/** 앱 내부 수 표현(흑=1, 백=-1). apps/web의 Move가 이 모양을 만족한다 */
export interface BoardMove {
  x: number
  y: number
  player: 1 | -1
  pass?: boolean
}

export function playerToGtp(player: 1 | -1): GtpColor {
  return player === 1 ? 'B' : 'W'
}

export function toGtpMoves(moves: readonly BoardMove[], size: number): GtpMove[] {
  return moves.map((m) => [playerToGtp(m.player), m.pass ? 'pass' : moveToGtp(m.x, m.y, size)])
}

export type MovePoint = { pass: true } | { pass: false; x: number; y: number }

export function gtpToPoint(coord: string, size: number): MovePoint {
  if (coord.toLowerCase() === 'pass') return { pass: true }
  const [x, y] = gtpToMove(coord, size)
  return { pass: false, x, y }
}
