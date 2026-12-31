import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, ChartNoAxesColumn, ChevronRight, CircleHelp, Lightbulb, MousePointer2,
  Eye, RotateCcw, Search, Settings, Shuffle, Store as StoreIcon, Target, X } from 'lucide-react'
import type { Color } from 'chess.js'
import { openings } from './openings'
import { isMastered, scoreFor, type Progress, type Score } from './trainer'
import type { Product } from './catalog'
import { Achievement } from './Achievement'
import { Pedro } from './Pedro'
import { Piece } from './Piece'
import { type Preferences } from './Board'

type Collection = 'openings' | 'progress'
export type Page = 'practice' | 'store' | Collection
export type Panel = Collection | 'help' | 'settings' | 'reset'
export type Show = (panel: Panel) => void
const titles = { openings: 'Opening library', progress: 'Your progress', store: 'Store', preview: 'Preview',
  settings: 'Settings', help: 'How to practice', reset: 'Reset progress?' }
const icons = { openings: BookOpen, progress: ChartNoAxesColumn, store: StoreIcon, preview: Eye,
  settings: Settings, help: CircleHelp, reset: RotateCcw }
export const pedroDescription = 'Earn one pedro per move the first time you master an opening.'

export function Header({ page, show, coins }: { page: Page; show: Show; coins: number }) {
  return <header className="site-head">
    <div className="head-inner">
      <a className="brand" href="#practice" aria-label="Pedro Chess home">
        <img src="/knight.svg" alt="" /><span>Pedro Chess</span>
      </a>
      <nav aria-label="Main navigation">
        <a href="#practice" aria-current={page === 'practice' ? 'page' : undefined}><Target/>Practice</a>
        <a href="#openings" aria-current={page === 'openings' ? 'page' : undefined}><BookOpen/>Openings</a>
        <a href="#progress" aria-current={page === 'progress' ? 'page' : undefined}><ChartNoAxesColumn/>Progress</a>
        <a href="#store" aria-current={page === 'store' ? 'page' : undefined}><StoreIcon/>Store</a>
      </nav>
      <div className="head-tools">
        <button className="balance" aria-label={coins + ' pedro, view progress'} title={coins + ' pedro · View progress'}
          onClick={() => show('progress')}>
          <Pedro/><strong>{coins}</strong><span>pedro</span>
        </button>
        <button className="icon-btn help-btn" aria-label="How to practice" title="How to practice" onClick={() => show('help')}><CircleHelp/></button>
        <button className="icon-btn" aria-label="Settings" title="Settings" onClick={() => show('settings')}><Settings/></button>
      </div>
    </div>
  </header>
}

export function CollectionPage({ page, children }: { page: Collection | 'store'; children: ReactNode }) {
  const Icon = icons[page]
  useEffect(() => {
    const previous = document.title
    document.title = 'Pedro Chess · ' + titles[page]
    return () => { document.title = previous }
  }, [page])

  return <main className={'collection-page ' + page}>
    <div className="page-heading">
      <h1><Icon/>{titles[page]}</h1>
      <a href="#practice"><ArrowLeft/>Back to practice</a>
    </div>
    {children}
  </main>
}

export function Modal({ panel, close, children, title }: {
  panel: Panel | 'preview'; close: () => void; children: ReactNode; title?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const Icon = icons[panel]
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    if (panel === 'openings') dialog.querySelector('input')?.focus()
    return () => dialog.close()
  }, [panel])

  return <dialog className={'modal ' + panel} ref={ref} aria-labelledby="modal-title" onCancel={close}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div className="modal-content">
      <div className="modal-top">
        <h2 id="modal-title"><Icon/>{title ?? titles[panel]}</h2>
        <button className="icon-btn" onClick={close} aria-label="Close"><X/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function ResetProgress({ name, cancel, confirm }: { name: string; cancel: () => void; confirm: () => void }) {
  return <>
    <p>This will restart <strong>{name}</strong> and clear its runs and achievements for both White and Black.</p>
    <p>You’ll keep your pedro. Each color can earn its reward only once.</p>
    <div className="reset-actions">
      <button className="secondary" onClick={cancel}>Cancel</button>
      <button className="confirm-reset" onClick={confirm}>Reset progress</button>
    </div>
  </>
}

