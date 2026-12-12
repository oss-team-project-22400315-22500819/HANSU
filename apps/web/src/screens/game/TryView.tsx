import FaceStone from '../../components/ui/FaceStone'
import TopBar from '../../components/ui/TopBar'
import ui from '../../components/ui/ui.module.css'
import type { GameState } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import BoardStage from './BoardStage'
import styles from '../GameScreen.module.css'

export default function TryView({ state }: { state: GameState }) {
  const { dispatch } = useGameContext()
  const exitTry = () => dispatch({ type: 'EXIT_TRY' })

  return (
    <>
      <TopBar title="놓아보기" onBack={exitTry} backLabel="놓아보기 끝내기" />

      <BoardStage>
        <div className={`${ui.card} ${ui.cardGood}`}>
          <FaceStone mood="thinking" size={40} />
          <div>
            <p className={ui.cardTitle}>자유롭게 놓아 보세요</p>
            <p className={ui.cardText}>원래 대국은 그대로 남아 있어요</p>
          </div>
        </div>
      </BoardStage>

      <div className={`${styles.actions} ${styles.tryActions}`}>
        <button
          type="button"
          className={`${ui.btn} ${ui.btnSm} ${ui.btnPaper}`}
          disabled={state.history.length === 0}
          onClick={() => dispatch({ type: 'UNDO' })}
        >
          한 수 취소
        </button>
        <button type="button" className={`${ui.btn} ${ui.btnSm} ${ui.btnInk}`} onClick={exitTry}>
          원래대로
        </button>
      </div>
    </>
  )
}
