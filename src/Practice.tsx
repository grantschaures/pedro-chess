import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { BookOpen, ListOrdered, ArrowLeft, ArrowRight, ChevronDown, Lightbulb, RotateCcw, Shuffle, Check, CircleHelp } from 'lucide-react'
import { MoreOptions } from './MoreOptions'
import { Achievement } from './Achievement'
import type { Color } from 'chess.js'
import type { Opening } from './openings'
import { lineName, type Branch } from './repertoire'
import { folderPath, type OpeningFolder } from './folders'
import { isMastered, masteredThisRun, moveCount, movesPlayed, turn, type Round, type Score } from './trainer'
import { Piece } from './Piece'
import { Pedro } from './Pedro'
import { colorName } from './Board'

export function OpeningTitle({ opening, index, total, folder, branch, score, browse, requestReset }: {
  opening: Opening; index: number; total: number; folder?: OpeningFolder; branch?: Branch
  score: Score | undefined; browse: () => void; requestReset: () => void
}) {
  const { name } = opening
  const titleSize = name.length > 27 ? 'long full-title'
    : score && name.length > 22 ? 'long compact' : name.length > 18 ? 'long' : ''
  return <section className="opening-title">
    <div className="eyebrow">
      <BookOpen/>{folder || !branch ? 'Opening' : 'Line'} {index + 1} of {total}
      {folder && <a href={folderPath(folder)} title={folder.name}>(<span>{folder.name}</span>)</a>}
      {!folder && branch && <a href={branch.hash} title={branch.label}>(<span>{branch.label}</span>)</a>}
    </div>
    <MoreOptions className="opening-options" label="Opening options" actions={[
      { label: 'Reset progress for this opening', icon: RotateCcw, run: requestReset, danger: true },
    ]}/>
    <h1>
      <button onClick={browse} aria-label={'Choose opening, current opening ' + lineName(opening)}>
        <span className={titleSize}>{name.replace(': ', ':\n')}</span><ChevronDown/>
      </button>
      {score && <Achievement mastered={isMastered(score)} iconOnly/>}
    </h1>
    <div className={branch ? 'variation line-title' : 'variation'} title={opening.variation}>{opening.variation}</div>
  </section>
}

