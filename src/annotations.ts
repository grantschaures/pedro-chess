import type { Square } from 'chess.js'
import type { Slide } from './trainer.ts'

export type Annotations = { highlights: Square[]; arrows: Slide[] }
export const emptyAnnotations: Annotations = { highlights: [], arrows: [] }

export function annotate(marks: Annotations, from: Square, to: Square | null): Annotations {
  if (!to) return marks
  if (from === to) {
    const highlights = marks.highlights.includes(from)
      ? marks.highlights.filter(square => square !== from)
      : [...marks.highlights, from]
    return { ...marks, highlights }
  }
  if (marks.arrows.some(a => a.from === from && a.to === to)) return marks
  return { ...marks, arrows: [...marks.arrows, { from, to }] }
}

// The board's 800 × 800 SVG uses 100 units per square in either orientation.
function center(index: number) {
  return { x: (index % 8) * 100 + 50, y: Math.floor(index / 8) * 100 + 50 }
}

export function arrowGeometry({ from, to }: Slide, squares: readonly Square[]) {
  const start = center(squares.indexOf(from))
  const tip = center(squares.indexOf(to))
  const width = Math.abs(tip.x - start.x)
  const height = Math.abs(tip.y - start.y)
  // A knight path takes the longer leg first, regardless of the piece on the square.
  const bend = width === 200 && height === 100 ? { x: tip.x, y: start.y }
    : width === 100 && height === 200 ? { x: start.x, y: tip.y } : null

  const dx = (bend ?? tip).x - start.x
  const dy = (bend ?? tip).y - start.y
  // The start of the rounded cap sits 80% across the source square.
  const inset = 30 / Math.max(Math.abs(dx), Math.abs(dy)) + 9 / Math.hypot(dx, dy)
  const tail = { x: start.x + dx * inset, y: start.y + dy * inset }
  const last = bend ?? start
  const angle = Math.atan2(tip.y - last.y, tip.x - last.x)
  const base = { x: tip.x - 38 * Math.cos(angle), y: tip.y - 38 * Math.sin(angle) }
  return { shaft: bend ? [tail, bend, base] : [tail, base], tip, angle: angle * 180 / Math.PI }
}
