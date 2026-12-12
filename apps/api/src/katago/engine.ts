/**
 * `katago analysis`를 자식 프로세스로 띄우고 한 줄에 JSON 하나씩 주고받는다.
 * 여러 요청을 동시에 보낼 수 있고, 응답은 id로 짝을 맞춘다.
 */
import type { GtpColor } from '@hansu/shared'
import type { EngineAnalysis, EngineCandidate, EngineQuery, EngineQueryOptions } from './types'

export interface EngineStartOptions {
  katagoPath: string
  modelPath: string
  configPath: string
  /** 테스트에서 가짜 엔진 실행용 */
  argv?: string[]
}

interface Pending {
  resolve: (result: EngineAnalysis) => void
  reject: (error: Error) => void
  timer: ReturnType<typeof setTimeout>
}

const QUERY_TIMEOUT_MS = 30_000

/** KataGo는 "둘 차례" 기준으로 보고하므로 흑 기준으로 바꾼다 */
function toBlack(value: number, currentPlayer: GtpColor): number {
  const v = currentPlayer === 'B' ? value : -value
  return v === 0 ? 0 : v // -0 방지
}

export class KataGoEngine {
  private proc: Bun.Subprocess<'pipe', 'pipe', 'pipe'> | null = null
  private pending = new Map<string, Pending>()
  private nextId = 0
  private stderrTail: string[] = []

  isRunning(): boolean {
    return this.proc !== null && this.proc.exitCode === null
  }

  start(options: EngineStartOptions): void {
    if (this.isRunning()) throw new Error('KataGo 엔진이 이미 실행 중입니다')

    const argv = options.argv ?? [
      options.katagoPath,
      'analysis',
      '-model', options.modelPath,
      '-config', options.configPath,
      // 설정 파일이 바뀌어도 흑 기준 변환이 맞도록 강제
      '-override-config', 'reportAnalysisWinratesAs=SIDETOMOVE',
    ]

    const proc = Bun.spawn(argv, { stdin: 'pipe', stdout: 'pipe', stderr: 'pipe' })
    this.proc = proc
    this.stderrTail = []
    void this.readLines(proc.stdout, (line) => this.handleLine(line))
    void this.readLines(proc.stderr, (line) => {
      this.stderrTail.push(line)
      if (this.stderrTail.length > 50) this.stderrTail.shift()
    })
    void proc.exited.then(() => {
      if (this.proc === proc) this.proc = null
      this.rejectAll('KataGo 엔진이 종료되었습니다')
    })
  }

  async stop(): Promise<void> {
    const proc = this.proc
    if (!proc) return
    try {
      proc.stdin.end()
    } catch {
      // 이미 닫힘
    }
    await Promise.race([proc.exited, Bun.sleep(2000)])
    if (proc.exitCode === null) proc.kill()
    this.proc = null
    this.rejectAll('KataGo 엔진이 종료되었습니다')
  }

  getStderrTail(lines = 5): string {
    return this.stderrTail.slice(-lines).join('\n')
  }

