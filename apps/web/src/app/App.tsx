import { useState, useCallback } from 'react'
import type { GameRecord } from '../game/types'
import { GameProvider } from '../context/GameContext'
import StartScreen from '../screens/StartScreen'
import SetupScreen, { type AiLevel } from '../screens/SetupScreen'
import RecordsScreen from '../screens/RecordsScreen'
import PuzzleScreen from '../screens/PuzzleScreen'
import TutorialScreen from '../screens/TutorialScreen'
import GameScreen from '../screens/GameScreen'
import styles from './App.module.css'

type Screen = 'start' | 'setup' | 'game' | 'records' | 'puzzle' | 'tutorial'
type SetupMode = 'ai' | 'friend'
type AiMode = 'none' | 'black' | 'white' | 'katago-black' | 'katago-white'

const LEVEL_LABELS = ['입문', '초급', '중급', '고급'] as const

export default function App() {
  const [screen, setScreen] = useState<Screen>('start')
  const [setupMode, setSetupMode] = useState<SetupMode>('ai')
  const [gameConfig, setGameConfig] = useState<{
    size: 9 | 13 | 19
    komi: 6.5
    aiMode: AiMode
    playerColor: 1 | -1 | null
    level: AiLevel
  }>({
    size: 9,
    komi: 6.5,
    aiMode: 'none',
    playerColor: null,
    level: 2,
  })
  const [gameKey, setGameKey] = useState(0)
  const [pendingRecord, setPendingRecord] = useState<GameRecord | null>(null)
  const [isRecordGame, setIsRecordGame] = useState(false)
  const [recordPlayerColor, setRecordPlayerColor] = useState<1 | -1 | null>(null)

  const handleOpenSetup = useCallback((mode: SetupMode) => {
    setSetupMode(mode)
    setScreen('setup')
  }, [])

  const handleStartGame = useCallback(
    (cfg: { size: 9 | 13 | 19; level: AiLevel; playerColor: 1 | -1 | null }) => {
      let aiMode: AiMode = 'none'
      let playerColor: 1 | -1 | null = null

      if (setupMode === 'ai') {
        playerColor = cfg.playerColor ?? 1
        if (cfg.level === 1) {
          aiMode = playerColor === 1 ? 'white' : 'black'
        } else {
          aiMode = playerColor === 1 ? 'katago-white' : 'katago-black'
        }
      }

      setGameConfig({
        size: cfg.size,
        komi: 6.5,
        aiMode,
        playerColor,
        level: cfg.level,
      })
      setIsRecordGame(false)
      setPendingRecord(null)
      setScreen('game')
      setGameKey((k) => k + 1)
    },
    [setupMode],
  )

  const handleLoadRecord = useCallback((record: GameRecord) => {
    setIsRecordGame(true)
    setRecordPlayerColor(record.opponent === 'ai' ? (record.playerColor ?? null) : null)
    setPendingRecord(record)
    setScreen('game')
    setGameKey((k) => k + 1)
  }, [])

  const handleBackToStart = useCallback(() => {
    setScreen('start')
    setPendingRecord(null)
    setIsRecordGame(false)
  }, [])

  const handleRestart = useCallback(() => {
    setIsRecordGame(false)
    setPendingRecord(null)
    setGameKey((k) => k + 1)
  }, [])

  const gameTitle = isRecordGame
    ? '지난 대국'
    : gameConfig.aiMode === 'none'
      ? '친구 대국'
      : `AI 대국 · ${LEVEL_LABELS[gameConfig.level - 1]}`

  return (
    <div className={`${styles.container} ${screen === 'game' ? styles.containerWide : ''}`}>
      {screen === 'start' && (
        <StartScreen
          onPlayAi={() => handleOpenSetup('ai')}
          onPlayFriend={() => handleOpenSetup('friend')}
          onPuzzle={() => setScreen('puzzle')}
          onTutorial={() => setScreen('tutorial')}
          onRecords={() => setScreen('records')}
        />
      )}
      {screen === 'setup' && (
        <SetupScreen
          mode={setupMode}
          onBack={handleBackToStart}
          onStart={handleStartGame}
        />
      )}
      {screen === 'records' && (
        <RecordsScreen
          onBack={handleBackToStart}
          onOpen={handleLoadRecord}
        />
      )}
      {screen === 'puzzle' && (
        <PuzzleScreen onBack={handleBackToStart} />
      )}
      {screen === 'tutorial' && (
        <TutorialScreen
          onBack={handleBackToStart}
          onPlayAi={() => handleOpenSetup('ai')}
        />
      )}
      {screen === 'game' && (
        <GameProvider
          key={gameKey}
          size={gameConfig.size}
          komi={gameConfig.komi}
          aiMode={gameConfig.aiMode}
        >
          <GameScreen
            title={gameTitle}
            playerColor={isRecordGame ? null : gameConfig.playerColor}
            aiLevel={gameConfig.level}
            onBackToMenu={handleBackToStart}
            onRestart={handleRestart}
            pendingRecord={pendingRecord}
            onRecordLoaded={() => setPendingRecord(null)}
            recordPlayerColor={isRecordGame ? recordPlayerColor : null}
          />
        </GameProvider>
      )}
    </div>
  )
}
