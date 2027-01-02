import { Chess, DEFAULT_POSITION, type Color, type Move, type Square } from 'chess.js'
import type { Opening } from './openings.ts'

export type Line = { opening: Opening; moves: Move[] }
export type StartingColor = 'last' | Color | 'random'

export function startingSide(preference: StartingColor, last: Color, random = Math.random): Color {
  if (preference === 'random') return random() < .5 ? 'w' : 'b'
  return preference === 'w' || preference === 'b' ? preference : last
}

export function prepareLine(opening: Opening): Line {
  const chess = new Chess()
  const moves = opening.moves.map(san => chess.move(san, { strict: true }))
  return { opening, moves }
}

export type Round = {
  line: Line
  side: Color
  ply: number
  // Keep the checkmarks accurate if the player changes modes mid-drill.
  manualMoves: boolean[]
  mistakes: number
  hints: number
  hint: 'piece' | 'move' | null
  error?: Square
}

export function start(line: Line, side: Color): Round {
  // Replaying the same opening discards any moves played beyond the drill.
  if (line.moves.length > line.opening.moves.length) line = prepareLine(line.opening)
  // A single White move is a drill for White only, never a free win as Black.
  if (!moveCount(line.opening, side)) side = 'w'
  return { line, side, ply: 0, manualMoves: [], hints: 0, mistakes: 0, hint: null }
}

export function currentBoard(round: Round, ply = round.ply) {
  return new Chess(round.line.moves[ply - 1]?.after ?? DEFAULT_POSITION)
}

const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

// Score the displayed position so review and pawn promotions count correctly.
export function materialBalance(board: Chess) {
  let balance = 0
  for (const row of board.board()) {
    for (const piece of row) {
      if (piece) balance += pieceValues[piece.type] * (piece.color === 'w' ? 1 : -1)
    }
  }
  return balance
}

export type Slide = { from: Square; to: Square }

// The move between two positions can differ from the last move in the displayed position.
export function moveSlides(line: Line, previous: number, viewed: number): Slide[] {
  if (Math.abs(viewed - previous) !== 1) return []
  const move = line.moves[Math.max(previous, viewed) - 1]
  if (!move) return []
  const slides: Slide[] = [{ from: move.from, to: move.to }]
  const rank = move.color === 'w' ? '1' : '8'
  if (move.isKingsideCastle()) slides.push({ from: `h${rank}`, to: `f${rank}` })
  if (move.isQueensideCastle()) slides.push({ from: `a${rank}`, to: `d${rank}` })
  return viewed < previous ? slides.map(({ from, to }) => ({ from: to, to: from })) : slides
}

export function turn(round: Round, bothColors = false) {
  const next = round.line.moves[round.ply]
  if (!next || round.ply >= round.line.opening.moves.length) return 'finished'
  return bothColors || next.color === round.side ? 'player' : 'computer'
}

export function soundForPly(line: Line, ply: number) {
  const move = line.moves[ply - 1]
  if (!move) return null
  if (ply === line.opening.moves.length) return 'complete'
  return move.captured ? 'capture' : 'move'
}

export function moveCount(opening: Opening, side: Color, ply = opening.moves.length) {
  const turns = Math.min(ply, opening.moves.length) / 2
  return side === 'w' ? Math.ceil(turns) : Math.floor(turns)
}

export function movesPlayed({ side, ply, line }: Round) {
  return moveCount(line.opening, side, ply)
}

export type Action =
  | { type: 'play'; from: Square; to: Square }
  | { type: 'reply' }
  | { type: 'hint' }
  | { type: 'dismiss' }

export function advance(round: Round, action: Action, bothColors = false): Round {
  const phase = turn(round, bothColors)
  if (phase === 'finished') return round
  const next = round.line.moves[round.ply]

  if (action.type === 'reply') {
    if (phase !== 'computer') return round
  } else {
    if (phase !== 'player') return round
    if (action.type === 'dismiss') return { ...round, error: undefined }
    if (action.type === 'hint') {
      if (round.hint === 'move') return round
      if (round.hint === 'piece') return { ...round, hint: 'move', error: undefined }
      return { ...round, hint: 'piece', hints: round.hints + 1, error: undefined }
    }
    if (action.from !== next.from || action.to !== next.to) {
      const legal = currentBoard(round).moves({ square: action.from, verbose: true })
        .some(m => m.to === action.to)
      if (!legal) return round
      return { ...round, mistakes: round.mistakes + 1, error: action.to }
    }
  }

  return { ...round, ply: round.ply + 1, hint: null, error: undefined,
    manualMoves: [...round.manualMoves, action.type === 'play'] }
}

export function masteredThisRun(round: Round): boolean {
  return turn(round) === 'finished' && round.mistakes === 0 && round.hints === 0
}

export type Score = { completions: number; mastered?: boolean; pedro?: number; perfect?: number }
export type Progress = Record<string, Score>
export const scoreKey = (opening: Opening, side: Color) => opening.id + '/' + side

export function scoreFor(progress: Progress, opening: Opening, side: Color): Score | undefined {
  const score = progress[scoreKey(opening, side)]
  return score?.completions ? score : undefined
}

export function resetOpeningProgress(progress: Progress, opening: Opening): Progress {
  const updated = { ...progress }
  for (const side of ['w', 'b'] as const) {
    const key = scoreKey(opening, side)
    // Keep the original payout so it still counts toward the balance and can't be earned twice.
    if (progress[key]) updated[key] = { completions: 0, pedro: progress[key].pedro ?? 0 }
  }
  return updated
}

export function isMastered(score: Score): boolean {
  // Older awards allowed mistakes. Only a recorded perfect run proves prior mastery.
  return Boolean(score.mastered || score.perfect)
}

export function balance(progress: Progress): number {
  return Object.values(progress).reduce((total, score) => total + (score.pedro ?? 0), 0)
}

export function record(progress: Progress, round: Round): Progress {
  if (turn(round) !== 'finished' || !movesPlayed(round)) return progress
  const key = scoreKey(round.line.opening, round.side)
  const old = progress[key] ?? { completions: 0 }
  const clean = masteredThisRun(round)
  return {
    ...progress,
    [key]: {
      ...old,
      completions: old.completions + 1,
      mastered: isMastered(old) || clean,
      pedro: old.pedro || (clean ? movesPlayed(round) : 0),
    },
  }
}
