import FaceStone from '../../components/ui/FaceStone'
import TopBar, { ChevronLeft, ChevronRight, MoreDots } from '../../components/ui/TopBar'
import ui from '../../components/ui/ui.module.css'
import type { GameState } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import BoardStage from './BoardStage'
import styles from '../GameScreen.module.css'

interface ReviewViewProps {
  state: GameState
  onBack: () => void
  onOpenMenu: () => void
}

export default function ReviewView({ state, onBack, onOpenMenu }: ReviewViewProps) {
  const { dispatch } = useGameContext()
  const total = state.moves.length
  const progress = (state.reviewIndex / Math.max(1, total)) * 100

  return (
    <>
      <TopBar
        title="복기"
        onBack={onBack}
        backLabel="복기 끝내기"
        right={
          <button type="button" className={ui.iconBtn} onClick={onOpenMenu} aria-label="복기 메뉴">
            <MoreDots />
          </button>
        }
      />

      <div className={styles.reviewProgress}>
        <div className={styles.progressHeader}>
          <strong>{state.reviewIndex}수</strong>
          <span className={styles.muted}>{total}수 중</span>
        </div>
        <div className={ui.progress}>
          <div className={ui.progressFill} style={{ width: `${progress}%` }} />
        </div>
      </div>

      <BoardStage>
        <div className={`${ui.card} ${ui.cardBad}`}>
          <FaceStone mood="surprised" size={44} />
          <div>
            <p className={`${ui.cardTitle} ${styles.danger}`}>수마다 분석은 곧 열려요</p>
            <p className={ui.cardText}>실수한 수와 더 좋은 자리를 알려 드릴게요</p>
          </div>
        </div>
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
        {/* Placeholder until per-move analysis exists */}
        <button type="button" className={`${ui.btn} ${ui.btnSm} ${ui.btnBamboo}`}>
          다음 실수 보기
        </button>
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
