import { SQUARES, type Color, type Square } from 'chess.js'

export const modes = {
  rank: 'Rank detection',
  file: 'File detection',
  mixed: 'Rank & File detection',
  square: 'Coordinates',
}
export const durations = [30, 60, 90] as const
export type Drill = { mode: keyof typeof modes; color: Color; seconds: typeof durations[number] }
export type Best = { score: number; date: number }
export type Attempt = { target: string; guess: string; correct: boolean }

const ranks = [...'12345678']
const files = [...'abcdefgh']
const targets = { rank: ranks, file: files, mixed: [...ranks, ...files], square: SQUARES }

// Skip the previous prompt so even two very fast answers have a visible transition.
export function nextTarget(mode: Drill['mode'], previous?: string): string {
  const pool: string[] = targets[mode]
  const skip = previous ? pool.indexOf(previous) : -1
  const index = Math.floor(Math.random() * (pool.length - Number(skip >= 0)))
  return pool[skip >= 0 && index >= skip ? index + 1 : index]
}

export function selection(target: string, square: Square) {
  if (target.length === 2) return square
  return ranks.includes(target) ? square[1] : square[0]
}

export function attempt(target: string, square: Square): Attempt {
  const guess = selection(target, square)
  return { target, guess, correct: guess === target }
}

export function bestKey({ mode, color, seconds }: Drill) {
  return mode + '.' + color + '.' + seconds
}

export function recordBest(best: Best | undefined, score: number, incorrect: number, date: number) {
  // The denominator is the number correct, not the total number of guesses.
  if (!score || incorrect * 2 > score || (best && best.score >= score)) return best
  return { score, date }
}

export function secondsLeft(deadline: number, now: number) {
  return Math.max(0, Math.ceil((deadline - now) / 1000))
}
