import { ArrowDownUp, Expand, Shrink, Check, X, Lightbulb, History } from 'lucide-react'
import type { Color, Move } from 'chess.js'
import { colorName } from './Board'
import { Piece } from './Piece'
import { Achievement } from './Achievement'
import { masteredThisRun, nextMoves, turn, type Round } from './trainer'

function Avatar({ human, primary }: { human: boolean; primary: boolean }) {
  return human ? <svg className="avatar" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="6" fill={primary ? '#87ad58' : '#508ac5'}/>
    <path fill={primary ? '#73964a' : '#3972ab'} d="M0 35 25 11 40 23v11q0 6-6 6H5Z"/>
    <circle cx="20" cy="14" r="8" fill="#f3f5e8"/>
    <path d="M5 40v-4c0-7 7-12 15-12s15 5 15 12v4" fill="#f3f5e8"/>
  </svg> : <svg className="avatar" viewBox="0 0 40 40" aria-hidden="true">
    <rect width="40" height="40" rx="6" fill="#647485"/>
    <path fill="#516173" d="m4 37 25-26 11 9v14q0 6-6 6H4"/>
    <path d="M20 12V6" stroke="#e8edf3" strokeWidth="2"/>
    <circle cx="20" cy="6" r="3" fill="#b9e484"/>
    <path d="M7 40v-2q0-5 5-5h16q5 0 5 5v2Z" fill="#d1dbe3"/>
    <rect x="3" y="16" width="34" height="11" rx="3" fill="#a8b6c4"/>
    <rect x="7" y="10" width="26" height="22" rx="6" fill="#eef2f5"/>
    <rect x="9" y="14" width="22" height="13" rx="5" fill="#2a3545"/>
    <path d="M15.5 19v3m9-3v3" stroke="#b6e982" strokeLinecap="round" strokeWidth="3.5"/>
  </svg>
}

type Game = { elo: number; playerTurn: boolean; result: string | null; retry?: () => void } | null

function Status({ round, review, game, bothColors }: { round: Round; review: boolean; game: Game; bothColors: boolean }) {
  const phase = turn(round, bothColors)
  if (review) return <span className="status neutral"><History/>Reviewing</span>
  if (game?.result) return <span className="status neutral">{game.result}</span>
  if (game?.retry) return <button className="status failure retry" onClick={game.retry}>Engine unavailable · Retry</button>
  if (!game && phase === 'finished') return <span className="status">{round.line.live
    ? <><Check/>Line complete</> : <Achievement mastered={masteredThisRun(round)}/>}</span>
  if (phase === 'player' && round.error) return <span className="status failure"><X/>{round.line.live ? 'Not a variation' : 'Different line'} · Try again</span>
  if (phase === 'player' && round.hint === 'move') {
    const choices = nextMoves(round)
    if (choices.length > 1) return <span className="status yellow"><Lightbulb/>{choices.length} moves shown</span>
    const move = choices[0]
    return <span className="status yellow"><Lightbulb/>{move.from} → {move.to}</span>
  }
  if (bothColors && phase === 'player') {
    return <span className="status"><i/>{colorName(nextMoves(round)[0].color)} to move</span>
  }
  if (phase === 'computer' && round.ply) return <span className="status"><Check/>Correct!</span>
  return (game ? game.playerTurn : phase === 'player') ? <span className="status"><i/>Your turn</span> :
    <span className="status neutral"><i/>Computer’s turn</span>
}

export function Player({ round, color, history, whiteLead, review, game, bothColors, top, flip, expand, expanded }: {
  round: Round; color: Color; history: Move[]; whiteLead: number; review: boolean; top: boolean
  game: Game
  bothColors: boolean
  flip: () => void; expand: () => void; expanded: boolean
}) {
  const primary = color === round.side
  const human = primary || bothColors
  const captures = history.filter(m => m.color === color && m.captured)
  const lead = color === 'w' ? whiteLead : -whiteLead
  const label = expanded ? 'Exit focus mode' : 'Focus mode'
  return <div className={'player ' + (top ? 'top' : 'bottom')}>
    <Avatar human={human} primary={primary}/>
    <b>{human ? 'You' : 'Computer'}</b>
    {!human && game && <small>{game.elo} Elo</small>}
    <span className={'color-dot ' + color} role="img" aria-label={colorName(color)} title={colorName(color)}/>
    <span className="captures">
      <span className="captured-pieces">
        {captures.map((move,i) => <span key={i}><Piece code={(color === 'w' ? 'b' : 'w') + move.captured}/></span>)}
      </span>
      {lead > 0 && <span className="material-lead" title={colorName(color) + ' material advantage'}>+{lead}</span>}
    </span>
    {top ? <div className="board-tools">
      <button className="icon-btn" aria-label="Flip board" title="Flip board (F)" onClick={flip}><ArrowDownUp/></button>
      <button className="icon-btn" aria-label={label} title={label} onClick={expand}>{expanded ? <Shrink/> : <Expand/>}</button>
    </div> : <div role="status"><Status round={round} review={review} game={game} bothColors={bothColors}/></div>}
  </div>
}
