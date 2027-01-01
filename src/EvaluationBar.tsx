import { useEffect, useRef, useState } from 'react'
import type { Chess, Color, Move } from 'chess.js'
import { enginePosition } from './continuation'
import { search } from './engine'
import { evaluationCommand, finalEvaluation, parseEvaluation, type Evaluation } from './evaluation'

type Props = { history: Move[]; board: Chess; bottom: Color; finished: boolean; depth: number }

export default function EvaluationBar({ history, board, bottom, finished, depth }: Props) {
  const position = enginePosition(history)
  const turn = board.turn()
  const cache = useRef(new Map<string, Evaluation>())
  const [analysis, setAnalysis] = useState<{ position: string; score: Evaluation | null }>()
  const [retry, setRetry] = useState(0)

  useEffect(() => {
    if (finished) return
    const cached = cache.current.get(position)
    if (cached) {
      setAnalysis({ position, score: cached })
      return
    }
    let latest: Evaluation | undefined
    const finish = () => setAnalysis({ position, score: latest ?? null })
    return search([position, evaluationCommand(depth)], () => {
      if (latest) cache.current.set(position, latest)
      finish()
    }, finish, info => {
      const score = parseEvaluation(info, turn)
      if (!score) return
      latest = score
      // Show useful intermediate scores while deeper searches are still running.
      if (Number(info.split(' ')[2]) >= 14) setAnalysis({ position, score })
    })
  }, [position, turn, finished, retry, depth])

  const score = finished ? finalEvaluation(board.isCheckmate() ? (turn === 'w' ? 'b' : 'w') : 'draw')
    : analysis?.position === position ? analysis.score : undefined
  if (score === null) {
    return <button className="evaluation-bar unavailable" aria-label="Retry Stockfish evaluation"
      title="Evaluation unavailable. Click to retry." onClick={() => { setAnalysis(undefined); setRetry(n => n + 1) }}>↻</button>
  }

  // Keep the divider still while the next score is computed.
  const white = score?.whitePercent ?? analysis?.score?.whitePercent ?? 50
  const labelAtBottom = (white >= 50) === (bottom === 'w')
  const description = score?.description ?? 'Analyzing position…'
  return <div className="evaluation-bar" data-bottom={bottom} role="meter" aria-label="Stockfish evaluation"
    aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(white)} aria-valuetext={description}
    aria-busy={!score} title={'Stockfish · ' + description}>
    <div className="evaluation-white" style={{ height: white + '%' }}/>
    <span className={labelAtBottom ? 'at-bottom' : 'at-top'}>{score?.label ?? '…'}</span>
  </div>
}
