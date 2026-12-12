import { useState, type CSSProperties, type KeyboardEvent } from 'react'
import type { Board, Player, PuzzleView } from '@hansu/shared'
import ui from '../../components/ui/ui.module.css'
import styles from '../PuzzleScreen.module.css'

const CELL = 40
const PAD = 20
const STONE_R = 17
const TARGET_R = 19
const HEART = 'M0 3 C0 -1 5 -2 6 2 C7 -2 12 -1 12 3 C12 7 6 10 6 12 C6 10 0 7 0 3 Z'

const DIRECTIONS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
}

interface PuzzleBoardProps {
  board: Board
  view: PuzzleView
  boardSize: number
  lastMove: { x: number; y: number; player: Player } | null
  resultMove: { x: number; y: number } | null
  mood: 'correct' | 'wrong' | null
  hintArea: { x: number; y: number } | null
  answer: { x: number; y: number } | null
  interactive: boolean
  onPlay: (x: number, y: number) => void
}

function getStarPoints(size: number): [number, number][] {
  if (size === 9) {
    return [
      [2, 2],
      [6, 2],
      [4, 4],
      [2, 6],
      [6, 6],
    ]
  }
  if (size === 13) {
    return [
      [3, 3],
      [9, 3],
      [6, 6],
      [3, 9],
      [9, 9],
    ]
  }
  if (size === 19) {
    return [
      [3, 3],
      [9, 3],
      [15, 3],
      [3, 9],
      [9, 9],
      [15, 9],
      [3, 15],
      [9, 15],
      [15, 15],
    ]
  }
  return []
}

function isInView(x: number, y: number, view: PuzzleView): boolean {
  return (
    x >= view.x &&
    x < view.x + view.width &&
    y >= view.y &&
    y < view.y + view.height
  )
}

