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
  mistakes: number
  hints: number
  hint: 'piece' | 'move' | null
  error?: { to: Square; legal: boolean }
}

export function start(line: Line, side: Color): Round {
  return { line, side, ply: 0, hints: 0, mistakes: 0, hint: null }
}

export function currentBoard(round: Round, ply = round.ply) {
  return new Chess(round.line.moves[ply - 1]?.after ?? DEFAULT_POSITION)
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

export function turn(round: Round) {
  const next = round.line.moves[round.ply]
  if (!next) return 'finished'
  return next.color === round.side ? 'player' : 'computer'
}

export function soundForPly(line: Line, ply: number) {
  const move = line.moves[ply - 1]
  if (!move) return null
  if (ply === line.moves.length) return 'complete'
  return move.captured ? 'capture' : 'move'
}

export function movesPlayed({ side, ply }: Round) {
  return side === 'w' ? Math.ceil(ply / 2) : Math.floor(ply / 2)
}

export type Action =
  | { type: 'play'; from: Square; to: Square }
  | { type: 'reply' }
  | { type: 'hint' }
  | { type: 'dismiss' }

export function advance(round: Round, action: Action): Round {
  const phase = turn(round)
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
      return { ...round, mistakes: round.mistakes + 1, error: { to: action.to, legal } }
    }
  }

  return { ...round, ply: round.ply + 1, hint: null, error: undefined }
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
  if (turn(round) !== 'finished') return progress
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
