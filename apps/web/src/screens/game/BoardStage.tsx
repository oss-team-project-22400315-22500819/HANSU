import GoBoard, { type BoardHint } from '../../components/board/GoBoard'
import ui from '../../components/ui/ui.module.css'
import { useGameContext } from '../../hooks/useGameContext'
import styles from '../GameScreen.module.css'

/** Square board that takes all remaining height, with an optional card right below it. */
export default function BoardStage({
  hint,
  children,
}: {
  hint?: BoardHint
  children?: React.ReactNode
}) {
  const { state } = useGameContext()

  return (
    <div className={styles.boardArea}>
      <div className={`${styles.boardViewport} ${state.size >= 19 ? styles.boardViewportWide : ''}`}>
        <div className={`${ui.boardFrame} ${styles.boardWrapper}`}>
          <GoBoard key={state.size} hint={hint} />
        </div>
      </div>
      {children}
    </div>
  )
}
