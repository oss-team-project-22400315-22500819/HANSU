import type { Player } from './board'

export interface HintArea {
  x0: number
  y0: number
  x1: number
  y1: number
}

export function hintAreaSize(size: number): number {
  return size <= 9 ? 3 : size <= 13 ? 4 : 5
}

export function hintArea(x: number, y: number, size: number): HintArea {
  const span = Math.min(hintAreaSize(size), size)
  const start = (c: number) => Math.min(Math.max(0, c - Math.floor((span - 1) / 2)), size - span)
  const x0 = start(x)
  const y0 = start(y)
  return { x0, y0, x1: x0 + span - 1, y1: y0 + span - 1 }
}

function third(c: number, size: number): 0 | 1 | 2 {
  const t = (c + 0.5) / size
  return t < 1 / 3 ? 0 : t > 2 / 3 ? 2 : 1
}

export function describeHintArea(x: number, y: number, size: number): string {
  const col = third(x, size)
  const row = third(y, size)
  const h = ['왼쪽', '가운데', '오른쪽'][col]
  const v = ['위', '가운데', '아래'][row]
  if (col === 1 && row === 1) return '가운데'
  if (col === 1) return `${v}쪽`
  if (row === 1) return `${h} 가운데`
  return `${h} ${v}`
}

function objectParticle(word: string): string {
  const last = word.charCodeAt(word.length - 1)
  if (last < 0xac00 || last > 0xd7a3) return '를'
  return (last - 0xac00) % 28 === 0 ? '를' : '을'
}

export function hintAreaTitle(x: number, y: number, size: number): string {
  const area = describeHintArea(x, y, size)
  return `${area}${objectParticle(area)} 살펴보세요`
}

export interface PositionReading {
  blackLead: number
  blackWinRate: number
  approximate?: boolean
}

export function describePosition(reading: PositionReading, playerColor: Player | null): string {
  const lead = Math.round(Math.abs(reading.blackLead) * 2) / 2
  const edge = reading.blackWinRate - 0.5
  let leader: Player | null = null
  if (lead >= 1) leader = reading.blackLead > 0 ? 1 : -1
  else if (Math.abs(edge) >= 0.1) leader = edge > 0 ? 1 : -1
  if (leader === null) return '비슷해요'
  const name = playerColor === null ? (leader === 1 ? '흑이' : '백이') : leader === playerColor ? '내가' : 'AI가'
  if (reading.approximate) return `${name} 앞서 보여요`
  if (lead < 1) return `${name} 조금 앞서요`
  return `${name} 약 ${lead}집 앞서요`
}