  analyze(query: EngineQuery, options: EngineQueryOptions = {}): Promise<EngineAnalysis> {
    const proc = this.proc
    if (!proc || !this.isRunning()) return Promise.reject(new Error('KataGo 엔진이 실행 중이 아닙니다'))
    if (options.signal?.aborted) return Promise.reject(new Error('분석 요청이 취소되었습니다'))

    const id = String(this.nextId++)
    const payload: Record<string, unknown> = {
      id,
      rules: 'chinese',
      komi: query.komi,
      boardXSize: query.boardSize,
      boardYSize: query.boardSize,
      moves: query.moves ?? [],
      includeOwnership: query.includeOwnership ?? false,
      includePolicy: query.includePolicy ?? false,
    }
    if (query.initialStones) payload.initialStones = query.initialStones
    if (query.initialPlayer) payload.initialPlayer = query.initialPlayer
    if (query.maxVisits) payload.maxVisits = query.maxVisits
    if (options.priority !== undefined) payload.priority = options.priority

    return new Promise<EngineAnalysis>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id)
        reject(new Error(`KataGo 응답이 ${QUERY_TIMEOUT_MS / 1000}초 안에 오지 않았습니다`))
      }, QUERY_TIMEOUT_MS)
      this.pending.set(id, { resolve, reject, timer })
      options.signal?.addEventListener('abort', () => this.cancel(id), { once: true })

      try {
        this.send(payload)
      } catch (e) {
        clearTimeout(timer)
        this.pending.delete(id)
        reject(e instanceof Error ? e : new Error(String(e)))
      }
    })
  }

  private cancel(id: string): void {
    const pending = this.pending.get(id)
    if (!pending) return
    clearTimeout(pending.timer)
    this.pending.delete(id)
    pending.reject(new Error('분석 요청이 취소되었습니다'))
    try {
      this.send({ id: `cancel-${id}`, action: 'terminate', terminateId: id })
    } catch {
      // 엔진이 이미 종료됨
    }
  }

  private send(payload: Record<string, unknown>): void {
    if (!this.proc) throw new Error('KataGo 엔진이 실행 중이 아닙니다')
    this.proc.stdin.write(`${JSON.stringify(payload)}\n`)
    this.proc.stdin.flush()
  }

  private async readLines(stream: ReadableStream<Uint8Array>, onLine: (line: string) => void): Promise<void> {
    const decoder = new TextDecoder()
    let buffer = ''
    try {
      for await (const chunk of stream) {
        buffer += decoder.decode(chunk, { stream: true })
        let newline = buffer.indexOf('\n')
        while (newline !== -1) {
          const line = buffer.slice(0, newline).trim()
          buffer = buffer.slice(newline + 1)
          if (line) onLine(line)
          newline = buffer.indexOf('\n')
        }
      }
    } catch {
      // 스트림 닫힘
    }
  }

  private handleLine(line: string): void {
    let data: Record<string, unknown>
    try {
      data = JSON.parse(line)
    } catch {
      return
    }
    // 탐색 중간 보고는 최종 결과가 아님
    if (data.isDuringSearch === true) return

    const id = String(data.id ?? '')
    const pending = this.pending.get(id)
    if (!pending) return

    if (typeof data.error === 'string') {
      this.settle(id, pending)
      pending.reject(new Error(`KataGo 오류: ${data.error}`))
      return
    }

    const result = parseAnalysis(data)
    if (!result) return // 아직 쓸 수 없는 응답 → 계속 기다림
    this.settle(id, pending)
    pending.resolve(result)
  }

  private settle(id: string, pending: Pending): void {
    clearTimeout(pending.timer)
    this.pending.delete(id)
  }

  private rejectAll(reason: string): void {
    for (const pending of this.pending.values()) {
      clearTimeout(pending.timer)
      pending.reject(new Error(reason))
    }
    this.pending.clear()
  }
}

const num = (v: unknown, fallback = 0): number => (typeof v === 'number' ? v : fallback)

export function parseAnalysis(data: Record<string, unknown>): EngineAnalysis | null {
  const root = data.rootInfo as Record<string, unknown> | undefined
  if (!root || typeof root.winrate !== 'number') return null

  const currentPlayer: GtpColor = root.currentPlayer === 'W' ? 'W' : 'B'
  const toBlackRate = (rate: number) => (currentPlayer === 'B' ? rate : 1 - rate)

  const candidates: EngineCandidate[] = (Array.isArray(data.moveInfos) ? data.moveInfos : [])
    .filter((m): m is Record<string, unknown> => !!m && typeof m === 'object')
    .map((m) => ({
      move: String(m.move ?? ''),
      blackWinRate: toBlackRate(num(m.winrate)),
      blackLead: toBlack(num(m.scoreLead), currentPlayer),
      visits: num(m.visits),
      order: num(m.order),
      pv: Array.isArray(m.pv) ? m.pv.filter((p): p is string => typeof p === 'string') : [],
    }))
    .sort((a, b) => a.order - b.order)

  const result: EngineAnalysis = {
    currentPlayer,
    blackWinRate: toBlackRate(root.winrate),
    blackLead: toBlack(num(root.scoreLead), currentPlayer),
    visits: num(root.visits),
    candidates,
  }
  if (Array.isArray(data.ownership)) {
    result.ownership = data.ownership.map((v) => toBlack(num(v), currentPlayer))
  }
  if (Array.isArray(data.policy)) {
    result.policy = data.policy.map((v) => num(v, -1))
  }
  return result
}
