import { nextMistake, type MoveReview } from '@hansu/shared'
import type { BoardHint } from '../../components/board/GoBoard'
import FaceStone from '../../components/ui/FaceStone'
import TopBar, { ChevronLeft, ChevronRight, MoreDots } from '../../components/ui/TopBar'
import ui from '../../components/ui/ui.module.css'
import type { GameState, Player } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import type { ReviewAnalysis } from '../../hooks/useReviewAnalysis'
import BoardStage from './BoardStage'
import styles from '../GameScreen.module.css'

interface ReviewViewProps {
  state: GameState
  analysis: ReviewAnalysis
  playerColor: Player | null
  onBack: () => void
  onOpenMenu: () => void
}

function moveOwner(player: Player, playerColor: Player | null): string {
  if (playerColor === null) return player === 1 ? '흑' : '백'
  return player === playerColor ? '나' : 'AI'
}

function lossText(review: MoveReview): string {
  if (review.winRateLoss >= 0.01) {
    return `승률 -${Math.round(review.winRateLoss * 100)}%`
  }
  return `약 ${Math.round(review.leadLoss * 2) / 2}집 손해`
}

function betterSuffix(review: MoveReview): string {
  if (!review.better) return ''
  return review.better.pass ? ' · 패스가 더 좋았어요' : ' · 초록 자리가 더 좋았어요'
}

function ReviewCard({
  reviewIndex,
  moveIndex,
  review,
  analysis,
  playerColor,
}: {
  reviewIndex: number
  moveIndex: number
  review: MoveReview | undefined
  analysis: ReviewAnalysis
  playerColor: Player | null
}) {
  if (reviewIndex === 0) {
    return (
      <div className={ui.card}>
        <FaceStone mood="basic" size={44} />
        <div>
          <p className={ui.cardTitle}>처음 판이에요</p>
          <p className={ui.cardText}>앞으로 넘기며 수마다 평가를 볼 수 있어요</p>
        </div>
      </div>
    )
  }

  if (analysis.status === 'error') {
    return (
      <div className={`${ui.card} ${ui.cardBad}`}>
        <FaceStone mood="sad" size={44} />
        <div>
          <p className={`${ui.cardTitle} ${styles.danger}`}>분석하지 못했어요</p>
          <p className={ui.cardText}>KataGo 서버가 켜져 있는지 확인해 주세요</p>
        </div>
      </div>
    )
  }

  if (!review) {
    return (
      <div className={ui.card}>
        <FaceStone mood="thinking" size={44} />
        <div>
          <p className={ui.cardTitle}>분석하는 중이에요</p>
          <p className={ui.cardText}>
            {analysis.done}/{analysis.total}
          </p>
        </div>
      </div>
    )
  }

  const owner = moveOwner(review.player, playerColor)
  const moveLabel = `${moveIndex + 1}수`

  if (review.kind === 'good') {
    return (
      <div className={`${ui.card} ${ui.cardGood}`}>
        <FaceStone mood="happy" size={44} />
        <div>
          <p className={ui.cardTitle}>{moveLabel} · 좋은 수예요</p>
          <p className={ui.cardText}>{owner} · 큰 손해 없이 잘 두었어요</p>
        </div>
      </div>
    )
  }

  if (review.kind === 'inaccuracy') {
    return (
      <div className={ui.card}>
        <FaceStone mood="thinking" size={44} />
        <div>
          <p className={ui.cardTitle}>{moveLabel} · 아쉬운 수예요</p>
          <p className={ui.cardText}>
            {owner} · {lossText(review)}
            {betterSuffix(review)}
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className={`${ui.card} ${ui.cardBad}`}>
      <FaceStone mood="surprised" size={44} />
      <div>
        <p className={`${ui.cardTitle} ${styles.danger}`}>{moveLabel} · 실수예요</p>
        <p className={ui.cardText}>
          {owner} · {lossText(review)}
          {betterSuffix(review)}
        </p>
      </div>
    </div>
  )
}

export default function ReviewView({
  state,
  analysis,
  playerColor,
  onBack,
  onOpenMenu,
}: ReviewViewProps) {
  const { dispatch } = useGameContext()
  const total = state.moves.length
  const progress = (state.reviewIndex / Math.max(1, total)) * 100
  const moveIndex = state.reviewIndex - 1
  const review = moveIndex >= 0 ? analysis.reviews.get(moveIndex) : undefined

  let boardHint: BoardHint | undefined
  if (
    state.reviewIndex > 0 &&
    analysis.status !== 'error' &&
    review?.better &&
    !review.better.pass
  ) {
    boardHint = { point: { x: review.better.x, y: review.better.y } }
  }

  const target = nextMistake(analysis.reviews, moveIndex, total, playerColor)

  function handleNextMistake() {
    if (target === null) return
    const steps = target + 1 - state.reviewIndex
    for (let i = 0; i < steps; i++) {
      dispatch({ type: 'REVIEW_NEXT' })
    }
  }

  let middleButton: React.ReactNode
  if (analysis.status === 'error') {
    middleButton = (
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
        onClick={analysis.retry}
      >
        다시 분석하기
      </button>
    )
  } else if (target !== null) {
    middleButton = (
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
        onClick={handleNextMistake}
      >
        다음 실수 보기
      </button>
    )
  } else if (analysis.status === 'done') {
    middleButton = (
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
        disabled
      >
        다음 실수 없음
      </button>
    )
  } else {
    middleButton = (
      <button
        type="button"
        className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}
        disabled
      >
        분석하는 중…
      </button>
    )
  }

  return (
    <>
      <TopBar
        title="복기"
        onBack={onBack}
        backLabel="복기 끝내기"
        right={
          <button
            type="button"
            className={ui.iconBtn}
            onClick={onOpenMenu}
            aria-label="복기 메뉴"
          >
            <MoreDots />
          </button>
        }
      />

      <div className={styles.reviewProgress}>
        <div className={styles.progressHeader}>
          <strong>{state.reviewIndex}수</strong>
          <span className={styles.muted}>
            {total}수 중
            {analysis.status === 'loading' && (
              <span className={styles.analysisProgress}>
                {' '}· 분석 {analysis.done}/{analysis.total}
              </span>
            )}
          </span>
        </div>
        <div className={ui.progress}>
          <div
            className={ui.progressFill}
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      <BoardStage hint={boardHint}>
        <ReviewCard
          reviewIndex={state.reviewIndex}
          moveIndex={moveIndex}
          review={review}
          analysis={analysis}
          playerColor={playerColor}
        />
      </BoardStage>

      <div className={styles.reviewActions}>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          aria-label="이전 수"
          disabled={state.reviewIndex <= 0}
          onClick={() => dispatch({ type: 'REVIEW_PREV' })}
        >
          <ChevronLeft />
        </button>
        {middleButton}
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          aria-label="다음 수"
          disabled={state.reviewIndex >= total}
          onClick={() => dispatch({ type: 'REVIEW_NEXT' })}
        >
          <ChevronRight />
        </button>
      </div>
    </>
  )
}
