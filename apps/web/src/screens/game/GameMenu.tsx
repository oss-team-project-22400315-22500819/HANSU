import { useEffect, useRef } from 'react'
import type { GameState } from '../../game/types'
import { useGameContext } from '../../hooks/useGameContext'
import { useGamePersistence } from '../../hooks/useGamePersistence'
import ui from '../../components/ui/ui.module.css'
import styles from '../GameScreen.module.css'

interface GameMenuProps {
  state: GameState
  /** play: game in progress · review: stepping through moves · finished: game over, result closed */
  variant: 'play' | 'review' | 'finished'
  open: boolean
  onClose: () => void
  onOpenEval: () => void
}

/** Bottom sheet behind the ⋯ button; keeps rarely used actions off the main screen. */
export default function GameMenu({ state, variant, open, onClose, onOpenEval }: GameMenuProps) {
  const { dispatch } = useGameContext()
  const { saveSGF } = useGamePersistence(state)
  const ref = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (open) ref.current?.showModal()
    else ref.current?.close()
  }, [open])

  const act = (action: () => void) => {
    action()
    onClose()
  }

  const item = `${ui.btn} ${ui.btnSm} ${ui.btnPaper}`
  const noMoves = state.moves.length === 0
  const aiTurn =
    state.aiMode !== 'none' && state.aiMode.endsWith(state.currentPlayer === 1 ? 'black' : 'white')
  // Game actions only make sense on the human's own turn and outside counting.
  const playLocked = aiTurn || state.countingMode !== 'none'

  return (
    <dialog ref={ref} className={styles.menuDialog} onClose={onClose} aria-label="대국 메뉴">
      <div className={styles.menuList}>
        {variant === 'play' && (
          <>
            <button
              type="button"
              className={item}
              disabled={playLocked}
              onClick={() => act(() => dispatch({ type: 'PASS' }))}
            >
              패스하기
            </button>
            <button
              type="button"
              className={item}
              disabled={playLocked || state.moves.length < 2}
              onClick={() => act(() => dispatch({ type: 'REQUEST_COUNT' }))}
            >
              집 세기 요청
            </button>
          </>
        )}
        <button
          type="button"
          className={item}
          disabled={noMoves}
          onClick={() => act(onOpenEval)}
        >
          형세 판단 보기
        </button>
        {variant !== 'finished' && (
          <button
            type="button"
            className={item}
            disabled={noMoves || (variant === 'play' && playLocked)}
            onClick={() => act(() => dispatch({ type: 'ENTER_TRY' }))}
          >
            놓아보기
          </button>
        )}
        <button type="button" className={item} disabled={noMoves} onClick={() => act(saveSGF)}>
          기보 저장 (SGF)
        </button>
        {variant === 'play' && (
          <button
            type="button"
            className={`${item} ${styles.danger}`}
            disabled={playLocked}
            onClick={() => act(() => dispatch({ type: 'RESIGN' }))}
          >
            기권하기
          </button>
        )}
        <button type="button" className={`${ui.btnText} ${styles.closeMenu}`} onClick={onClose}>
          닫기
        </button>
      </div>
    </dialog>
  )
}
