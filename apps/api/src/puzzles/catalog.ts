import type { Player } from '@hansu/shared'

export const PUZZLE_COLLECTION = 'Exercises for Beginners'

export interface CatalogEntry {
  id: number
  question: string
  toPlay: Player
}

const BLACK_KILL = '흑 차례예요. 백을 잡아 보세요'
const WHITE_KILL = '백 차례예요. 흑을 잡아 보세요'
const BLACK_LIVE = '흑 차례예요. 흑 돌을 살려 보세요'
const WHITE_LIVE = '백 차례예요. 백 돌을 살려 보세요'

export const PUZZLE_CATALOG: readonly CatalogEntry[] = [
  { id: 2625, question: BLACK_KILL, toPlay: 1 },
  { id: 2635, question: BLACK_KILL, toPlay: 1 },
  { id: 2790, question: WHITE_KILL, toPlay: -1 },
  { id: 2917, question: BLACK_KILL, toPlay: 1 },
  { id: 2629, question: BLACK_LIVE, toPlay: 1 },
  { id: 2792, question: BLACK_KILL, toPlay: 1 },
  { id: 2631, question: WHITE_KILL, toPlay: -1 },
  { id: 2846, question: WHITE_KILL, toPlay: -1 },
  { id: 2854, question: WHITE_KILL, toPlay: -1 },
  { id: 2641, question: WHITE_LIVE, toPlay: -1 },
  { id: 2669, question: BLACK_KILL, toPlay: 1 },
  { id: 2754, question: BLACK_KILL, toPlay: 1 },
  { id: 2794, question: WHITE_KILL, toPlay: -1 },
  { id: 2648, question: BLACK_KILL, toPlay: 1 },
  { id: 2744, question: BLACK_LIVE, toPlay: 1 },
  { id: 2748, question: BLACK_KILL, toPlay: 1 },
  { id: 2627, question: '흑 차례예요. 패 없이 백을 잡아 보세요', toPlay: 1 },
  { id: 2650, question: WHITE_LIVE, toPlay: -1 },
  { id: 2746, question: '백 차례예요. 백 돌 아홉 개를 구해 보세요', toPlay: -1 },
  { id: 2808, question: '흑 차례예요. 흑 돌 여섯 개를 구해 보세요', toPlay: 1 },
]
