import { lazy, StrictMode, Suspense, useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { bindMoveNavigation } from './moveKeys'
import type { LibraryFilters, LibraryView } from './Library'
import { createRoot } from 'react-dom/client'
import type { Color, Move, Square } from 'chess.js'
import { openings, type Opening } from './openings'
import { lineName, parentOf, practiceLines, type Branch } from './repertoire'
import { deleteFolder, orderedOpenings, randomOpening, saveFolder, type FolderStore, type OpeningFolder } from './folders'
import { advance, balance, currentBoard, materialBalance, moveCount, moveSlides, prepareLine, record, resetOpeningProgress, scoreFor, start, startingSide, turn, type Progress, type Round } from './trainer'
import { Board, defaults } from './Board'
import { Piece, SkinContext } from './Piece'
import { appendMove, gameState, takeBack } from './continuation'
import { requestReply } from './engine'
import { availablePedro, buy, catalog, owns, type Product, type Purchases } from './catalog'
import { Player } from './Players'
import { OpeningTitle, Practice } from './Practice'
import { useSounds } from './useSounds'
import type { Best } from './visionDrills'
import { CollectionPage, Header, Help, Modal, Options, ResetProgress, Stats, type Page, type Panel, type PracticeMode } from './Dialogs'
import './style.css'
import './store.css'
import './folders.css'

const Store = lazy(() => import('./Store'))
const Vision = lazy(() => import('./Vision'))
const PageScrollbar = lazy(() => import('./PageScrollbar'))
const LibraryPage = lazy(() => import('./Library').then(m => ({ default: m.LibraryPage })))
const LibraryPopup = lazy(() => import('./Library').then(m => ({ default: m.LibraryPopup })))
const MasteryCelebration = lazy(() => import('./MasteryCelebration'))
const EvaluationBar = lazy(() => import('./EvaluationBar'))
const emptyProgress: Progress = {}
const emptyBests: Record<string, Best> = {}
const progressKey = 'trainer.progress'
const preferencesKey = 'trainer.preferences'
const lastColorKey = 'trainer.lastColor'
const purchasesKey = 'trainer.purchases'
const emptyPurchases: Purchases = {}
const foldersKey = 'trainer.folders'
const emptyFolders: FolderStore = { folders: [] }

function currentPage(hash: string): Page {
  const route = hash.slice(1).split('/')[0]
  return route === 'openings' || route === 'progress' || route === 'store' ? route : 'practice'
}

// This stable ref runs only when Practice mounts. Show restored moves and rewards
// in their final positions before paint, leaving subsequent animations alone.
function settlePractice(page: HTMLElement | null) {
  page?.querySelectorAll('.moving, .mark, .reward').forEach(element => {
    element.getAnimations().forEach(animation => animation.finish())
  })
}

function readStored<T extends object>(key: string, fallback: T): T {
  try {
    const stored = JSON.parse(localStorage.getItem(key) || '{}')
    if (key === preferencesKey && 'alwaysStartWhite' in stored) {
      stored.startingColor ??= stored.alwaysStartWhite ? 'w' : 'last'
      delete stored.alwaysStartWhite
    }
    return { ...fallback, ...stored }
  } catch {
    return fallback
  }
}

function useStored<T extends object>(key: string, initial: T) {
  const [value, setValue] = useState<T>(() => readStored(key, initial))
  const save = useCallback((next: T) => {
    setValue(next)
    try { localStorage.setItem(key, JSON.stringify(next)) }
    catch { /* Drills still work if browser storage is unavailable. */ }
  }, [key])

  useEffect(() => {
    function sync(event: StorageEvent) {
      if (event.key === key || event.key === null) setValue(readStored(key, initial))
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [key, initial])
  return [value, save] as const
}

function App() {
  const [preferences, change] = useStored(preferencesKey, defaults)
  const [bests, saveBests] = useStored('trainer.vision', emptyBests)
  const [progress, save] = useStored(progressKey, emptyProgress)
  const [purchases, savePurchases] = useStored(purchasesKey, emptyPurchases)
  const [folderStore, saveFolders] = useStored(foldersKey, emptyFolders)
  const [practiceFolderId, setPracticeFolderId] = useState<string>()
  const [practiceBranch, setPracticeBranch] = useState<Branch>()
  const coins = availablePedro(progress, purchases)
  const owned = catalog.filter(item => owns(purchases, item))
  const settings = { ...preferences }
  for (const kind of ['skin', 'theme'] as const) {
    if (!owned.some(item => item.kind === kind && item.id === settings[kind])) settings[kind] = defaults[kind]
  }
  const [earned, setEarned] = useState<number | null>(null)
  const [celebrating, setCelebrating] = useState(false)
  const dismissCelebration = useCallback(() => setCelebrating(false), [])
  const [hash, setHash] = useState(() => window.location.hash)
  const page = currentPage(hash)
  const libraryFilters = useRef<LibraryFilters>({ group: 'all', query: '' })
  const [lastLibrary, rememberLibrary] = useState<LibraryView>()
  const [panel, show] = useState<Panel | { opening: Opening; color?: Color } | null>(null)
  const [promotions, setPromotions] = useState<Move[]>([])
  const [engineFailed, setEngineFailed] = useState(false)
  const [round, setRound] = useState(() => {
    const last = readStored(lastColorKey, { side: 'w' }).side === 'b' ? 'b' : 'w'
    return start(prepareLine(openings[0]), startingSide(settings.startingColor, last))
  })
  const [cursor, setCursor] = useState<{ from: number; to: number } | null>(null)
  const [rewind, setRewind] = useState<{ before: Round; after: Round; from: number }>()
  const review = cursor?.to ?? null
  const [flipped, flip] = useState(false)
  const [focus, expand] = useState(false)
  const [run, reset] = useState(0)
  const recorded = useRef(-1)
  const { side, line, ply, hint, error } = round
  const lastChosenSide = useRef(side)
  const whiteOnly = !moveCount(line.opening, 'b')
  const alphabetical = settings.sortOpeningsAlphabetically
  const practiceFolder = folderStore.folders.find(f => f.id === practiceFolderId && f.openingIds.includes(line.opening.id))
  const sequence = useMemo(() => practiceFolder ? orderedOpenings(practiceFolder, alphabetical)
    : practiceLines(practiceBranch, alphabetical), [practiceFolder, alphabetical, practiceBranch])
  const index = sequence.indexOf(line.opening)
  const name = line.opening.name
  const multiline = name.length > 32
  const { bothColors } = settings
  const phase = turn(round, bothColors)
  const restored = useMemo(() => settings.allowTakeBacks ? takeBack(round) : round, [settings.allowTakeBacks, round])
  // Undo commits the new game immediately. Only the animation needs the discarded moves.
  const frame = rewind?.after === round ? rewind : undefined
  const reversingReply = !!frame && frame.from === ply + 2
  const displayed = frame?.before ?? round
  const viewed = frame ? frame.from - 1 : review ?? ply
  const slides = moveSlides(displayed.line, frame?.from ?? cursor?.from ?? viewed - 1, viewed)
  const board = useMemo(() => currentBoard(displayed, viewed), [displayed, viewed])
  const whiteLead = useMemo(() => materialBalance(board), [board])
  const history = displayed.line.moves.slice(0, viewed)
  const last = history.at(-1)
  const other = side === 'w' ? 'b' : 'w'
  const bottom = flipped ? other : side
  const [mode, setMode] = useState<PracticeMode>('openings')
  const practicing = page === 'practice' && mode === 'openings'
  const extended = ply > line.opening.moves.length
  // Wait for scoring and any first-mastery overlay before starting the engine.
  const game = useMemo(() => earned !== null && !celebrating && (settings.continueGame || extended)
    ? gameState(line) : null, [earned, celebrating, settings.continueGame, extended, line])
  const playing = !!game && settings.continueGame && !game.result
  const live = practicing && !panel && review === null && !celebrating && !reversingReply
  const enabled = live && (phase === 'player' || (playing && game.color === side))
  const suggestion = phase === 'player' && hint && review === null ? line.moves[ply] : undefined

  const playSound = useSounds(round, settings.sounds)

  useEffect(() => {
    function navigate() {
      if (page === 'openings') {
        rememberLibrary(currentPage(window.location.hash) === 'openings' ? undefined
          : { hash, ...libraryFilters.current, scroll: window.scrollY })
      }
      setCelebrating(false)
      setHash(window.location.hash)
      show(null)
      expand(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [page, hash])

  useEffect(() => {
    if (!practicing || whiteOnly) return
    lastChosenSide.current = side
    try { localStorage.setItem(lastColorKey, JSON.stringify({ side })) }
    catch { /* The current round still remembers the side without storage. */ }
  }, [side, practicing, whiteOnly])

  function go(to: number | null) {
    setCelebrating(false)
    setRewind(undefined)
    setCursor(to === null ? null : { from: viewed, to })
  }

  function undo() {
    setCursor(null)
    setEngineFailed(false)
    setRound(restored)
    const animate = settings.animation && !window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setRewind({ before: round, after: restored, from: animate ? ply : restored.ply + 1 })
  }

  useEffect(() => {
    if (!frame || !reversingReply) return
    const timer = window.setTimeout(() => setRewind({ ...frame, from: frame.from - 1 }), 150)
    return () => window.clearTimeout(timer)
  }, [frame, reversingReply])

  function step(direction: -1 | 1) {
    if (reversingReply) return false
    const next = viewed + direction
    if (next < 0 || next > ply) return false
    go(next === ply ? null : next)
    return next > 0 && next < ply
  }

  const navigation = useRef<ReturnType<typeof bindMoveNavigation> | null>(null)
  const stepHistory = useEffectEvent(step)
  useEffect(() => {
    if (!practicing || panel || !ply) return
    const controls = bindMoveNavigation(window, stepHistory)
    navigation.current = controls
    return () => {
      controls.close()
      navigation.current = null
    }
  }, [practicing, panel, ply, run])

  function selectMode(next: PracticeMode) {
    setCelebrating(false)
    setMode(next)
    if (page !== 'practice') window.location.hash = 'practice'
  }

  function choose(opening: Opening, color: Color = startingSide(settings.startingColor, lastChosenSide.current),
    folder?: OpeningFolder, branch = parentOf(opening)) {
    setMode('openings')
    const newLine = opening === line.opening ? line : prepareLine(opening)
    setPracticeFolderId(folder?.id)
    setPracticeBranch(folder ? parentOf(opening) : branch)
    setRound(start(newLine, color))
    setEngineFailed(false)
    setEarned(null)
    reset(n => n + 1)
    go(null)
    flip(false)
    show(null)
    if (page !== 'practice') window.location.hash = 'practice'
    else if (window.matchMedia('(max-width: 820px)').matches) window.scrollTo(0, 0)
  }

  function requestSwitch(opening: Opening, color?: Color) {
    if (extended && !game?.result) show({ opening, color })
    else choose(opening, color, practiceFolder, practiceBranch)
  }

  function resetProgress() {
    save(resetOpeningProgress(readStored(progressKey, progress), line.opening))
    choose(line.opening, side, practiceFolder, practiceBranch)
  }

  function equip(item: Product) {
    // Read again at checkout in case another tab bought something during the preview.
    function checkout() {
      const receipts = readStored(purchasesKey, purchases)
      const next = buy(readStored(progressKey, progress), receipts, item.id)
      if (!next) return false
      if (next !== receipts) savePurchases(next)
      change({ ...readStored(preferencesKey, settings), [item.kind]: item.id })
      return true
    }
    return navigator.locks
      ? navigator.locks.request('trainer.checkout', checkout)
      : Promise.resolve(checkout())
  }

  function updateFolder(folder: OpeningFolder) {
    saveFolders(saveFolder(readStored(foldersKey, folderStore), folder))
  }

  function removeFolder(id: string) {
    saveFolders(deleteFolder(readStored(foldersKey, folderStore), id))
  }

  function reveal() {
    if (enabled && phase === 'player') setRound(r => advance(r, { type: 'hint' }, bothColors))
  }

  function play(from: Square, to: Square) {
    if (!enabled) return
    if (!game) return setRound(r => advance(r, { type: 'play', from, to }, bothColors))
    const choices = game.legal.filter(m => m.from === from && m.to === to)
    if (!choices.length) return
    if (choices.length === 1) setRound(r => appendMove(r, choices[0]))
    else {
      setPromotions(choices)
      show('promotion')
    }
  }

  useEffect(() => {
    if (!practicing || phase !== 'computer' || panel || review !== null) return
    const timer = window.setTimeout(() => setRound(r => advance(r, { type: 'reply' }, bothColors)), settings.speed)
    return () => window.clearTimeout(timer)
  }, [practicing, phase, round, settings.speed, panel, review, bothColors])

  useEffect(() => {
    if (phase === 'finished' && recorded.current !== run) {
      recorded.current = run
      const latest = readStored(progressKey, progress)
      const updated = record(latest, round)
      const payout = balance(updated) - balance(latest)
      setEarned(payout)
      setCelebrating(payout > 0)
      save(updated)
    }
  }, [phase, run, round, progress, save])

  useEffect(() => {
    if (!live || !playing || game.color === side || engineFailed) return
    return requestReply(line, game.legal, settings.engineElo, settings.speed,
      move => setRound(r => r.line === line ? appendMove(r, move) : r),
      () => setEngineFailed(true))
  }, [live, playing, game, side, engineFailed, line, settings.engineElo, settings.speed])

  useEffect(() => {
    if (page !== 'practice' || panel) return
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (practicing && event.key.toLowerCase() === 'h') reveal()
      if (practicing && event.key.toLowerCase() === 'f') flip(f => !f)
      if (event.key === 'Escape') {
        if (practicing && review !== null) go(null)
        else expand(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const players = { round, review: review !== null, history, whiteLead, flip: () => flip(!flipped),
    bothColors: bothColors && !extended && !(phase === 'finished' && settings.continueGame),
    game: game ? {
      elo: settings.engineElo, playerTurn: game.color === side,
      result: game.result ?? (settings.continueGame ? null : 'Game paused'),
      retry: engineFailed ? () => setEngineFailed(false) : undefined,
    } : null,
    expanded: focus, expand: () => expand(!focus) }
  const stats = <Stats choose={choose} progress={progress} coins={coins}/>
  const library = { current: line.opening, progress, alphabetical }

  return <div className={'shell' + (focus ? ' focus' : '')} id={page}>
    {!focus && <Header page={page} show={show} coins={coins} mode={mode} selectMode={selectMode}
      libraryPath={page === 'openings' ? hash : lastLibrary?.hash ?? '#openings'}/>}
    {page === 'openings' && <Suspense fallback={null}>
      <LibraryPage {...library} hash={hash} folders={folderStore.folders}
        memory={{ filters: libraryFilters, resume: lastLibrary?.hash === hash ? lastLibrary : undefined }}
        save={updateFolder} remove={removeFolder} practice={(opening, folder) => choose(opening, undefined, folder)}/>
    </Suspense>}
    {page === 'progress' && <CollectionPage page="progress">{stats}</CollectionPage>}
    {page === 'store' && <CollectionPage page="store">
      <Suspense fallback={<p role="status">Loading store…</p>}>
        <Store coins={coins} purchases={purchases} settings={settings} equip={equip}/>
      </Suspense>
    </CollectionPage>}
    {mode === 'vision' && <div hidden={page !== 'practice'}>
      <Suspense fallback={null}>
        <SkinContext.Provider value={settings.skin}>
          <Vision theme={settings.theme} focus={focus} expand={players.expand} bests={bests} save={saveBests}
            playSound={playSound} showAdjustedBest={settings.showAdjustedVisionBest}/>
        </SkinContext.Provider>
      </Suspense>
    </div>}
    {practicing &&
    <SkinContext.Provider value={settings.skin}>
      <main className="practice-page" ref={settlePractice}>
        <div className={settings.evaluationBar ? 'stage with-evaluation' : 'stage'}>
          <OpeningTitle opening={line.opening} index={index} total={sequence.length} folder={practiceFolder}
            branch={practiceBranch}
            score={scoreFor(progress, line.opening, side)}
            browse={() => show('openings')} requestReset={() => show('reset')}/>
          <section className="game" aria-label="Play the opening">
            <h2 className={multiline ? 'board-heading multiline' : 'board-heading'} aria-live="polite">
              {multiline ? name.replace(': ', ':\n') : name}
            </h2>
            <Player {...players} color={bottom === 'w' ? 'b' : 'w'} top />
            <div className={review === null && !frame ? 'board-frame' : 'board-frame reviewing'}>
              {settings.evaluationBar && <Suspense fallback={null}>
                <EvaluationBar key={run + '-' + settings.evaluationDepth} depth={settings.evaluationDepth}
                  history={history} board={board} bottom={bottom}
                  finished={review === null && !!game?.result}/>
              </Suspense>}
              <Board key={run + '-' + bottom + '-' + (review ?? (rewind ? 'undo-' + rewind.from : 'live'))} board={board} bottom={bottom}
                enabled={enabled} last={last} slides={slides} settings={settings}
                highlighted={suggestion?.from} arrow={hint === 'move' ? suggestion : undefined}
                error={review === null && phase === 'player' ? error : undefined}
                correct={review === null && !frame && round.manualMoves[ply - 1] ? last?.to : undefined}
                play={play} dismiss={() => setRound(r => advance(r, { type: 'dismiss' }, bothColors))}/>
              {celebrating && earned !== null && <Suspense fallback={null}>
                <MasteryCelebration opening={line.opening} side={side} earned={earned} dismiss={dismissCelebration}/>
              </Suspense>}
            </div>
            <Player {...players} color={bottom} top={false}/>
          </section>
          <Practice key={run} round={round} bothColors={bothColors} review={review} go={go} hint={reveal} earned={earned ?? 0} playing={playing}
            undo={restored !== round ? undo : undefined}
            step={(direction, pointerId) => {
              if (pointerId === undefined) step(direction)
              else navigation.current?.press(direction, pointerId)
            }}
            start={color => color ? requestSwitch(line.opening, color) : choose(line.opening, side, practiceFolder, practiceBranch)}
            shuffle={() => requestSwitch(randomOpening(sequence, line.opening))}
            next={() => requestSwitch(sequence[(index + 1) % sequence.length])}
            help={() => show('help')}/>
        </div>
      </main>
    </SkinContext.Provider>}
    {panel && <Suspense fallback={null}>
      <Modal panel={typeof panel === 'string' ? panel : 'leave'} close={() => show(null)}>
        {typeof panel === 'object' && <>
          <p>You’ll lose the moves played after the opening. Your opening results and pedro will stay saved.</p>
          <div className="reset-actions">
            <button className="secondary" onClick={() => show(null)}>Keep playing</button>
            <button className="confirm-reset" onClick={() => choose(panel.opening, panel.color, practiceFolder, practiceBranch)}>Leave game</button>
          </div>
        </>}
        {panel === 'openings' && <LibraryPopup {...library} choose={choose}/>}
        {panel === 'progress' && stats}
        {panel === 'reset' && <ResetProgress name={lineName(line.opening)} cancel={() => show(null)} confirm={resetProgress}/>}
        {panel === 'help' && <Help mode={mode}/>}
        {panel === 'settings' && <Options value={settings} change={change} owned={owned}/>}
        {panel === 'promotion' && <div className="promotions">
          {Object.entries({ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }).map(([piece, name]) =>
            <button key={piece} aria-label={name} title={name} onClick={() => {
              const move = promotions.find(m => m.promotion === piece)
              if (playing && move) setRound(r => appendMove(r, move))
              show(null)
            }}><Piece code={side + piece} skin={settings.skin}/></button>)}
        </div>}
      </Modal>
    </Suspense>}
  </div>
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App/>
    <Suspense fallback={null}><PageScrollbar/></Suspense>
  </StrictMode>
)
