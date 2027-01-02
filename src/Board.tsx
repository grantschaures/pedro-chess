import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react'
import { SQUARES, type Chess, type Color, type Move, type Square } from 'chess.js'
import { X, Check } from 'lucide-react'
import { Piece } from './Piece'
import { annotate, arrowGeometry, emptyAnnotations } from './annotations'
import type { Round, Slide, StartingColor } from './trainer'

export const defaults = {
  theme: 'green',
  skin: 'classic',
  coordinates: true,
  showLegal: true,
  evaluationBar: false,
  evaluationDepth: 16,
  allowTakeBacks: false,
  animation: true,
  sounds: true,
  showAdjustedVisionBest: false,
  sortOpeningsAlphabetically: false,
  startingColor: 'last' as StartingColor,
  bothColors: false,
  speed: 550,
  continueGame: false,
  engineElo: 1600,
}
export type Preferences = typeof defaults
export const colorName = (c: Color) => c === 'w' ? 'White' : 'Black'
const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
type Props = {
  board: Chess
  bottom: Color
  enabled: boolean
  last?: Move
  slides: Slide[]
  suggestions?: Move[]
  showArrows?: boolean
  error?: Round['error']
  correct?: Square
  settings: Preferences
  play: (from: Square, to: Square) => void
  dismiss: () => void
}

type Pointer = { square: Square; id: number } & (
  | { button: 0; x: number; y: number; selected: boolean }
  | { button: 2 }
)
type Drag = { square: Square; x: number; y: number; hover: Square | null }
const reverseSquares = [...SQUARES].reverse()

function MoveArrow({ move, squares, annotation }: { move: Slide; squares: Square[]; annotation?: boolean }) {
  const { shaft, tip, angle } = arrowGeometry(move, squares)
  return <svg viewBox="0 0 800 800" className={annotation ? 'arrow annotation' : 'arrow'} aria-hidden="true">
    <polyline points={shaft.map(p => p.x + ',' + p.y).join(' ')} fill="none" stroke="currentColor"
      strokeWidth="18" strokeLinecap="round" strokeLinejoin="round"/>
    <path transform={`translate(${tip.x} ${tip.y}) rotate(${angle})`} fill="currentColor" d="M0 0 L-38 -27 V27 Z"/>
  </svg>
}

