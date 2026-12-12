import type { Player } from '../go/board'

export interface PuzzleSummary {
  id: number
  number: number
  question: string
  toPlay: Player
}

export interface PuzzleSource {
  collection: string
  author: string
  url: string
}

export interface PuzzleListResponse {
  puzzles: PuzzleSummary[]
}

export interface PuzzleNode {
  x: number
  y: number
  result?: 'correct' | 'wrong'
  children: PuzzleNode[]
}

export interface PuzzleView {
  x: number
  y: number
  width: number
  height: number
}

export interface PuzzleResponse extends PuzzleSummary {
  boardSize: number
  black: [number, number][]
  white: [number, number][]
  tree: PuzzleNode[]
  view: PuzzleView
  source: PuzzleSource
}
