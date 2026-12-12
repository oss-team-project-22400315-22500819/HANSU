import { useState, useCallback } from 'react'
import type { GameRecord } from '../game/types'
import { loadRecords, deleteRecord } from '../services/gameRecords'
import ui from '../components/ui/ui.module.css'
import TopBar from '../components/ui/TopBar'
import FaceStone from '../components/ui/FaceStone'
import styles from './RecordsScreen.module.css'

/** Turns SGF-style results (B+0.5, W+Resign) into Korean; anything else is shown as is. */
function describeResult(result: string): { text: string; blackWon: boolean } {
  const match = /^([BW])\+(.+)$/.exec(result)
  if (!match) return { text: result, blackWon: result.startsWith('흑') }
  const blackWon = match[1] === 'B'
  const side = blackWon ? '흑' : '백'
  const margin = match[2]
  const text = /^r/i.test(margin) ? `${side} 기권승` : `${side} ${margin}집 승`
  return { text, blackWon }
}

interface RecordsScreenProps {
  onBack: () => void
  onOpen: (record: GameRecord) => void
}

export default function RecordsScreen({ onBack, onOpen }: RecordsScreenProps) {
  const [records, setRecords] = useState<GameRecord[]>(() => loadRecords())

  const handleDelete = useCallback((id: string) => {
    deleteRecord(id)
    setRecords(loadRecords())
  }, [])

  return (
    <div className={ui.screen}>
      <TopBar
        title="지난 대국"
        onBack={onBack}
        backLabel="시작 화면으로 돌아가기"
      />

      {records.length === 0 ? (
        <div className={styles.empty}>
          <FaceStone mood="thinking" size={64} />
          <p className={styles.emptyText}>아직 저장된 대국이 없어요</p>
        </div>
      ) : (
        <div className={styles.list}>
          {records.map((rec) => {
            const { text: resultText, blackWon } = describeResult(rec.result)
            return (
              <div key={rec.id} className={`${ui.card} ${styles.item}`}>
                <button
                  type="button"
                  className={styles.openBtn}
                  onClick={() => onOpen(rec)}
                  aria-label={`${rec.date} ${rec.size}줄 대국 열기`}
                >
                  <FaceStone
                    size={36}
                    color={blackWon ? 'black' : 'white'}
                    mood={blackWon ? 'happy' : 'basic'}
                  />
                  <span className={styles.info}>
                    <span className={styles.title}>
                      {rec.size}줄 · {rec.date}
                    </span>
                    <span className={styles.meta}>
                      {resultText} · {rec.moves.length}수
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  className={`${ui.btnText} ${styles.delBtn}`}
                  onClick={() => handleDelete(rec.id)}
                  aria-label={`${rec.date} 대국 삭제`}
                >
                  삭제
                </button>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
