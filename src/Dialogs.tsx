import { useEffect, useRef, useState, Fragment, type ReactNode } from 'react'
import { ArrowLeft, BookOpen, ChartNoAxesColumn, ChevronDown, CircleHelp, Crown, Folder, Info, Lightbulb, MousePointer2,
  Eye, RotateCcw, Settings, Store as StoreIcon, Target, X } from 'lucide-react'
import type { Color } from 'chess.js'
import { openings, type Opening } from './openings'
import { familyBranch, lineName, repertoire } from './repertoire'
import { isMastered, moveCount, scoreFor, type Progress, type Score } from './trainer'
import type { Product } from './catalog'
import { Achievement } from './Achievement'
import { MoreOptions } from './MoreOptions'
import { Pedro } from './Pedro'
import { Piece } from './Piece'
import { type Preferences } from './Board'
import { eloMarks } from './continuation'
import { depthMarks } from './evaluation'

type Collection = 'openings' | 'progress'
export type Page = 'practice' | 'store' | Collection
export type Panel = Collection | 'help' | 'settings' | 'reset' | 'promotion' | 'modes'
export type Show = (panel: Panel) => void
const titles = { openings: 'Opening library', progress: 'Your progress', store: 'Store', preview: 'Preview', promotion: 'Promote pawn', leave: 'Leave this game?',
  modes: 'Practice modes', classic: 'Switch to Classic?',
  settings: 'Settings', help: 'How to practice', reset: 'Reset progress?', folder: 'Add Folder', deleteFolder: 'Delete folder?' }
const icons = { openings: BookOpen, progress: ChartNoAxesColumn, store: StoreIcon, preview: Eye, promotion: Crown, leave: CircleHelp,
  modes: Info, classic: BookOpen,
  settings: Settings, help: CircleHelp, reset: RotateCcw, folder: Folder, deleteFolder: Folder }
export const pedroDescription = 'Earn one pedro per move the first time you master an opening.'

export type PracticeMode = 'openings' | 'vision'

