import type { Move } from 'chess.js'
import workerUrl from 'stockfish/bin/stockfish-19-lite-single.js?url'
import wasmUrl from 'stockfish/bin/stockfish-19-lite-single.wasm?url'
import { computerChoice, engineCommands } from './continuation'
import type { Line } from './trainer'

// A search owns its worker. Leaving the position cancels both startup and search.
export function requestReply(line: Line, legal: Move[], elo: number, delay: number,
  reply: (move: Move) => void, fail: () => void) {
  const started = performance.now()
  let worker: Worker | undefined
  let timer = window.setTimeout(unavailable, 15000)
  function cancel() {
    window.clearTimeout(timer)
    worker?.terminate()
    worker = undefined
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
        for (const command of engineCommands(line, elo)) worker.postMessage(command)
      } else if (data.startsWith('bestmove ')) {
        const move = computerChoice(legal, data.split(' ')[1], elo)
        if (!move) return unavailable()
        cancel()
        timer = window.setTimeout(() => reply(move), Math.max(0, delay - (performance.now() - started)))
      }
    }
    worker.postMessage('uci')
  } catch {
    unavailable()
  }
  return cancel
}
