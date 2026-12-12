import type { PuzzleNode } from '../api/puzzle'

export function findPuzzleMove(nodes: readonly PuzzleNode[], x: number, y: number): PuzzleNode | null {
  return nodes.find((n) => n.x === x && n.y === y) ?? null
}

export function leadsToCorrect(node: PuzzleNode): boolean {
  if (node.result) return node.result === 'correct'
  return node.children.some(leadsToCorrect)
}
