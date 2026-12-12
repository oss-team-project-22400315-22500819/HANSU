import { existsSync } from 'node:fs'
import { handleRequest } from './app'
import { engineConfigFromEnv } from './config'
import { KataGoEngine } from './katago/engine'
import { createPuzzleService } from './puzzles/service'

const engine = new KataGoEngine()
const puzzles = createPuzzleService()
const port = Number(process.env.PORT ?? 3001)

const server = Bun.serve({ port, fetch: (req) => handleRequest(req, { engine, puzzles }) })
console.log(`API 서버 실행 중: http://localhost:${server.port}`)

function startEngine(): void {
  const config = engineConfigFromEnv()
  if (!config.autoStart) {
    console.log('KataGo 자동 시작 꺼짐 (KATAGO_AUTOSTART=0)')
    return
  }
  const missing = [config.katagoPath, config.modelPath, config.configPath].filter((p) => !existsSync(p))
  if (missing.length > 0) {
    console.error(`KataGo를 시작하지 않았습니다. 없는 파일: ${missing.join(', ')}`)
    console.error('준비 방법: 저장소 루트에서 bun run katago:setup')
    return
  }
  try {
    engine.start(config)
    console.log('KataGo 엔진 시작')
  } catch (error) {
    console.error(`KataGo 시작 실패: ${String(error)}`)
  }
}

startEngine()

process.on('SIGINT', async () => {
  await engine.stop()
  process.exit(0)
})
