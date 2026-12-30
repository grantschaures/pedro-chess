import { useEffect, useRef, useState } from 'react'
import { BookOpen, ListOrdered, ArrowLeft, ArrowRight, ChevronDown, Ellipsis, Lightbulb, RotateCcw, Shuffle, Check, CircleHelp } from 'lucide-react'
import { Achievement } from './Achievement'
import type { Color } from 'chess.js'
import { openings, type Opening } from './openings'
import { isMastered, masteredThisRun, movesPlayed, turn, type Round, type Score } from './trainer'
import { Piece } from './Piece'
import { Pedro } from './Pedro'
import { colorName } from './Board'

function OpeningOptions({ requestReset }: { requestReset: () => void }) {
  const [open, setOpen] = useState(false)
  const options = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function closeOutside(event: Event) {
      if (!options.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    document.addEventListener('focusin', closeOutside)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      document.removeEventListener('focusin', closeOutside)
    }
  }, [open])

  function close() {
    setOpen(false)
    trigger.current?.focus({ preventScroll: true })
  }

  return <div className="opening-options" ref={options} onKeyDown={event => {
    if (open && event.key === 'Escape') {
      event.stopPropagation()
      close()
    }
  }}>
    <button className="icon-btn" ref={trigger} aria-label="Opening options" aria-expanded={open}
      onClick={() => setOpen(value => !value)}><Ellipsis/></button>
    {open && <div className="opening-menu">
      <button aria-haspopup="dialog" onClick={() => { close(); requestReset() }}>
        <RotateCcw/>Reset progress for this opening
      </button>
    </div>}
  </div>
}

export function OpeningTitle({ index, score, browse, requestReset }: {
  index: number; score: Score | undefined; browse: () => void; requestReset: () => void
}) {
  const opening = openings[index]
  const [name, extra] = opening.name.split(': ')
  const titleSize = score && name.length > 22 ? 'long compact' : name.length > 18 ? 'long' : ''
  return <section className="opening-title">
    <div className="eyebrow"><BookOpen/>Opening {index + 1} of {openings.length}</div>
    <OpeningOptions requestReset={requestReset}/>
    <h1>
      <button onClick={browse} aria-label={'Choose opening, current opening ' + opening.name}>
        <span className={titleSize}>{name}</span><ChevronDown/>
      </button>
      {score && <Achievement mastered={isMastered(score)} iconOnly/>}
    </h1>
    <div className="variation">{extra || opening.variation}</div>
  </section>
}

function MoveList({ round, review, go }: { round: Round; review: number | null; go: (to: number | null) => void }) {
  const list = useRef<HTMLDivElement>(null)
  const { ply, line } = round
  const current = review ?? ply
  useEffect(() => {
    const box = list.current
    const active = box?.querySelector<HTMLElement>('.active-row')
    if (!box || !active) return
    const delta = active.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom
    if (delta > 0) box.scrollTop += delta
    if (active.getBoundingClientRect().top < box.getBoundingClientRect().top) box.scrollTop -= active.offsetHeight
  }, [current])
  return <div className="moves" ref={list} aria-label="Move list">
    {line.moves.filter(m => m.color === 'w').map((_, i) => {
      const active = Math.min(Math.floor((review === null ? ply : review - 1) / 2), line.moves.length / 2 - 1) === i
      return <div key={i} className={'move-row' + (active ? ' active-row' : '')}>
        <span className="number">{i + 1}.</span>
        {[2*i, 2*i + 1].map(n => {
          const m = line.moves[n]
          if (n === ply && review === null) return <span key={n} className="waiting" aria-label={colorName(m.color) + ' to move'}/>
          if (n >= ply) return <span key={n} className="unplayed">–</span>
          return <button key={n} className={'notation' + (current === n + 1 ? ' latest' : '')}
            title={'View position after ' + m.san} onClick={() => go(n + 1 === ply ? null : n + 1)}>
            {m.san}{m.color === round.side && <Check/>}
          </button>
        })}
      </div>
    })}
  </div>
}