export default function PuzzleBoard({
  board,
  view,
  boardSize,
  lastMove,
  resultMove,
  mood,
  hintArea,
  answer,
  interactive,
  onPlay,
}: PuzzleBoardProps) {
  const [focus, setFocus] = useState<[number, number]>([
    view.x + Math.floor(view.width / 2),
    view.y + Math.floor(view.height / 2),
  ])
  const [showFocusRing, setShowFocusRing] = useState(false)

  const activeFocus: [number, number] = isInView(focus[0], focus[1], view)
    ? focus
    : [view.x + Math.floor(view.width / 2), view.y + Math.floor(view.height / 2)]

  const svgWidth = (view.width - 1) * CELL + PAD * 2
  const svgHeight = (view.height - 1) * CELL + PAD * 2
  const toPx = (gx: number) => PAD + (gx - view.x) * CELL
  const toPy = (gy: number) => PAD + (gy - view.y) * CELL

  const atTop = view.y === 0
  const atBottom = view.y + view.height - 1 === boardSize - 1
  const atLeft = view.x === 0
  const atRight = view.x + view.width - 1 === boardSize - 1

  const stars = getStarPoints(boardSize).filter(([sx, sy]) => isInView(sx, sy, view))

  const hintBox = hintArea
    ? {
        minX: Math.max(view.x, hintArea.x - 1),
        maxX: Math.min(view.x + view.width - 1, hintArea.x + 1),
        minY: Math.max(view.y, hintArea.y - 1),
        maxY: Math.min(view.y + view.height - 1, hintArea.y + 1),
      }
    : null

  const boardLabel =
    mood === 'correct'
      ? '정답 자리에 둔 돌'
      : mood === 'wrong'
        ? '오답 자리에 둔 돌'
        : interactive
          ? '사활 문제 바둑판, 방향키로 위치 선택, Enter로 착수'
          : '사활 문제 바둑판'

  const handleKeyDown = (event: KeyboardEvent<SVGCircleElement>, gx: number, gy: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (board[gy]?.[gx] === 0) {
        setShowFocusRing(false)
        onPlay(gx, gy)
      }
      return
    }
    const dir = DIRECTIONS[event.key]
    if (!dir) return
    event.preventDefault()
    const nextX = Math.max(view.x, Math.min(view.x + view.width - 1, gx + dir[0]))
    const nextY = Math.max(view.y, Math.min(view.y + view.height - 1, gy + dir[1]))
    const targets = event.currentTarget.ownerSVGElement?.querySelectorAll<SVGCircleElement>(
      '[role="button"]',
    )
    const idx = (nextY - view.y) * view.width + (nextX - view.x)
    setShowFocusRing(true)
    targets?.[idx]?.focus()
  }

  const frameStyle = {
    '--board-ratio': String(svgWidth / svgHeight),
  } as CSSProperties

  return (
    <div className={`${ui.boardFrame} ${styles.board}`} style={frameStyle}>
      <svg
        className={styles.boardSvg}
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        role={interactive ? 'group' : 'img'}
        aria-label={boardLabel}
      >
        {Array.from({ length: view.width }, (_, i) => {
          const gx = view.x + i
          const x = toPx(gx)
          const isEdge = gx === 0 || gx === boardSize - 1
          return (
            <line
              key={`v-${gx}`}
              x1={x}
              y1={atTop ? PAD : 0}
              x2={x}
              y2={atBottom ? svgHeight - PAD : svgHeight}
              stroke="#8a6a42"
              strokeWidth={isEdge ? 2 : 1.2}
              strokeLinecap={isEdge ? 'square' : 'butt'}
            />
          )
        })}

        {Array.from({ length: view.height }, (_, i) => {
          const gy = view.y + i
          const y = toPy(gy)
          const isEdge = gy === 0 || gy === boardSize - 1
          return (
            <line
              key={`h-${gy}`}
              x1={atLeft ? PAD : 0}
              y1={y}
              x2={atRight ? svgWidth - PAD : svgWidth}
              y2={y}
              stroke="#8a6a42"
              strokeWidth={isEdge ? 2 : 1.2}
              strokeLinecap={isEdge ? 'square' : 'butt'}
            />
          )
        })}

        {stars.map(([sx, sy]) => (
          <circle
            key={`star-${sx}-${sy}`}
            cx={toPx(sx)}
            cy={toPy(sy)}
            r="3"
            fill="#765b39"
          />
        ))}

        {hintBox && hintBox.minX <= hintBox.maxX && hintBox.minY <= hintBox.maxY && (
          <rect
            x={toPx(hintBox.minX) - PAD}
            y={toPy(hintBox.minY) - PAD}
            width={(hintBox.maxX - hintBox.minX + 1) * CELL}
            height={(hintBox.maxY - hintBox.minY + 1) * CELL}
            rx="8"
            fill="#9cc285"
            fillOpacity="0.32"
            stroke="#5b8c51"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        )}

        {Array.from({ length: view.height }, (_, rowIdx) => {
          const gy = view.y + rowIdx
          return Array.from({ length: view.width }, (_, colIdx) => {
            const gx = view.x + colIdx
            const stone = board[gy]?.[gx] ?? 0
            if (stone === 0) return null
            const sx = toPx(gx)
            const sy = toPy(gy)
            const isLast = lastMove !== null && lastMove.x === gx && lastMove.y === gy
            const isResult =
              mood !== null && resultMove !== null && resultMove.x === gx && resultMove.y === gy
            const faceColor = stone === 1 ? '#ffffff' : '#26292b'

            return (
              <g key={`s-${gx}-${gy}`}>
                {isResult && mood === 'correct' && (
                  <circle
                    cx={sx}
                    cy={sy}
                    r="22"
                    stroke="#3f6b3a"
                    strokeWidth="3"
                    fill="#9cc285"
                    fillOpacity="0.35"
                  />
                )}
                <circle
                  cx={sx}
                  cy={sy}
                  r={STONE_R}
                  fill={stone === 1 ? '#26292b' : '#fbfaf4'}
                  stroke={stone === 1 ? undefined : '#bdb9a8'}
                  strokeWidth={stone === 1 ? undefined : 1.2}
                />
                {isLast && !isResult && (
                  <circle
                    cx={sx}
                    cy={sy}
                    r="4"
                    fill={faceColor}
                    fillOpacity="0.85"
                  />
                )}
                {isResult && mood === 'correct' && (
                  <>
                    <path
                      transform={`translate(${sx - 7.5} ${sy - 4.5}) scale(0.55)`}
                      d={HEART}
                      fill="#f08a8a"
                    />
                    <path
                      transform={`translate(${sx + 1} ${sy - 4.5}) scale(0.55)`}
                      d={HEART}
                      fill="#f08a8a"
                    />
                    <path
                      d={`M${sx - 4} ${sy + 6} q4 3.5 8 0`}
                      stroke={faceColor}
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      fill="none"
                    />
                  </>
                )}
                {isResult && mood === 'wrong' && (
                  <>
                    <circle cx={sx - 5.5} cy={sy - 3} r="3.4" fill={faceColor} />
                    <circle cx={sx + 5.5} cy={sy - 3} r="3.4" fill={faceColor} />
                    <circle
                      cx={sx}
                      cy={sy + 6}
                      r="2.6"
                      stroke={faceColor}
                      strokeWidth="1.6"
                      fill="none"
                    />
                    <circle
                      cx={sx}
                      cy={sy}
                      r="21.5"
                      stroke="#e2893f"
                      strokeWidth="3"
                      fill="none"
                    />
                  </>
                )}
              </g>
            )
          })
        })}

        {answer && isInView(answer.x, answer.y, view) && (
          <circle
            cx={toPx(answer.x)}
            cy={toPy(answer.y)}
            r={TARGET_R}
            stroke="#3f6b3a"
            strokeWidth="3"
            fill="#9cc285"
            fillOpacity="0.28"
            pointerEvents="none"
          />
        )}

        {interactive &&
          Array.from({ length: view.height }, (_, rowIdx) => {
            const gy = view.y + rowIdx
            return Array.from({ length: view.width }, (_, colIdx) => {
              const gx = view.x + colIdx
              const stone = board[gy]?.[gx] ?? 0
              const isFocused = activeFocus[0] === gx && activeFocus[1] === gy
              return (
                <circle
                  key={`t-${gx}-${gy}`}
                  cx={toPx(gx)}
                  cy={toPy(gy)}
                  r={TARGET_R}
                  fill="transparent"
                  className={styles.pointTarget}
                  role="button"
                  tabIndex={isFocused ? 0 : -1}
                  aria-label={`가로 ${gx + 1} 세로 ${gy + 1}`}
                  aria-disabled={stone !== 0}
                  pointerEvents={stone === 0 ? 'all' : 'none'}
                  style={stone === 0 ? { cursor: 'pointer' } : undefined}
                  onPointerDown={() => setShowFocusRing(false)}
                  onClick={() => {
                    if (stone === 0) onPlay(gx, gy)
                  }}
                  onFocus={(event) => {
                    setFocus([gx, gy])
                    if (event.currentTarget.matches(':focus-visible')) {
                      setShowFocusRing(true)
                    }
                  }}
                  onBlur={() => setShowFocusRing(false)}
                  onKeyDown={(event) => handleKeyDown(event, gx, gy)}
                />
              )
            })
          })}

        {interactive && showFocusRing && (
          <circle
            cx={toPx(activeFocus[0])}
            cy={toPy(activeFocus[1])}
            r={TARGET_R}
            fill="none"
            stroke="#3f6b3a"
            strokeWidth="2.5"
            pointerEvents="none"
          />
        )}
      </svg>
    </div>
  )
}