type Selection = (index: number, side?: Color) => void
const filters = [
  ['all', 'All'], ['e4', '1. e4'], ['d4', '1. d4'], ['other', 'Other'],
]
function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
}

function scoreMark(score: Score | undefined) {
  return score ? <Achievement mastered={isMastered(score)} iconOnly/> : '–'
}

function LibraryResult({ side, score }: { side: 'White' | 'Black'; score?: Score }) {
  const label = side + ' · ' + resultLabel(score)
  return <span role="img" aria-label={label} title={label}>{scoreMark(score)}</span>
}

export function Library({ choose, index, shuffle, progress, alphabetical }: {
  choose: Selection; index: number; shuffle: () => void; progress: Progress; alphabetical: boolean
}) {
  const [query, search] = useState('')
  const [group, filter] = useState('all')
  const matches = openings.filter(o => (group === 'all' || o.group === group) &&
    normalize([o.name, o.variation, o.eco].join(' ')).includes(normalize(query)))
  if (alphabetical) matches.sort((a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' }))

  return <>
    <label className="search">
      <Search />
      <input type="search" aria-label="Search openings" placeholder="Search name, variation or ECO"
        value={query} onChange={e => search(e.target.value)}/>
    </label>
    <div className="filters">
      {filters.map(([key, label]) => <button key={key} aria-pressed={group === key} onClick={() => filter(key)}>
        {label} <small>{key === 'all' ? openings.length : openings.filter(o => o.group === key).length}</small>
      </button>)}
      <button className="icon-btn" title="Random opening" aria-label="Random opening" onClick={shuffle}><Shuffle/></button>
    </div>
    <div className="collection" key={group + query}>
      {matches.map(o => {
        const i = openings.indexOf(o)
        const white = scoreFor(progress, o, 'w')
        const black = scoreFor(progress, o, 'b')
        return <button key={o.id} className="choice" aria-current={index === i} onClick={() => choose(i)}>
          <span className="eco">{o.eco}</span>
          <span className="choice-info"><b>{o.name}</b><span>{o.variation} · {o.moves.length / 2} moves</span></span>
          {(white || black) && <span className="choice-scores">
            <LibraryResult side="White" score={white}/>
            <LibraryResult side="Black" score={black}/>
          </span>}
          <ChevronRight/>
        </button>
      })}
      {!matches.length && <div className="no-match">No openings found.
        <button className="text-btn" onClick={() => { search(''); filter('all') }}>Show all openings</button>
      </div>}
    </div>
  </>
}

function resultLabel(score: Score | undefined) {
  if (!score) return 'Unplayed'
  const level = isMastered(score) ? 'Mastered' : 'Completed'
  return level + ' · ' + score.completions + (score.completions === 1 ? ' run' : ' runs')
    + (score.pedro ? ' · ' + score.pedro + ' pedro earned' : '')
}

export function Stats({ progress, choose, coins }: { progress: Progress; choose: Selection; coins: number }) {
  const played = openings.filter(o => scoreFor(progress, o, 'w') || scoreFor(progress, o, 'b')).length
  const scores = Object.values(progress)
  return <>
    <div className="totals">
      <div><strong>{played}<small> / {openings.length}</small></strong>Openings</div>
      <div><strong>{scores.reduce((t,s) => t + s.completions, 0)}</strong>Total runs</div>
      <div><strong>{scores.filter(isMastered).length}</strong>Mastered lines</div>
    </div>
    <div className="pedro-summary">
      <strong><Pedro/>{coins} pedro</strong>
      <p>{pedroDescription}</p>
    </div>
    <div className="legend">
      <dl>
        <dt><Achievement mastered={false}/></dt>
        <dd>Finished with a mistake or a hint.</dd>
        <dt><Achievement mastered/></dt>
        <dd>Finished without mistakes or hints.</dd>
      </dl>
      <span>Choose a side to practice.</span>
    </div>
    <div className="score-row score-head"><span>Opening</span><span>White</span><span>Black</span></div>
    <div className="collection">
      {openings.map((o, index) => <div key={o.id} className="score-row">
        <span>{o.name}</span>
        {(['w', 'b'] as const).map(c => {
          const score = scoreFor(progress, o, c)
          const label = o.name + ' as ' + (c === 'w' ? 'White' : 'Black') + ' · ' + resultLabel(score)
          return <button key={c} title={label} aria-label={label} onClick={() => choose(index, c)}>
            {scoreMark(score)}
          </button>
        })}
      </div>)}
    </div>
  </>
}

export function Options({ value, change, owned }: {
  value: Preferences; change: (v: Preferences) => void; owned: Product[]
}) {
  const themes = owned.filter(item => item.kind === 'theme')
  const skins = owned.filter(item => item.kind === 'skin')
  return <div className="options">
    <h3>{themes.length > 3 ? 'Board background' : 'Board color'}</h3>
    <div className="themes">
      {themes.map(item => <button className={item.id} key={item.id}
        aria-pressed={value.theme === item.id} onClick={() => change({ ...value, theme: item.id })}>
        <span className="swatch"/>{item.name}
      </button>)}
    </div>
    <h3>Piece skin</h3>
    <div className="themes" role="group" aria-label="Piece skin">
      {skins.map(item => <button key={item.id} aria-pressed={value.skin === item.id}
        onClick={() => change({ ...value, skin: item.id })}>
        <span className="skin-swatch" aria-hidden="true">
          <Piece code="bn" skin={item.id}/>
          <Piece code="wq" skin={item.id}/>
        </span>
        {item.name}
      </button>)}
    </div>
    {([['coordinates', 'Board coordinates'], ['showLegal', 'Show legal moves'],
      ['animation', 'Animate moves'], ['sounds', 'Sounds'],
      ['sortOpeningsAlphabetically', 'Sort openings alphabetically']] as const)
      .map(([key, name]) => <label className="option" key={key}>
        {name}<input type="checkbox" checked={value[key]} onChange={() => change({ ...value, [key]: !value[key] })}/>
      </label>)}
    <label className="option">Starting color
      <select value={value.startingColor} onChange={e => change({ ...value, startingColor: e.target.value as Preferences['startingColor'] })}>
        <option value="last">Last played</option>
        <option value="w">White</option>
        <option value="b">Black</option>
        <option value="random">Random</option>
      </select>
    </label>
    <label className="option">Computer reply
      <select value={value.speed} onChange={e => change({ ...value, speed: Number(e.target.value) })}>
        <option value="250">Quick</option><option value="550">Normal</option><option value="1100">Slow</option>
      </select>
    </label>
  </div>
}

export function Help() {
  return <div className="help-content">
    <h3><BookOpen/> Pick an opening</h3>
    <p>Click the opening name to browse all {openings.length} drills. Each one follows a specific variation. Choose White to move first or Black to let the computer start.</p>
    <h3><MousePointer2/> Play the line</h3>
    <p>Drag a piece or click its starting and ending squares. To castle, move the king two squares. A red square means the move is illegal. A red X means the move is legal but outside this line.</p>
    <h3><Lightbulb/> Learn the moves</h3>
    <p>Hint highlights the piece to move. Show Move adds an arrow to its destination. You can also press H once for the piece and again for the arrow.</p>
    <p>Opening info explains the position. Click a recorded move or use the left and right arrows to review played moves. Return to the latest position to continue.</p>
    <h3><Achievement mastered={false}/></h3>
    <p>Finish the line after a mistake or a hint to earn a checkmark. Both illegal moves and moves outside the line count as mistakes.</p>
    <h3><Achievement mastered/></h3>
    <p>Play the entire line without mistakes or hints to earn a star. {pedroDescription} White and Black earn separately.</p>
    <div className="shortcuts"><kbd>H</kbd> Hint <kbd>F</kbd> Flip <kbd>← →</kbd> Review moves <kbd>Enter</kbd> Select</div>
    <footer>Dedicated to Pedro</footer>
  </div>
}
