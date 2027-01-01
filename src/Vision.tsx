import { memo, useEffect, useEffectEvent, useRef, useState } from 'react'
import { Chess, SQUARES, type Color, type Square } from 'chess.js'
import { Check, ChevronDown, Clock3, Expand, Eye, Play, RotateCcw, Shrink, SlidersHorizontal, Trophy, X } from 'lucide-react'
import { colorName } from './Board'
import { Piece } from './Piece'
import { attempt, bestKey, durations, modes, nextTarget, recordBest, secondsLeft, selection,
  type Attempt, type Best, type Drill } from './visionDrills'
import correctSound from './sounds/vision-correct.wav?inline'
import incorrectSound from './sounds/vision-incorrect.wav?inline'
import startSound from './sounds/vision-start.wav?inline'
import endSound from './sounds/vision-end.wav?inline'
import './vision.css'

const instructions = {
  rank: 'Click any square on the requested rank.',
  file: 'Click any square on the requested file.',
  mixed: 'Find a numbered rank or a lettered file.',
  square: 'Click the requested square.',
}
const initial: Drill = { mode: 'rank', color: 'w', seconds: 30 }
const startingPosition = new Chess()
const squares = { w: SQUARES, b: [...SQUARES].reverse() }

function Highlight({ value, color, result, onFade }: {
  value: string; color: Color; result?: boolean; onFade?: () => void
}) {
  const file = 'abcdefgh'.indexOf(value[0])
  const rank = '87654321'.indexOf(value.at(-1)!)
  const offset = (index: number) => index < 0 ? 0 : (color === 'w' ? index : 7 - index) * 12.5 + '%'
  const kind = result === undefined ? 'hover' : result ? 'right' : 'wrong'
  return <span aria-hidden="true" onAnimationEnd={onFade} className={'vision-highlight ' + kind} style={{
    left: offset(file), top: offset(rank),
    width: file < 0 ? '100%' : '12.5%', height: rank < 0 ? '100%' : '12.5%',
  }}/>
}

// Fast guesses may overlap. Let each selection finish its own fade.
function Feedback({ guesses, color }: { guesses: Attempt[]; color: Color }) {
  const [first, setFirst] = useState(0)
  return guesses.slice(first).map((guess, offset) => {
    const index = first + offset
    return <Highlight key={index} value={guess.guess} color={color} result={guess.correct}
      onFade={() => setFirst(current => Math.max(current, index + 1))}/>
  })
}

// The pieces are visual references only. Keep the grid static between guesses.
const Grid = memo(function Grid({ color, coordinates, pieces, active }: {
  color: Color; coordinates: boolean; pieces: boolean; active: boolean
}) {
  return squares[color].map((sq, i) => {
    const piece = pieces && startingPosition.get(sq)
    const light = (i % 8 + (i >> 3)) % 2 === 0
    return <button key={sq} data-square={sq} aria-label={sq} disabled={!active}
      className={'square ' + (light ? 'light' : 'dark')}>
      {coordinates && i % 8 === 0 && <span className="rank">{sq[1]}</span>}
      {coordinates && i >= 56 && <span className="file">{sq[0]}</span>}
      {piece && <span className="man"><Piece code={piece.color + piece.type}/></span>}
    </button>
  })
})

function VisionBoard({ color, coordinates, pieces, theme, target, guesses, answer }: {
  color: Color; coordinates: boolean; pieces: boolean; theme: string
  target?: string; guesses: Attempt[]; answer: (sq: Square) => void
}) {
  const [hover, setHover] = useState<Square>()
  function square(element: EventTarget) {
    return (element as HTMLElement).closest('button')?.dataset.square as Square | undefined
  }
  return <div className={'board vision-board ' + theme} aria-label="Vision board"
    onPointerLeave={() => setHover(undefined)}
    onPointerOver={e => { if (target && e.pointerType !== 'touch') setHover(square(e.target)) }}
    onClick={e => {
      const sq = square(e.target)
      if (target && sq) {
        setHover(undefined)
        answer(sq)
      }
    }}>
    <Grid color={color} coordinates={coordinates} pieces={pieces} active={!!target}/>
    {target && hover && <Highlight value={selection(target, hover)} color={color}/>}
    {guesses.length > 0 && <Feedback guesses={guesses} color={color}/>}
    {target && <span key={target} className="vision-overlay vision-prompt" aria-hidden="true">{target}</span>}
  </div>
}