export function Header({ page, show, coins, mode, selectMode, libraryPath }: {
  libraryPath: string
  page: Page; show: Show; coins: number; mode: PracticeMode; selectMode: (mode: PracticeMode) => void
}) {
  return <header className="site-head">
    <div className="head-inner">
      <a className="brand" href="#practice" aria-label="Pedro Chess home">
        <img src="/knight.svg" alt="" /><span>Pedro Chess</span>
      </a>
      <nav aria-label="Main navigation">
        <div className="practice-tab">
          <a href="#practice" aria-current={page === 'practice' ? 'page' : undefined}><Target/>Practice</a>
          <MoreOptions className="practice-picker" label="Practice mode" icon={ChevronDown} actions={[
            { label: 'Openings', icon: BookOpen, selected: mode === 'openings', run: () => selectMode('openings') },
            { label: 'Vision', icon: Eye, selected: mode === 'vision', run: () => selectMode('vision') },
          ]}/>
        </div>
        <a href={libraryPath} aria-current={page === 'openings' ? 'page' : undefined}><BookOpen/>Openings</a>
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

export function CollectionPage({ page, children, heading, title = titles[page] }: {
  page: Collection | 'store'; children: ReactNode; heading?: ReactNode; title?: string
}) {
  const Icon = icons[page]
  useEffect(() => {
    const previous = document.title
    document.title = 'Pedro Chess · ' + title
    return () => { document.title = previous }
  }, [title])

  return <main className={'collection-page ' + page}>
    <div className="page-heading">
      {heading ?? <>
        <h1><Icon/>{title}</h1>
        <a href="#practice"><ArrowLeft/>Back to practice</a>
      </>}
    </div>
    {children}
  </main>
}

export function Modal({ panel, close, children, title, label }: {
  panel: Panel | 'preview' | 'folder' | 'deleteFolder' | 'leave' | 'classic'; close: () => void; children: ReactNode; title?: ReactNode; label?: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const Icon = icons[panel]
  useEffect(() => {
    const dialog = ref.current!
    dialog.showModal()
    if (panel === 'openings' || panel === 'folder') dialog.querySelector('input')?.focus()
    if (panel === 'openings') {
      dialog.querySelector('.choice[aria-current=true]')?.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    return () => dialog.close()
  }, [panel])

  const confirmation = panel === 'reset' || panel === 'deleteFolder' || panel === 'leave' || panel === 'classic'
  return <dialog className={'modal ' + (confirmation ? 'confirmation ' + panel : panel)} ref={ref} aria-labelledby="modal-title" onCancel={close}
    onClick={event => { if (event.target === ref.current) close() }}>
    <div className="modal-content">
      <div className="modal-top">
        <h2 id="modal-title" aria-label={label}><Icon/>{title ?? titles[panel]}</h2>
        <button className="icon-btn" onClick={close} aria-label="Close"><X/></button>
      </div>
      {children}
    </div>
  </dialog>
}

export function PracticeModes() {
  return <dl className="mode-descriptions">
    <dt>Classic</dt><dd>Practice a specific variation or base line opening.</dd>
    <dt>General</dt><dd>Practice a randomly selected variation of a chosen base line.</dd>
    <dt>Freestyle</dt><dd>Practice a randomly selected base line and variation.</dd>
  </dl>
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

type Selection = (opening: Opening, side?: Color) => void

export function scoreMark(score: Score | undefined) {
  return score ? <Achievement mastered={isMastered(score)} iconOnly/> : '–'
}

export function resultLabel(score: Score | undefined) {
  if (!score) return 'Unplayed'
  const level = isMastered(score) ? 'Mastered' : 'Completed'
  return level + ' · ' + score.completions + (score.completions === 1 ? ' run' : ' runs')
    + (score.pedro ? ' · ' + score.pedro + ' pedro earned' : '')
}

export function Stats({ progress, choose, coins }: { progress: Progress; choose: Selection; coins: number }) {
  const [expanded, expand] = useState<string>()
  const practiced = (o: Opening) => scoreFor(progress, o, 'w') || scoreFor(progress, o, 'b')
  const played = repertoire.filter(practiced).length
  function sides(o: Opening) {
    return (['w', 'b'] as const).map(c => {
      if (!moveCount(o, c)) return <button key={c} disabled title="Only White moves in this base line"
        aria-label={o.name + ' is White only'}>–</button>
      const score = scoreFor(progress, o, c)
      const label = lineName(o) + ' as ' + (c === 'w' ? 'White' : 'Black') + ' · ' + resultLabel(score)
      return <button key={c} title={label} aria-label={label} onClick={() => choose(o, c)}>
        {scoreMark(score)}
      </button>
    })
  }
  const scores = Object.values(progress)
  return <>
    <div className="totals">
      <div><strong>{played}<small> / {repertoire.length}</small></strong>Lines practiced</div>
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
      {openings.map(o => {
        const family = familyBranch(o.familyId)
        const open = o.id === expanded
        return <Fragment key={o.id}>
          <div className="score-row">
            <button className="score-family" aria-expanded={open} onClick={() => expand(open ? undefined : o.id)}>
              <ChevronDown/><span>{o.name}<small>{family.lines.filter(practiced).length} / {family.lines.length} variations practiced</small></span>
            </button>
            {sides(o)}
          </div>
          {open && family.lines.map(line => <div className="score-row score-line" key={line.id}>
            <span>{line.variation}</span>{sides(line)}
          </div>)}
        </Fragment>
      })}
    </div>
  </>
}

function EngineSlider({ title, label, value, marks, step, enabled, onChange, display, valueText }: {
  title: string; label: string; value: number; marks: number[]; step: number; enabled: boolean
  onChange: (value: number) => void; display?: string; valueText?: string
}) {
  const min = marks[0]
  const max = marks[marks.length - 1]
  const position = (n: number) => (n - min) / (max - min) * 100 + '%'
  return <div className="engine-level" aria-disabled={!enabled}>
    <div className="engine-heading"><b>{title}</b><span>{display ?? value}</span></div>
    <div className="elo-track">
      <div className="elo-fill" style={{ width: position(value) }}/>
      {marks.map(n => <span key={n} aria-hidden="true" style={{ left: position(n) }}>{n}</span>)}
      <input type="range" min={min} max={max} step={step} value={value} disabled={!enabled}
        aria-label={label} aria-valuetext={valueText} onChange={e => onChange(e.target.valueAsNumber)}/>
    </div>
  </div>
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
      .map(([key, name]) => <label key={key} className="option">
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
    <label className="option">Make moves for both colors
      <input type="checkbox" checked={value.bothColors} onChange={e => change({ ...value, bothColors: e.target.checked })}/>
    </label>
    <label className="option">Computer reply speed
      <select value={value.speed} onChange={e => change({ ...value, speed: Number(e.target.value) })}>
        <option value="250">Quick</option><option value="550">Normal</option><option value="1100">Slow</option>
      </select>
    </label>
    <label className="option">Continue game against computer
      <input type="checkbox" checked={value.continueGame} onChange={e => change({ ...value, continueGame: e.target.checked })}/>
    </label>
    <EngineSlider title="Engine" label="Computer Elo" marks={eloMarks} value={value.engineElo}
      step={50} enabled={value.continueGame} display={'≈ ' + value.engineElo + ' Elo'}
      valueText={value.engineElo + ' Elo (estimated)'} onChange={engineElo => change({ ...value, engineElo })}/>
    <label className="option">Evaluation bar
      <input type="checkbox" checked={value.evaluationBar} onChange={e => change({ ...value, evaluationBar: e.target.checked })}/>
    </label>
    <EngineSlider title="Search depth" label="Stockfish search depth"
      marks={depthMarks} value={value.evaluationDepth} step={1} enabled={value.evaluationBar}
      onChange={evaluationDepth => change({ ...value, evaluationDepth })}/>
    <label className="option">Allow take-backs
      <input type="checkbox" checked={value.allowTakeBacks} onChange={e => change({ ...value, allowTakeBacks: e.target.checked })}/>
    </label>
    <label className="option">Accuracy-adjusted personal best (Vision)
      <input type="checkbox" checked={value.showAdjustedVisionBest}
        onChange={e => change({ ...value, showAdjustedVisionBest: e.target.checked })}/>
    </label>
  </div>
}

export function Help({ mode }: { mode: PracticeMode }) {
  if (mode === 'vision') return <div className="help-content">
    <h3><Eye/> Set up a drill</h3>
    <p>Choose the targets, board orientation, and time. You can show coordinates and pieces for reference. Press Start for a countdown. The clock starts with the first target.</p>
    <h3><MousePointer2/> Find the target</h3>
    <p>For a number, click anywhere on that horizontal rank. For a letter, click anywhere on that vertical file. For a coordinate like e4, click the exact square.</p>
    <h3><Target/> Beat your best</h3>
    <p>Each correct answer scores one point. A missed guess appears crossed out beside the correct answer. To set a personal best, finish the full timer with at least two correct answers for every miss.</p>
    <p>Vision saves both your highest correct count and your highest accuracy-adjusted score. The adjusted score multiplies your correct count by the fraction of guesses you got right. Choose which best to display in Settings.</p>
    <footer>Dedicated to Pedro</footer>
  </div>
  return <div className="help-content">
    <h3><BookOpen/> Pick an opening</h3>
    <p>Click the opening name to browse {openings.length} base lines. Some end after White’s first move. Select Variations for longer drills.</p>
    <h3><MousePointer2/> Play the line</h3>
    <p>Drag a piece or click its starting and ending squares. To castle, move the king two squares. A red X marks a legal move outside the opening line.</p>
    <h3><Lightbulb/> Learn the moves</h3>
    <p>Press Hint or H once to highlight the pieces you can move and again to see their destinations. General and Freestyle show all matching moves.</p>
    <p>Opening info explains the position. Click a recorded move or use the left and right arrows to review played moves. Return to the latest position to continue.</p>
    <h3><Achievement mastered={false}/></h3>
    <p>Finish a Classic line with a mistake or hint to earn a checkmark.</p>
    <h3><Achievement mastered/></h3>
    <p>Play a Classic line without mistakes or hints to earn a star. {pedroDescription} White and Black earn separately.</p>
    <div className="shortcuts"><kbd>H</kbd> Hint <kbd>F</kbd> Flip <kbd>← →</kbd> Review moves <kbd>Enter</kbd> Select</div>
    <footer>Dedicated to Pedro</footer>
  </div>
}
