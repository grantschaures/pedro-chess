import { lazy, StrictMode, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import type { Color } from 'chess.js'
import { openings, type Opening } from './openings'
import { deleteFolder, orderedOpenings, randomOpening, saveFolder, type FolderStore, type OpeningFolder } from './folders'
import { advance, balance, currentBoard, moveSlides, prepareLine, record, resetOpeningProgress, scoreFor, start, startingSide, turn, type Progress } from './trainer'
import { Board, defaults } from './Board'
import { SkinContext } from './Piece'
import { availablePedro, buy, catalog, owns, type Product, type Purchases } from './catalog'
import { Player } from './Players'
import { OpeningTitle, Practice } from './Practice'
import { useSounds } from './useSounds'
import { CollectionPage, Header, Help, Modal, Options, ResetProgress, Stats, type Page, type Panel } from './Dialogs'
import './style.css'
import './store.css'
import './folders.css'

const Store = lazy(() => import('./Store'))
const PageScrollbar = lazy(() => import('./PageScrollbar'))
const LibraryPage = lazy(() => import('./Library').then(m => ({ default: m.LibraryPage })))
const LibraryPopup = lazy(() => import('./Library').then(m => ({ default: m.LibraryPopup })))
const MasteryCelebration = lazy(() => import('./MasteryCelebration'))
const emptyProgress: Progress = {}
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
  const [progress, save] = useStored(progressKey, emptyProgress)
  const [purchases, savePurchases] = useStored(purchasesKey, emptyPurchases)
  const [folderStore, saveFolders] = useStored(foldersKey, emptyFolders)
  const [practiceFolderId, setPracticeFolderId] = useState<string>()
  const coins = availablePedro(progress, purchases)
  const owned = catalog.filter(item => owns(purchases, item))
  const settings = { ...preferences }
  for (const kind of ['skin', 'theme'] as const) {
    if (!owned.some(item => item.kind === kind && item.id === settings[kind])) settings[kind] = defaults[kind]
  }
  const [earned, setEarned] = useState(0)
  const [celebrating, setCelebrating] = useState(false)
  const dismissCelebration = useCallback(() => setCelebrating(false), [])
  const [hash, setHash] = useState(() => window.location.hash)
  const page = currentPage(hash)
  const [panel, show] = useState<Panel | null>(null)
  const [round, setRound] = useState(() => {
    const last = readStored(lastColorKey, { side: 'w' }).side === 'b' ? 'b' : 'w'
    return start(prepareLine(openings[0]), startingSide(settings.startingColor, last))
  })
  const [cursor, setCursor] = useState<{ from: number; to: number } | null>(null)
  const review = cursor?.to ?? null
  const [flipped, flip] = useState(false)
  const [focus, expand] = useState(false)
  const [run, reset] = useState(0)
  const recorded = useRef(-1)
  const { side, line, ply, hint, error } = round
  const alphabetical = settings.sortOpeningsAlphabetically
  const practiceFolder = folderStore.folders.find(f => f.id === practiceFolderId && f.openingIds.includes(line.opening.id))
  const sequence = useMemo(() => practiceFolder ? orderedOpenings(practiceFolder, alphabetical) : openings,
    [practiceFolder, alphabetical])
  const index = sequence.indexOf(line.opening)
  const name = line.opening.name
  const multiline = name.length > 32
  const phase = turn(round)
  const viewed = review ?? ply
  const slides = moveSlides(line, cursor?.from ?? viewed - 1, viewed)
  const board = useMemo(() => currentBoard(round, viewed), [round, viewed])
  const history = line.moves.slice(0, viewed)
  const last = history.at(-1)
  const other = side === 'w' ? 'b' : 'w'
  const bottom = flipped ? other : side
  const practicing = page === 'practice'
  const enabled = practicing && phase === 'player' && review === null && !panel
  const suggestion = hint && review === null ? line.moves[ply] : undefined

  useSounds(round, settings.sounds)

  useEffect(() => {
    function navigate() {
      setCelebrating(false)
      setHash(window.location.hash)
      show(null)
      expand(false)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])

  useEffect(() => {
    if (!practicing) return
    try { localStorage.setItem(lastColorKey, JSON.stringify({ side })) }
    catch { /* The current round still remembers the side without storage. */ }
  }, [side, practicing])

  function go(to: number | null) {
    setCelebrating(false)
    setCursor(to === null ? null : { from: viewed, to })
  }

  function step(direction: -1 | 1) {
    const next = viewed + direction
    if (next >= 0 && next <= ply) go(next === ply ? null : next)
  }

  function choose(opening: Opening, color: Color = startingSide(settings.startingColor, side), folder?: OpeningFolder) {
    const newLine = opening === line.opening ? line : prepareLine(opening)
    setPracticeFolderId(folder?.id)
    setRound(start(newLine, color))
    setEarned(0)
    reset(n => n + 1)
    go(null)
    flip(false)
    show(null)
    if (!practicing) window.location.hash = 'practice'
    else if (window.matchMedia('(max-width: 820px)').matches) window.scrollTo(0, 0)
  }

  function resetProgress() {
    save(resetOpeningProgress(readStored(progressKey, progress), line.opening))
    choose(line.opening, side, practiceFolder)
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
    if (enabled) setRound(r => advance(r, { type: 'hint' }))
  }

  useEffect(() => {
    if (!practicing || phase !== 'computer' || panel || review !== null) return
    const timer = window.setTimeout(() => setRound(r => advance(r, { type: 'reply' })), settings.speed)
    return () => window.clearTimeout(timer)
  }, [practicing, phase, round, settings.speed, panel, review])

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
    if (!practicing || panel) return
    function key(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.repeat) return
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (event.shiftKey || !ply) return
        event.preventDefault()
        step(event.key === 'ArrowLeft' ? -1 : 1)
        return
      }
      if (event.key.toLowerCase() === 'h') reveal()
      if (event.key.toLowerCase() === 'f') flip(f => !f)
      if (event.key === 'Escape') {
        if (review !== null) go(null)
        else expand(false)
      }
    }
    window.addEventListener('keydown', key)
    return () => window.removeEventListener('keydown', key)
  })

  const players = { round, review: review !== null, history, flip: () => flip(!flipped),
    expanded: focus, expand: () => expand(!focus) }
  const stats = <Stats choose={choose} progress={progress} coins={coins}/>
  const library = { current: line.opening, progress, alphabetical }

  return <div className={'shell' + (focus ? ' focus' : '')} id={page}>
    {!focus && <Header page={page} show={show} coins={coins}/>}
    {page === 'openings' && <Suspense fallback={null}>
      <LibraryPage {...library} hash={hash} folders={folderStore.folders}
        save={updateFolder} remove={removeFolder} practice={(opening, folder) => choose(opening, undefined, folder)}/>
    </Suspense>}
    {page === 'progress' && <CollectionPage page="progress">{stats}</CollectionPage>}
    {page === 'store' && <CollectionPage page="store">
      <Suspense fallback={<p role="status">Loading store…</p>}>
        <Store coins={coins} purchases={purchases} settings={settings} equip={equip}/>
      </Suspense>
    </CollectionPage>}
    {practicing &&
    <SkinContext.Provider value={settings.skin}>
      <main className="practice-page">
        <div className="stage">
          <OpeningTitle opening={line.opening} index={index} total={sequence.length} folder={practiceFolder}
            score={scoreFor(progress, line.opening, side)}
            browse={() => show('openings')} requestReset={() => show('reset')}/>
          <section className="game" aria-label="Play the opening">
            <h2 className={multiline ? 'board-heading multiline' : 'board-heading'} aria-live="polite">
              {multiline ? name.replace(': ', ':\n') : name}
            </h2>
            <Player {...players} color={bottom === 'w' ? 'b' : 'w'} top />
            <div className="board-frame">
              <Board key={run + '-' + bottom + '-' + (review ?? 'live')} board={board} bottom={bottom}
                enabled={enabled} last={last} slides={slides} settings={settings}
                highlighted={suggestion?.from} arrow={hint === 'move' ? suggestion : undefined}
                error={review === null ? error : undefined}
                correct={review === null && last?.color === side ? last.to : undefined}
                play={(from, to) => setRound(r => advance(r, { type: 'play', from, to }))}
                dismiss={() => setRound(r => advance(r, { type: 'dismiss' }))}/>
              {celebrating && <Suspense fallback={null}>
                <MasteryCelebration name={name} earned={earned} dismiss={dismissCelebration}/>
              </Suspense>}
            </div>
            <Player {...players} color={bottom} top={false}/>
          </section>
          <Practice key={run} round={round} review={review} go={go} step={step} hint={reveal} earned={earned}
            start={(color = side) => choose(line.opening, color, practiceFolder)}
            shuffle={() => choose(randomOpening(sequence, line.opening), undefined, practiceFolder)}
            next={() => choose(sequence[(index + 1) % sequence.length], undefined, practiceFolder)}
            help={() => show('help')}/>
        </div>
      </main>
    </SkinContext.Provider>}
    {panel && <Suspense fallback={null}>
      <Modal panel={panel} close={() => show(null)}>
        {panel === 'openings' && <LibraryPopup {...library} choose={choose}/>}
        {panel === 'progress' && stats}
        {panel === 'reset' && <ResetProgress name={name} cancel={() => show(null)} confirm={resetProgress}/>}
        {panel === 'help' && <Help/>}
        {panel === 'settings' && <Options value={settings} change={change} owned={owned}/>}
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
