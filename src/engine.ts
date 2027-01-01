import type { Move } from 'chess.js'
import workerUrl from 'stockfish/bin/stockfish-19-lite-single.js?url'
import wasmUrl from 'stockfish/bin/stockfish-19-lite-single.wasm?url'
import { computerChoice, engineCommands } from './continuation'
import type { Line } from './trainer'

// Replies and analysis have independent workers so the opponent's strength limit
// and any pending commands never affect the evaluation of a reviewed position.
export function search(commands: string[], done: (best: string) => void, fail: () => void,
  onInfo?: (line: string) => void) {
  let worker: Worker | undefined
  const timer = window.setTimeout(unavailable, 15000)
  function cancel() {
    window.clearTimeout(timer)
    if (worker) {
      worker.onmessage = worker.onerror = null
      worker.terminate()
      worker = undefined
    }
  }
  function unavailable() {
    cancel()
    fail()
  }
  try {
    // Stockfish.js accepts the separately hashed WASM asset in the URL fragment.
    worker = new Worker(workerUrl + '#' + encodeURIComponent(wasmUrl))
    worker.onerror = unavailable
    worker.onmessage = ({ data }: MessageEvent<string>) => {
      if (!worker) return
      if (data === 'uciok') {
        for (const command of commands) worker.postMessage(command)
      } else if (data.startsWith('info ')) {
        onInfo?.(data)
      } else if (data.startsWith('bestmove ')) {
        cancel()
        done(data.split(' ')[1])
      }
    }
    worker.postMessage('uci')
  } catch {
    unavailable()
  }
  return cancel
}

export function requestReply(line: Line, legal: Move[], elo: number, delay: number,
  reply: (move: Move) => void, fail: () => void) {
  const started = performance.now()
  let timer: number | undefined
  const cancel = search(engineCommands(line, elo), best => {
    const move = computerChoice(legal, best, elo)
    if (!move) return fail()
    timer = window.setTimeout(() => reply(move), Math.max(0, delay - (performance.now() - started)))
  }, fail)
  return () => {
    cancel()
    window.clearTimeout(timer)
  }
}