function PersonalBest({ best, adjusted }: { best?: Best; adjusted: boolean }) {
  const record = adjusted ? best?.adjusted : best
  return <div className="vision-best">
    <Trophy/>
    <div>{adjusted ? 'Adjusted best' : 'Personal best'}
      {record && <time dateTime={new Date(record.date).toISOString()}>
        {new Date(record.date).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' })}
      </time>}
    </div>
    <strong>{adjusted ? record?.score.toFixed(2) ?? '–' : record?.score ?? '–'}</strong>
  </div>
}

function History({ guesses }: { guesses: Attempt[] }) {
  const list = useRef<HTMLOListElement>(null)
  useEffect(() => {
    if (list.current) list.current.scrollTop = list.current.scrollHeight
  }, [guesses])
  return <div className="vision-history">
    <h3>Guesses <span>{guesses.length}</span></h3>
    {!guesses.length && <p>No guesses yet</p>}
    <ol ref={list} aria-label="Guesses">
      {guesses.map(({ target, guess, correct }, i) =>
        <li key={i} className={correct ? 'right' : 'wrong'}
          aria-label={correct ? target + ' correct' : 'Guessed ' + guess + ', correct answer ' + target}>
          {correct ? <Check/> : <X/>}
          {correct ? target : <><s>{guess}</s> {target}</>}
        </li>)}
    </ol>
  </div>
}

export default function Vision({ theme, focus, expand, bests, save, playSound, showAdjustedBest }: {
  theme: string; focus: boolean; expand: () => void
  bests: Record<string, Best>; save: (bests: Record<string, Best>) => void
  playSound: (url: string) => void
  showAdjustedBest: boolean
}) {
  const [drill, setDrill] = useState(initial)
  const { mode, color, seconds } = drill
  const [pieces, showPieces] = useState(false)
  const [coordinates, showCoordinates] = useState(false)
  const [countdown, setCountdown] = useState<number>()
  const [deadline, setDeadline] = useState<number>()
  const [remaining, setRemaining] = useState(0)
  const [target, setTarget] = useState<string>()
  const [guesses, setGuesses] = useState<Attempt[]>([])
  const stage = useRef<HTMLDivElement>(null)
  const setup = deadline === undefined && countdown === undefined
  const running = deadline !== undefined && remaining > 0
  const finished = deadline !== undefined && remaining === 0
  const score = guesses.filter(g => g.correct).length
  const key = bestKey(drill)
  const best = bests[key]

  function start() {
    setDeadline(undefined)
    setCountdown(3)
    setGuesses([])
    setRemaining(seconds)
    if (window.matchMedia('(max-width: 820px)').matches) stage.current?.scrollIntoView({ block: 'start' })
  }

  const count = useEffectEvent((value: number) => {
    if (value > 0) {
      if (value === 1) playSound(startSound)
      setCountdown(value - 1)
      return
    }
    setCountdown(undefined)
    setTarget(nextTarget(mode))
    setDeadline(performance.now() + seconds * 1000)
  })

  useEffect(() => {
    if (countdown === undefined) return
    const timer = window.setTimeout(() => count(countdown), 1000)
    return () => window.clearTimeout(timer)
  }, [countdown])

  const finish = useEffectEvent(() => {
    playSound(endSound)
    const updated = recordBest(best, score, guesses.length - score, Date.now())
    if (updated && updated !== best) save({ ...bests, [key]: updated })
    setTarget(undefined)
  })

  useEffect(() => {
    if (!running) return
    // Derive time from the deadline even if the browser throttles a background tab.
    let timer: number
    function tick(end: number) {
      const now = performance.now()
      const left = secondsLeft(end, now)
      setRemaining(left)
      if (left === 0) finish()
      else timer = window.setTimeout(() => tick(end), end - now - (left - 1) * 1000)
    }
    tick(deadline)
    return () => window.clearTimeout(timer)
  }, [deadline, running])

  function answer(sq: Square) {
    if (!target || !running || performance.now() >= deadline) return
    const result = attempt(target, sq)
    playSound(result.correct ? correctSound : incorrectSound)
    setGuesses(previous => [...previous, result])
    setTarget(nextTarget(mode, target))
  }

  const focusLabel = focus ? 'Exit focus mode' : 'Focus mode'
  return <main className="practice-page">
    <div className="stage vision-stage" ref={stage}>
      <section className="game" aria-label="Vision practice">
        <div className="vision-heading">
          <h2 className="board-heading" aria-live="polite">{target ?? (finished ? 'Time’s up!' : modes[mode])}</h2>
          <button className="icon-btn" onClick={expand} title={focusLabel} aria-label={focusLabel}>
            {focus ? <Shrink/> : <Expand/>}
          </button>
        </div>
        <div className="board-frame">
          <VisionBoard color={color} pieces={pieces} coordinates={coordinates} theme={theme}
            target={target} guesses={guesses} answer={answer}/>
          {countdown !== undefined && <div className="vision-overlay vision-countdown" role="status">
            {countdown || 'Go!'}
          </div>}
        </div>
      </section>
      <section className="vision-panel" aria-label="Vision">
        <div className="vision-banner">
          <h1><Eye/>Vision</h1>
          <p>{setup ? instructions[mode] : modes[mode] + ' · ' + colorName(color) + ' · ' + seconds + 's'}</p>
        </div>
        <div className="vision-body">
          {setup ? <>
            <div className="vision-fields">
              <label>Modes
                <select value={mode} onChange={e => setDrill({ ...drill, mode: e.target.value as Drill['mode'] })}>
                  {Object.entries(modes).map(([id, name]) => <option key={id} value={id}>{name}</option>)}
                </select><ChevronDown/>
              </label>
              <label>Color
                <select value={color} onChange={e => setDrill({ ...drill, color: e.target.value as Color })}>
                  <option value="w">White</option><option value="b">Black</option>
                </select><ChevronDown/>
              </label>
              <label>Time
                <select value={seconds} onChange={e => setDrill({ ...drill, seconds: Number(e.target.value) as Drill['seconds'] })}>
                  {durations.map(n => <option key={n} value={n}>{n}s</option>)}
                </select><ChevronDown/>
              </label>
            </div>
            <div className="vision-checks">
              <label><input type="checkbox" checked={coordinates} onChange={e => showCoordinates(e.target.checked)}/>Show Coordinates</label>
              <label><input type="checkbox" checked={pieces} onChange={e => showPieces(e.target.checked)}/>Show Pieces</label>
            </div>
          </> : <>
            <div className="vision-stats">
              <div><span><Clock3/>Time left</span>
                <strong role="timer">{Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}</strong>
              </div>
              <div><span><Check/>Correct</span><strong>{score}</strong></div>
            </div>
            <div className="vision-track"><div style={{ width: remaining / seconds * 100 + '%' }}/></div>
            <History guesses={guesses}/>
          </>}
          <PersonalBest best={best} adjusted={showAdjustedBest}/>
          <div className="vision-actions">
            {setup ? <button className="primary" onClick={start}><Play fill="currentColor"/>Start</button> :
              <button className="secondary" onClick={() => {
                if (running) playSound(endSound)
                setCountdown(undefined)
                setDeadline(undefined)
                setTarget(undefined)
                setGuesses([])
              }}><SlidersHorizontal/>{countdown !== undefined ? 'Cancel' : running ? 'End practice' : 'Setup'}</button>}
            {finished && <button className="primary" onClick={start}><RotateCcw/>Try again</button>}
          </div>
        </div>
      </section>
    </div>
  </main>
}
