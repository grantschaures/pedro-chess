import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type PointerEvent } from 'react'
import { SQUARES, type Chess, type Color, type Move, type Square } from 'chess.js'
import { X, Check } from 'lucide-react'
import { Piece } from './Piece'
import type { Round } from './trainer'

export const defaults = {
  theme: 'green',
  coordinates: true,
  showLegal: true,
  animation: true,
  sounds: true,
  speed: 550,
}
export type Preferences = typeof defaults
export const colorName = (c: Color) => c === 'w' ? 'White' : 'Black'
const names = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }
type Props = {
  board: Chess
  bottom: Color
  enabled: boolean
  last?: Move
  highlighted?: Square
  arrow?: Move
  error?: Round['error']
  correct?: Square
  settings: Preferences
  play: (from: Square, to: Square) => void
  dismiss: () => void
}

type Pointer = { square: Square; x: number; y: number; selected: boolean; id: number }
type Drag = { square: Square; x: number; y: number; hover: Square | null }
const reverseSquares = [...SQUARES].reverse()

function MoveArrow({ move, squares }: { move: Move; squares: Square[] }) {
  const a = squares.indexOf(move.from)
  const b = squares.indexOf(move.to)
  const dx = b % 8 - a % 8
  const dy = (b >> 3) - (a >> 3)
  const angle = Math.atan2(dy, dx) * 180 / Math.PI
  const length = Math.hypot(dx, dy) * 100
  // Start at 80% of the square along the move, including the rounded tail.
  const squareSpan = length / Math.max(Math.abs(dx), Math.abs(dy))
  const tailCenter = 0.3 * squareSpan + 9
  return <svg viewBox="0 0 800 800" className="arrow" aria-hidden="true">
    <g transform={`translate(${(a % 8)*100 + 50} ${(a >> 3)*100 + 50}) rotate(${angle})`}>
      <path d={`M${tailCenter} -9 H${length - 38} V-27 L${length} 0 L${length - 38} 27 V9 H${tailCenter} a9 9 0 0 1 0 -18Z`} />
    </g>
  </svg>
}

export function Board({ board, bottom, enabled, last, highlighted, arrow, error, correct, settings, play, dismiss }: Props) {
  const grid = useRef<HTMLDivElement>(null)
  const pointer = useRef<Pointer | null>(null)
  const [selection, select] = useState<Square | null>(null)
  useEffect(() => {
    if (highlighted) select(null)
  }, [highlighted])
  const [drag, setDrag] = useState<Drag | null>(null)
  const [dropped, setDropped] = useState<{ from: Square; to: Square } | null>(null)
  const squares = bottom === 'w' ? SQUARES : reverseSquares
  const [focus, setFocus] = useState(52)
  const selected = enabled && selection && board.get(selection)?.color === board.turn() ? selection : null
  const destinations = selected && settings.showLegal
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
    if (!e.isPrimary || e.button !== 0 || !enabled) return
    if (!own(square)) {
      choose(square)
      return
    }
    if (error) dismiss()
    e.currentTarget.setPointerCapture(e.pointerId)
    pointer.current = { square, x: e.clientX, y: e.clientY, selected: selected === square, id: e.pointerId }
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
    if (!p || p.id !== e.pointerId) return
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
    if (!enabled) return
    const { square } = position(e)
    if (square && square !== p.square && !own(square)) attempt(p.square, square, true)
    else if (!drag && p.selected) select(null)
    else if (!square) select(null)
  }

  function navigate(e: KeyboardEvent, i: number) {
    const step: Record<string, number> = { ArrowUp: -8, ArrowDown: 8, ArrowLeft: -1, ArrowRight: 1 }
    if (e.key === 'Escape') { select(null); return }
    if (!Object.hasOwn(step, e.key)) return
    e.preventDefault()
    const next = i + step[e.key]
    if (next < 0 || next >= 64 || (Math.abs(step[e.key]) === 1 && (i >> 3) !== (next >> 3))) return
    setFocus(next)
    grid.current?.querySelectorAll('button')[next]?.focus()
  }

  const droppedPiece = drag && board.get(drag.square)
  return <div className={'board ' + settings.theme} ref={grid} aria-label="Chessboard"
    onPointerMove={move} onPointerUp={up} onPointerCancel={cancel}
    onContextMenu={e => { e.preventDefault(); select(null) }}>
    {squares.map((sq, i) => {
      const piece = board.get(sq)
      const col = i % 8
      const row = i >> 3
      const target = destinations.includes(sq)
      const moving = last?.to === sq && settings.animation &&
        !(dropped?.from === last.from && dropped.to === sq)
      const oldIndex = moving ? squares.indexOf(last.from) : i
      const movingStyle = moving ? {
        '--dx': (oldIndex % 8 - col)*100 + '%', '--dy': ((oldIndex >> 3) - row)*100 + '%',
      } as CSSProperties : undefined
      const label = sq + (piece ? ', ' + colorName(piece.color) + ' ' + names[piece.type] : ', empty')
      const classes = ['square', (row + col) % 2 === 0 ? 'light' : 'dark',
        sq === last?.from || sq === last?.to ? 'last' : '',
        sq === selected ? 'selected' : '', drag?.hover === sq ? 'hovered' : '',
        enabled && (own(sq) || selected) ? 'playable' : '',
        checked && piece?.type === 'k' && own(sq) ? 'checked' : '',
        highlighted === sq ? 'hinted' : '',
        error?.to === sq ? 'mistake' : ''].filter(Boolean).join(' ')
      return <button key={sq} className={classes} aria-label={label} aria-pressed={sq === selected}
        tabIndex={i === focus ? 0 : -1} onFocus={() => setFocus(i)}
        onKeyDown={e => navigate(e, i)}
        onPointerDown={e => down(e, sq)} onClick={e => { if (e.detail === 0) choose(sq) }}>
        {settings.coordinates && col === 0 && <span className="rank">{sq[1]}</span>}
        {settings.coordinates && row === 7 && <span className="file">{sq[0]}</span>}
        {piece && drag?.square !== sq && <span className={'man' + (moving ? ' moving' : '')}
          key={piece.color + piece.type} style={movingStyle}>
          <Piece code={piece.color + piece.type}/>
        </span>}
        {target && <span className={piece ? 'capture' : 'legal'} />}
        {error?.to === sq && error.legal && <span className="mark bad"><X /></span>}
        {correct === sq && !error && <span className="mark good"><Check /></span>}
      </button>
    })}
    {arrow && <MoveArrow move={arrow} squares={squares} />}
    {drag && droppedPiece && <div className="dragged" style={{ left: drag.x, top: drag.y }}>
      <Piece code={droppedPiece.color + droppedPiece.type} />
    </div>}
  </div>
}