export function Board({ board, bottom, enabled, last, slides, suggestions, showArrows, error, correct, settings, play, dismiss }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const pointer = useRef<Pointer | null>(null)
  const [marks, setMarks] = useState(emptyAnnotations)
  const [selection, select] = useState<Square | null>(null)
  const hinting = !!suggestions
  useEffect(() => {
    if (hinting) select(null)
  }, [hinting])
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dropped, setDropped] = useState<Slide | null>(null)
  const squares = bottom === 'w' ? SQUARES : reverseSquares
  const selected = enabled && selection && board.get(selection)?.color === board.turn() ? selection : null
  const destinations = selected
    ? board.moves({ square: selected, verbose: true }).map(m => m.to) : []
  const checked = board.inCheck()
  const own = (sq: Square) => board.get(sq)?.color === board.turn()

  function attempt(from: Square, to: Square, dragged = false) {
    select(null)
    setDropped(dragged ? { from, to } : null)
    play(from, to)
  }

  function choose(sq: Square) {
    if (!enabled) return
    if (error) dismiss()
    if (own(sq)) select(selected === sq ? null : sq)
    else if (selected) attempt(selected, sq)
  }

  function down(e: PointerEvent<HTMLButtonElement>, square: Square) {
    if (!e.isPrimary) return
    if (e.button === 2) {
      e.preventDefault()
      e.currentTarget.setPointerCapture(e.pointerId)
      pointer.current = { button: 2, square, id: e.pointerId }
      select(null)
      return
    }
    if (e.button !== 0) return
    setMarks(emptyAnnotations)
    if (!enabled) return
    if (!own(square)) {
      choose(square)
      return
    }
    if (error) dismiss()
    e.currentTarget.setPointerCapture(e.pointerId)
    pointer.current = { button: 0, square, x: e.clientX, y: e.clientY, selected: selected === square, id: e.pointerId }
    select(square)
  }

  function position(e: PointerEvent) {
    const rect = grid.current!.getBoundingClientRect()
    const x = e.clientX - rect.left
    const y = e.clientY - rect.top
    const col = Math.floor(x * 8 / rect.width)
    const row = Math.floor(y * 8 / rect.height)
    return { x, y, square: col >= 0 && col < 8 && row >= 0 && row < 8 ? squares[row * 8 + col] : null }
  }

  function move(e: PointerEvent) {
    const p = pointer.current
    if (!p || p.id !== e.pointerId || p.button === 2) return
    if (drag || Math.hypot(p.x - e.clientX, p.y - e.clientY) > 5) {
      const { x, y, square } = position(e)
      setDrag({ square: p.square, x, y, hover: square })
    }
  }

  function cancel() {
    pointer.current = null
    setDrag(null)
  }

  function up(e: PointerEvent) {
    const p = pointer.current
    if (!p || p.id !== e.pointerId) return
    cancel()
    const { square } = position(e)
    if (p.button === 2) {
      setMarks(previous => annotate(previous, p.square, square))
      return
    }
    if (!enabled) return
    if (square && square !== p.square && !own(square)) attempt(p.square, square, true)
    else if (!drag && p.selected) select(null)
    else if (!square) select(null)
  }

  const droppedPiece = drag && board.get(drag.square)
  return <div className={'board ' + settings.theme} ref={grid} aria-label="Chessboard"
    onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
    onContextMenu={e => e.preventDefault()}>
    {squares.map((sq, i) => {
      const piece = board.get(sq)
      const col = i % 8
      const row = i >> 3
      const target = destinations.includes(sq)
      const moving = settings.animation && slides.find(slide => slide.to === sq &&
        !(dropped?.from === slide.from && dropped.to === sq))
      const oldIndex = moving ? squares.indexOf(moving.from) : i
      const movingStyle = moving ? {
        '--dx': (oldIndex % 8 - col)*100 + '%', '--dy': ((oldIndex >> 3) - row)*100 + '%',
      } as CSSProperties : undefined
      const label = sq + (piece ? ', ' + colorName(piece.color) + ' ' + names[piece.type] : ', empty')
      const classes = ['square', (row + col) % 2 === 0 ? 'light' : 'dark',
        sq === last?.from || sq === last?.to ? 'last' : '',
        sq === selected ? 'selected' : '', drag?.hover === sq ? 'hovered' : '',
        enabled && (own(sq) || selected) ? 'playable' : '',
        checked && piece?.type === 'k' && own(sq) ? 'checked' : '',
        suggestions?.some(move => move.from === sq) ? 'hinted' : '',
        marks.highlights.includes(sq) ? 'annotated' : '',
        error === sq ? 'mistake' : ''].filter(Boolean).join(' ')
      return <button key={sq} className={classes} aria-label={label} aria-pressed={sq === selected}
        tabIndex={enabled && (selected ? target || selected === sq : own(sq)) ? 0 : -1}
        onKeyDown={e => { if (e.key === 'Escape') select(null) }}
        onPointerDown={e => down(e, sq)} onClick={e => { if (e.detail === 0) choose(sq) }}>
        {settings.coordinates && col === 0 && <span className="rank">{sq[1]}</span>}
        {settings.coordinates && row === 7 && <span className="file">{sq[0]}</span>}
        {piece && drag?.square !== sq && <span className={'man' + (moving ? ' moving' : '')}
          key={piece.color + piece.type} style={movingStyle}>
          <Piece code={piece.color + piece.type}/>
        </span>}
        {settings.showLegal && target && <span className={piece ? 'capture' : 'legal'} />}
        {error === sq && <span className="mark bad"><X /></span>}
        {correct === sq && !error && <span className="mark good"><Check /></span>}
      </button>
    })}
    {showArrows && suggestions?.map(move => <MoveArrow key={move.lan} move={move} squares={squares}/>)}
    {marks.arrows.map(move => <MoveArrow key={move.from + move.to} move={move} squares={squares} annotation/>)}
    {drag && droppedPiece && <div className="dragged" style={{ left: drag.x, top: drag.y }}>
      <Piece code={droppedPiece.color + droppedPiece.type} />
    </div>}
  </div>
}
