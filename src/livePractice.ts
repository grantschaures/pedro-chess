import { Chess, type Move } from 'chess.js'
import { openings, type Opening } from './openings.ts'
import { byId, familyBranch } from './repertoire.ts'
import { continuations, milestones } from './liveBook.ts'
import { planFor } from './plans.ts'
import type { Line } from './trainer.ts'

export type OpeningMode = 'classic' | 'general' | 'freestyle'
type Label = Pick<Opening, 'eco' | 'variation' | 'description'>
type BookNode = {
  family: Opening
  next: Map<string, BookNode>
  // Only an actual drill can be selected when switching back to Classic.
  named?: Opening
  label?: Label
}
type Position = {
  branches: BookNode[]
  choices: Move[]
  named?: Opening
  family?: Opening
  label?: Label
}

// One snapshot per opening position, including the starting position. Stockfish
// moves extend the move list but never the repertoire path.
export type LivePath = {
  mode: Exclude<OpeningMode, 'classic'>
  positions: Position[]
}

export function baseOf(opening: Opening) {
  return openings.find(base => base.familyId === opening.familyId)!
}

// Build one prefix tree per family on first use. General walks one tree and
// Freestyle follows every family still compatible with the played moves.
const books = new Map<string, BookNode>()

function bookFor(family: Opening) {
  const id = family.familyId
  const cached = books.get(id)
  if (cached) return cached
  const root: BookNode = { family, next: new Map() }
  function step(node: BookNode, san: string) {
    if (!node.next.has(san)) node.next.set(san, { family, next: new Map() })
    return node.next.get(san)!
  }
  // The extra Classic drills come from existing live paths. Attach them after
  // building the tree so their endpoints cannot change the available moves.
  const milestoneDrills = new Set(milestones[id].map(row => row[3]))
  for (const line of [family, ...familyBranch(id).lines]) {
    if (milestoneDrills.has(line.id)) continue
    const end = line.moves.reduce(step, root)
    end.named = line
    end.label = line
    for (const [ply, ...tails] of continuations[line.id] ?? []) {
      const anchor = line.moves.slice(0, ply).reduce(step, root)
      for (const tail of tails) tail.split(' ').reduce(step, anchor)
    }
  }
  // A name describes a position already in the book. It never adds a move.
  for (const [san, eco, variation, classicId, reply] of milestones[id]) {
    const node = san.split(' ').reduce((node, move) => node.next.get(move)!, root)
    node.label = { eco, variation, description: planFor(id, variation) }
    if (classicId) {
      const end = reply ? node.next.get(reply)! : node
      end.named = byId.get(classicId)
    }
  }
  books.set(id, root)
  return root
}

function position(branches: BookNode[], last?: Move, previous?: Position): Position {
  const hit = branches.find(b => b.named) ?? branches.find(b => b.label)
  const family = hit?.family ?? previous?.family ?? (branches.length === 1 ? branches[0].family : undefined)
  const prior = family === previous?.family ? previous : undefined
  const named = hit?.named ?? prior?.named
  const label = hit?.label ?? prior?.label
  // Each legal move occurs once, independent of how many lines use it.
  const next = new Set(branches.flatMap(b => [...b.next.keys()]))
  const choices = next.size ? new Chess(last?.after).moves({ verbose: true }).filter(m => next.has(m.san)) : []
  return { branches, choices, named, family, label }
}

export function liveLine(mode: LivePath['mode'], opening: Opening): Line {
  // Keep the previous Classic selection for switching back. It never constrains Freestyle.
  const roots = mode === 'general' ? [baseOf(opening)] : openings
  return { opening, moves: [], live: { mode, positions: [position(roots.map(bookFor))] } }
}

export function follow(path: LivePath, move: Move): LivePath {
  const current = path.positions.at(-1)!
  const remaining = current.branches.flatMap(b => b.next.get(move.san) ?? [])
  const next = position(remaining, move, current)
  return { ...path, positions: [...path.positions, next] }
}

export function matchAt(line: Line, ply: number) {
  const path = line.live
  if (!path) return
  const { family, named, label } = path.positions[Math.min(ply, path.positions.length - 1)]
  const opening = label ?? family
  const general = path.mode === 'general'
  const title = family?.name ?? 'Freestyle'
  const subtitle = label?.variation ?? (general ? 'General Practice' : 'Freestyle practice')
  // e4 and d4 alone don't identify a particular family. Describe the shared
  // starting move without predicting a defense or revealing a future move.
  const kingPawn = line.moves[0]?.san === 'e4'
  const info = opening ?? (ply ? {
    variation: kingPawn ? "King's Pawn Opening" : "Queen's Pawn Opening",
    description: kingPawn
      ? 'White occupies the center with e4, controls d5 and opens lines for the queen and king’s bishop.'
      : 'White occupies the center with d4, controls e5 and opens the diagonal for the queen’s bishop.',
    eco: '',
  } : undefined)
  return { title, subtitle, info, family, named }
}