function About({ opening }: { opening: Opening }) {
  return <div className="about">
    <h3><span className="eco">{opening.eco}</span>{opening.variation}</h3>
    <p>{opening.description}</p>
    <p className="small">This drill follows one specific line. Other moves can also be good chess moves.</p>
  </div>
}

type Props = {
  round: Round
  earned: number
  review: number | null
  go: (to: number | null) => void
  step: (direction: -1 | 1) => void
  start: (side?: Color) => void
  hint: () => void
  next: () => void
  shuffle: () => void
  help: () => void
}

export function Practice({ round, review, go, step, start, hint, earned, next, shuffle, help }: Props) {
  const [info, setInfo] = useState(false)
  const viewed = review ?? round.ply
  const count = round.line.moves.length / 2
  const played = movesPlayed(round)
  const finished = turn(round) === 'finished'
  return <section className="controls" aria-label="Practice controls">
    <div className="play-as"><span>Play as</span>
      <div className="side-choice">
        {(['w', 'b'] as const).map(side => <button key={side} aria-pressed={round.side === side}
          className={'side side-' + side} onClick={() => { if (side !== round.side) start(side) }}>
          <Piece code={side + 'k'}/>{colorName(side)}
        </button>)}
      </div>
    </div>
    <div className="progress-area">
      <div className="progress-label">
        <span>{finished ? <Achievement mastered={masteredThisRun(round)}/> : 'Line progress'}</span>
        {earned > 0
          ? <span className="reward" role="status"><Pedro/>+{earned} pedro</span>
          : <span className="count"><b>{played}</b> / {count} moves</span>}
      </div>
      <div className="segments" role="progressbar" aria-label="Your moves" aria-valuemin={0} aria-valuenow={played} aria-valuemax={count}>
        {Array.from({ length: count }, (_,i) => <i key={i} className={i < played ? 'filled' : ''}/>)}
      </div>
    </div>
    <div className="history">
      <div className="tabs">
        <button aria-pressed={!info} onClick={() => setInfo(false)}><ListOrdered/>Moves</button>
        <button aria-pressed={info} onClick={() => setInfo(true)}><BookOpen/>Opening info</button>
        <div className="move-nav" role="group" aria-label="Move history">
          <button aria-label="Previous move" title="Previous move (←)" disabled={viewed === 0}
            onClick={() => step(-1)}><ArrowLeft/></button>
          <button aria-label="Next move" title="Next move (→)" disabled={viewed === round.ply}
            onClick={() => step(1)}><ArrowRight/></button>
        </div>
      </div>
      {info ? <About opening={round.line.opening}/> : <MoveList round={round} review={review} go={go}/>}
    </div>
    <div className="actions">
      {review !== null ? <button className="secondary return" onClick={() => go(null)}>Return to latest move <ArrowRight/></button>
        : <>
          {finished ? <button className="secondary" onClick={() => start(round.side === 'w' ? 'b' : 'w')}>
            <Piece code={round.side === 'w' ? 'bk' : 'wk'}/>Switch side
          </button> : <button className="secondary hint-button" onClick={hint}
            title={round.hint ? 'Show the move (H)' : 'Highlight the piece (H)'}
            disabled={turn(round) !== 'player' || round.hint === 'move'}>
            {round.hint
              ? <><Piece code={round.side + round.line.moves[round.ply].piece}/>{round.hint === 'piece' ? 'Show Move' : 'Move shown'}</>
              : <><Lightbulb className="bulb"/>Hint</>}
          </button>}
          <button className="secondary" onClick={() => start()}><RotateCcw/>{finished ? 'Play again' : 'Restart'}</button>
        </>}
      <div className="advance">
        <button className="primary" onClick={next}>Next opening<ArrowRight/></button>
        <button className="secondary random" title="Random opening" aria-label="Random opening" onClick={shuffle}><Shuffle/></button>
      </div>
    </div>
    <button onClick={help} className="help-link"><CircleHelp/> How to practice</button>
  </section>
}
