export const DEFAULT_KOMI = 6.5

export const BOARD_SIZES = [9, 13, 19] as const
export type BoardSize = (typeof BOARD_SIZES)[number]

export function isBoardSize(v: unknown): v is BoardSize {
  return BOARD_SIZES.includes(v as BoardSize)
}
