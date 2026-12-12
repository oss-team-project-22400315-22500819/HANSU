import { useCallback, useEffect, useRef, useState } from 'react'
import {
  createEmptyBoard,
  findPuzzleMove,
  leadsToCorrect,
  placeStone,
  type Board,
  type Player,
  type PuzzleNode,
  type PuzzleResponse,
  type PuzzleSummary,
} from '@hansu/shared'
import ui from '../components/ui/ui.module.css'
import TopBar from '../components/ui/TopBar'
import FaceStone from '../components/ui/FaceStone'
import { fetchPuzzle, fetchPuzzleList } from '../services/puzzleApi'
import PuzzleBoard from './puzzle/PuzzleBoard'
import styles from './PuzzleScreen.module.css'

type Phase = 'loading' | 'error' | 'solving' | 'opponent' | 'correct' | 'wrong'

interface LastMove {
  x: number
  y: number
  player: Player
}

interface PuzzleScreenProps {
  onBack: () => void
}

const SOLVED_KEY = 'hansu.puzzles.solved'

function readSolvedIds(): number[] {
  try {
    const raw = localStorage.getItem(SOLVED_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter((id): id is number => typeof id === 'number' && Number.isInteger(id))
  } catch {
    return []
  }
}

function writeSolvedIds(ids: number[]): boolean {
  try {
    localStorage.setItem(SOLVED_KEY, JSON.stringify(ids))
    return true
  } catch {
    return false
  }
}

function buildInitialBoard(puzzle: PuzzleResponse): Board {
  const next = createEmptyBoard(puzzle.boardSize)
  for (const [x, y] of puzzle.black) {
    if (next[y]?.[x] !== undefined) next[y][x] = 1
  }
  for (const [x, y] of puzzle.white) {
    if (next[y]?.[x] !== undefined) next[y][x] = -1
  }
  return next
}

async function fetchFirstUnsolved() {
  const { puzzles } = await fetchPuzzleList()
  if (puzzles.length === 0) throw new Error('문제가 없습니다')
  const solved = new Set(readSolvedIds())
  const firstUnsolved = puzzles.findIndex((p) => !solved.has(p.id))
  const startIndex = firstUnsolved === -1 ? 0 : firstUnsolved
  const data = await fetchPuzzle(puzzles[startIndex].id)
  return { puzzles, startIndex, data }
}

export default function PuzzleScreen({ onBack }: PuzzleScreenProps) {
  const [list, setList] = useState<PuzzleSummary[]>([])
  const [index, setIndex] = useState(0)
  const [puzzle, setPuzzle] = useState<PuzzleResponse | null>(null)
  const [board, setBoard] = useState<Board>([])
  const [candidates, setCandidates] = useState<PuzzleNode[]>([])
  const [phase, setPhase] = useState<Phase>('loading')
  const [lastMove, setLastMove] = useState<LastMove | null>(null)
  const [myMove, setMyMove] = useState<{ x: number; y: number } | null>(null)
  const [hint, setHint] = useState<{ x: number; y: number } | null>(null)
  const [answer, setAnswer] = useState<{ x: number; y: number } | null>(null)
  const [prevBoard, setPrevBoard] = useState<Board | null>(null)
  const [revealed, setRevealed] = useState(false)
  const [solvedIds, setSolvedIds] = useState<number[]>(readSolvedIds)

  const timerRef = useRef<number | null>(null)
  const requestIdRef = useRef(0)

  const clearOpponentTimer = useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const applyPuzzle = useCallback((data: PuzzleResponse) => {
    setPuzzle(data)
    setBoard(buildInitialBoard(data))
    setCandidates(data.tree)
    setPhase('solving')
    setLastMove(null)
    setMyMove(null)
    setHint(null)
    setAnswer(null)
    setPrevBoard(null)
    setRevealed(false)
  }, [])

  const markSolved = useCallback((id: number) => {
    if (revealed) return
    setSolvedIds((prev) => {
      if (prev.includes(id)) return prev
      const next = [...prev, id]
      writeSolvedIds(next)
      return next
    })
  }, [revealed])

  const openPuzzleAt = useCallback(
    async (puzzles: PuzzleSummary[], targetIndex: number) => {
      const target = puzzles[targetIndex]
      if (!target) {
        setPhase('error')
        return
      }
      clearOpponentTimer()
      const reqId = ++requestIdRef.current
      setIndex(targetIndex)
      setPuzzle(null)
      setPhase('loading')
      try {
        const data = await fetchPuzzle(target.id)
        if (requestIdRef.current !== reqId) return
        applyPuzzle(data)
      } catch {
        if (requestIdRef.current !== reqId) return
        setPhase('error')
      }
    },
    [applyPuzzle, clearOpponentTimer],
  )

  const loadInitial = useCallback(async () => {
    clearOpponentTimer()
    const reqId = ++requestIdRef.current
    try {
      const { puzzles, startIndex, data } = await fetchFirstUnsolved()
      if (requestIdRef.current !== reqId) return
      setList(puzzles)
      setIndex(startIndex)
      applyPuzzle(data)
    } catch {
      if (requestIdRef.current !== reqId) return
      setPhase('error')
    }
  }, [applyPuzzle, clearOpponentTimer])

  useEffect(() => {
    const reqId = ++requestIdRef.current
    fetchFirstUnsolved()
      .then(({ puzzles, startIndex, data }) => {
        if (requestIdRef.current !== reqId) return
        setList(puzzles)
        setIndex(startIndex)
        applyPuzzle(data)
      })
      .catch(() => {
        if (requestIdRef.current === reqId) setPhase('error')
      })
    return () => {
      requestIdRef.current += 1
      clearOpponentTimer()
    }
  }, [applyPuzzle, clearOpponentTimer])

  const handlePlay = (x: number, y: number) => {
    if (!puzzle || phase !== 'solving') return
    const placed = placeStone(board, x, y, puzzle.toPlay, prevBoard)
    if (!placed) return

    setPrevBoard(board)
    setBoard(placed.board)
    setLastMove({ x, y, player: puzzle.toPlay })
    setMyMove({ x, y })
    setHint(null)
    setAnswer(null)

    const node = findPuzzleMove(candidates, x, y)
    if (!node) {
      setPhase('wrong')
      return
    }
    if (node.result) {
      setPhase(node.result)
      if (node.result === 'correct') markSolved(puzzle.id)
      return
    }

    setPhase('opponent')
    clearOpponentTimer()
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      const reply = node.children[0]
      if (!reply) {
        setPhase('correct')
        markSolved(puzzle.id)
        return
      }

      const oppPlayer: Player = puzzle.toPlay === 1 ? -1 : 1
      const oppPlaced =
        placeStone(placed.board, reply.x, reply.y, oppPlayer, board) ??
        placeStone(placed.board, reply.x, reply.y, oppPlayer, null)

      if (oppPlaced) {
        setPrevBoard(placed.board)
        setBoard(oppPlaced.board)
        setLastMove({ x: reply.x, y: reply.y, player: oppPlayer })
      }

      if (reply.result) {
        setPhase(reply.result)
        if (reply.result === 'correct') markSolved(puzzle.id)
        return
      }

      setCandidates(reply.children)
      setPhase('solving')
    }, 450)
  }

  const handleHint = () => {
    if (phase !== 'solving' || hint !== null) return
    const match = candidates.find(leadsToCorrect)
    if (match) {
      setHint({ x: match.x, y: match.y })
    }
  }

  const handleRetryPuzzle = () => {
    if (!puzzle) return
    clearOpponentTimer()
    applyPuzzle(puzzle)
  }

  const handleShowAnswer = () => {
    if (!puzzle) return
    clearOpponentTimer()
    applyPuzzle(puzzle)
    const firstAnswer = puzzle.tree.find(leadsToCorrect)
    if (firstAnswer) {
      setAnswer({ x: firstAnswer.x, y: firstAnswer.y })
    }
    setRevealed(true)
  }

  const handleNextPuzzle = () => {
    if (list.length === 0) return
    const nextIndex = index >= list.length - 1 ? 0 : index + 1
    void openPuzzleAt(list, nextIndex)
  }

  const handleRetryLoad = () => {
    if (list.length === 0) {
      setPhase('loading')
      void loadInitial()
      return
    }
    void openPuzzleAt(list, index)
  }

  const solvedSet = new Set(solvedIds)
  const solvedCount = list.filter((item) => solvedSet.has(item.id)).length
  const progressWidth = list.length > 0 ? `${(solvedCount / list.length) * 100}%` : '0%'
  const playerColor = puzzle?.toPlay === -1 ? 'white' : 'black'
  const questionMood =
    phase === 'correct' ? 'happy' : phase === 'wrong' ? 'sad' : 'thinking'
  const boardMood =
    phase === 'correct' ? 'correct' : phase === 'wrong' ? 'wrong' : null

  return (
    <div className={ui.screen}>
      <div className={styles.topGroup}>
        <TopBar
          title="사활 문제"
          onBack={onBack}
          backLabel="시작 화면으로 돌아가기"
          right={
            list.length > 0 ? (
              <span className={styles.counter}>
                {index + 1}/{list.length}
              </span>
            ) : null
          }
        />
        <div className={ui.progress}>
          <div
            className={ui.progressFill}
            style={{ width: progressWidth }}
          />
        </div>
      </div>

      {phase === 'loading' && (
        <>
          <div
            className={`${ui.boardFrame} ${styles.board}`}
            aria-hidden="true"
          />
          <div className={`${ui.card} ${styles.feedbackCard}`}>
            <FaceStone mood="thinking" color="black" size={52} />
            <div className={styles.feedbackBody}>
              <p className={ui.cardTitle}>문제를 불러오는 중이에요</p>
            </div>
          </div>
        </>
      )}

      {phase === 'error' && (
        <>
          <div className={`${ui.card} ${ui.cardBad} ${styles.feedbackCard}`}>
            <FaceStone mood="sad" color="black" size={52} />
            <div className={styles.feedbackBody}>
              <p className={styles.badTitle}>문제를 불러오지 못했어요</p>
              <p className={styles.badText}>서버가 켜져 있는지 확인해 주세요</p>
            </div>
          </div>
          <div className={ui.spacer} />
          <button
            type="button"
            className={`${ui.btn} ${ui.btnSm} ${ui.btnInk} ${styles.fullBtn}`}
            onClick={handleRetryLoad}
          >
            다시 불러오기
          </button>
        </>
      )}

      {puzzle && phase !== 'loading' && phase !== 'error' && (
        <>
          <div className={styles.questionRow}>
            <FaceStone
              mood={questionMood}
              color={playerColor}
              size={44}
            />
            <h2 className={styles.question}>{puzzle.question}</h2>
          </div>

          <PuzzleBoard
            board={board}
            view={puzzle.view}
            boardSize={puzzle.boardSize}
            lastMove={lastMove}
            resultMove={myMove}
            mood={boardMood}
            hintArea={hint}
            answer={answer}
            interactive={phase === 'solving'}
            onPlay={handlePlay}
          />

          <a
            className={styles.sourceLink}
            href={puzzle.source.url}
            target="_blank"
            rel="noreferrer"
          >
            문제 출처: OGS · {puzzle.source.collection} ({puzzle.source.author})
          </a>

          {phase === 'correct' && (
            <div className={`${ui.card} ${ui.cardGood} ${styles.feedbackCard}`}>
              <FaceStone mood="love" color={playerColor} size={52} />
              <div className={styles.feedbackBody}>
                <p className={styles.goodTitle}>정답이에요!</p>
                <p className={styles.goodText}>잘 찾았어요</p>
              </div>
            </div>
          )}

          {phase === 'wrong' && (
            <div className={`${ui.card} ${ui.cardBad} ${styles.feedbackCard}`}>
              <FaceStone mood="sad" color={playerColor} size={52} />
              <div className={styles.feedbackBody}>
                <p className={styles.badTitle}>아쉬워요</p>
                <p className={styles.badText}>다른 곳을 찾아 보세요</p>
              </div>
            </div>
          )}

          <div className={ui.spacer} />

          {phase === 'solving' && (
            <button
              type="button"
              disabled={hint !== null}
              className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper} ${styles.hintBtn}`}
              onClick={handleHint}
            >
              힌트 보기
            </button>
          )}

          {phase === 'opponent' && (
            <button
              type="button"
              disabled
              className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper} ${styles.fullBtn}`}
            >
              상대가 두는 중…
            </button>
          )}

          {phase === 'correct' && (
            <button
              type="button"
              className={`${ui.btn} ${ui.btnSm} ${ui.btnInk} ${styles.fullBtn}`}
              onClick={handleNextPuzzle}
            >
              {index >= list.length - 1 ? '처음 문제로 가기' : '다음 문제 풀기'}
            </button>
          )}

          {phase === 'wrong' && (
            <div className={styles.wrongActions}>
              <button
                type="button"
                className={`${ui.btn} ${ui.btnSm} ${ui.btnInk} ${styles.retryBtn}`}
                onClick={handleRetryPuzzle}
              >
                다시 풀기
              </button>
              <button
                type="button"
                className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper} ${styles.answerBtn}`}
                onClick={handleShowAnswer}
              >
                정답 수 보기
              </button>
            </div>
          )}
        </>
      )}
    </div>
  )
}
