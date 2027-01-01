import type { Color } from 'chess.js'

export const depthMarks = [4, 8, 12, 16, 20]

export function evaluationCommand(depth: number) {
  const target = Number.isInteger(depth) ? Math.max(depthMarks[0], Math.min(depth, depthMarks.at(-1)!)) : 16
  return 'go depth ' + target
}

export type Evaluation = { whitePercent: number; label: string; description: string }
export type Outcome = Color | 'draw'

export function finalEvaluation(outcome: Outcome): Evaluation {
  if (outcome === 'draw') return { whitePercent: 50, label: '½', description: 'Draw' }
  return outcome === 'w'
    ? { whitePercent: 100, label: '1–0', description: 'White wins by checkmate' }
    : { whitePercent: 0, label: '0–1', description: 'Black wins by checkmate' }
}

// UCI reports scores for the side to move. Keep White's share independent of
// orientation and ignore provisional bounds and alternative lines.
export function parseEvaluation(info: string, turn: Color): Evaluation | undefined {
  if (!info.startsWith('info depth ') || /\b(?:lowerbound|upperbound)\b/.test(info)) return
  const variation = info.match(/\bmultipv (\d+)/)
  if (variation && variation[1] !== '1') return
  const score = info.match(/\bscore (cp|mate) (-?\d+)\b/)
  if (!score) return
  const value = Number(score[2]) * (turn === 'w' ? 1 : -1)
  const side = value > 0 ? 'White' : 'Black'
  if (score[1] === 'mate') {
    if (!value) return finalEvaluation(turn === 'w' ? 'b' : 'w')
    return {
      whitePercent: value > 0 ? 100 : 0,
      label: 'M' + Math.abs(value),
      description: side + ' has mate in ' + Math.abs(value),
    }
  }

  const pawns = Math.abs(value) / 100
  const label = pawns.toFixed(pawns < 10 ? 1 : 0)
  // Compress large advantages so only a forced mate fills the entire bar.
  return {
    whitePercent: 50 + 48 * Math.tanh(value / 500),
    label,
    description: label === '0.0' ? 'Even' : side + ' +' + label,
  }
}