function MoveList({ round, review, go, playing }: Pick<Props, 'round' | 'review' | 'go' | 'playing'>) {
  const list = useRef<HTMLDivElement>(null)
  const { ply, line } = round
  const current = review ?? ply
  const rows = Math.ceil((line.moves.length + Number(playing)) / 2)
  useEffect(() => {
    const box = list.current
    const active = box?.querySelector<HTMLElement>('.active-row')
    if (!box || !active) return
    const delta = active.getBoundingClientRect().bottom - box.getBoundingClientRect().bottom
    if (delta > 0) box.scrollTop += delta
    if (active.getBoundingClientRect().top < box.getBoundingClientRect().top) box.scrollTop -= active.offsetHeight
  }, [current, rows])
  return <div className="moves" ref={list} aria-label="Move list">
    {Array.from({ length: rows }, (_, i) => {
      const active = Math.min(Math.floor((review === null ? ply : review - 1) / 2), rows - 1) === i
      return <div key={i} className={'move-row' + (active ? ' active-row' : '')}>
        <span className="number">{i + 1}.</span>
        {[2*i, 2*i + 1].map(n => {
          const m = line.moves[n]
          if (n === ply && review === null && (m || playing)) return <span key={n} className="waiting" aria-label={colorName(n % 2 ? 'b' : 'w') + ' to move'}/>
          if (n >= ply) return <span key={n} className="unplayed">–</span>
          return <button key={n} className={'notation' + (current === n + 1 ? ' latest' : '')}
            title={'View position after ' + m.san} onClick={() => go(n + 1 === ply ? null : n + 1)}>
            {m.san}{round.manualMoves[n] && <Check/>}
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
  bothColors: boolean
  playing: boolean
  earned: number
  review: number | null
  go: (to: number | null) => void
  undo?: () => void
  step: (direction: -1 | 1, pointerId?: number) => void
  start: (side?: Color) => void
  hint: () => void
  next: () => void
  shuffle: () => void
  help: () => void
}

export function Practice({ round, bothColors, review, go, undo, step, start, hint, earned, playing, next, shuffle, help }: Props) {
  const [info, setInfo] = useState(false)
  const viewed = review ?? round.ply
  const count = bothColors ? round.line.opening.moves.length : moveCount(round.line.opening, round.side)
  const unit = bothColors ? 'half-move' : 'move'
  const whiteOnly = !moveCount(round.line.opening, 'b')
  const played = bothColors ? Math.min(round.ply, count) : movesPlayed(round)
  const phase = turn(round, bothColors)
  const finished = phase === 'finished'
  const nextMove = round.line.moves[round.ply]
  function hold(event: PointerEvent<HTMLButtonElement>, direction: -1 | 1) {
    if (!event.isPrimary || event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    step(direction, event.pointerId)
  }
  return <section className="controls" aria-label="Practice controls">
    <div className="play-as"><span>Play as</span>
      <div className="side-choice">
        {(['w', 'b'] as const).map(side => <button key={side} aria-pressed={round.side === side}
          disabled={whiteOnly && side === 'b'} title={whiteOnly && side === 'b' ? 'Only White moves in this base line' : undefined}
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
          : <span className="count"><b>{played}</b> / {count} {unit}{count !== 1 && 's'}</span>}
      </div>
      <div className="segments" role="progressbar" aria-label={`Your ${unit}s`} aria-valuemin={0} aria-valuenow={played} aria-valuemax={count}>
        {Array.from({ length: count }, (_,i) => <i key={i} className={i < played ? 'filled' : ''}/>)}
      </div>
    </div>
    <div className="history">
      <div className="tabs">
        <button aria-pressed={!info} onClick={() => setInfo(false)}><ListOrdered/>Moves</button>
        <button aria-pressed={info} onClick={() => setInfo(true)}><BookOpen/>Opening info</button>
        <div className="move-nav" role="group" aria-label="Move history">
          {undo && <button className="undo" aria-label="Undo" title="Undo last move" onClick={undo}>
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
              <path d="M10 4a1 1 0 0 0-1.7-.7l-7 7a1 1 0 0 0 0 1.4l7 7A1 1 0 0 0 10 18v-4c6.2 0 9.2 1.5 12 6 .9-8.1-3.6-12-12-12Z"/>
            </svg>
          </button>}
          <button aria-label="Previous move" title="Previous move (←)" disabled={viewed === 0}
            onPointerDown={e => hold(e, -1)} onClick={e => { if (!e.detail) step(-1) }}><ArrowLeft/></button>
          <button aria-label="Next move" title="Next move (→)" disabled={viewed === round.ply}
            onPointerDown={e => hold(e, 1)} onClick={e => { if (!e.detail) step(1) }}><ArrowRight/></button>
        </div>
      </div>
      {info ? <About opening={round.line.opening}/> : <MoveList round={round} review={review} go={go} playing={playing}/>}
    </div>
    <div className="actions">
      {review !== null ? <button className="secondary return" onClick={() => go(null)}>Return to latest move <ArrowRight/></button>
        : <>
          {finished && whiteOnly ? <button className="secondary" disabled><Piece code="wk"/>White only</button>
          : finished ? <button className="secondary" onClick={() => start(round.side === 'w' ? 'b' : 'w')}>
            <Piece code={round.side === 'w' ? 'bk' : 'wk'}/>Switch side
          </button> : <button className="secondary hint-button" onClick={hint}
            title={round.hint ? 'Show the move (H)' : 'Highlight the piece (H)'}
            disabled={phase !== 'player' || round.hint === 'move'}>
            {phase === 'player' && round.hint
              ? <><Piece code={nextMove.color + nextMove.piece}/>{round.hint === 'piece' ? 'Show Move' : 'Move shown'}</>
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
