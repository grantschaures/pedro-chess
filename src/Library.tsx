import { Fragment, useLayoutEffect, useState, type ReactNode, type RefObject } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Folder, GitFork, Pencil, Plus, Search, Shuffle, Trash2 } from 'lucide-react'
import { CollectionPage, Modal, resultLabel, scoreMark } from './Dialogs'
import { MoreOptions } from './MoreOptions'
import type { Opening } from './openings'
import { alphabeticalOrder, branchAt, entryLabel, familyBranch, linePreview, parentOf, searchLines, type Branch } from './repertoire'
import { folderName, folderPath, foldersPath, orderedOpenings, randomOpening, type OpeningFolder } from './folders'
import { moveCount, scoreFor, type Progress, type Score } from './trainer'

const filters = [
  ['all', 'All'], ['e4', '1. e4'], ['d4', '1. d4'], ['other', 'Other'],
] as const
type Group = typeof filters[number][0]

export type LibraryFilters = { group: Group; query: string }
export type LibraryView = LibraryFilters & { hash: string; scroll: number }
type PageMemory = { resume?: LibraryView; filters: RefObject<LibraryFilters> }

// Only the full page saves its location. The practice picker and folder editor are independent.
function useListFilters(memory?: PageMemory, initialGroup: Group = 'all') {
  const [query, search] = useState(memory?.resume?.query ?? '')
  const [group, filter] = useState(memory?.resume?.group ?? initialGroup)
  const filters = memory?.filters
  useLayoutEffect(() => {
    if (filters) filters.current = { group, query }
  }, [filters, group, query])
  return { query, search, group, filter }
}

function SearchBar({ query, search, folders = false }: {
  query: string; search: (text: string) => void; folders?: boolean
}) {
  return <label className="search">
    <Search/>
    <input type="search" aria-label={folders ? 'Search folders' : 'Search openings'}
      placeholder={folders ? 'Search folders' : 'Search name, variation or ECO'}
      value={query} onChange={e => search(e.target.value)}/>
  </label>
}

function Filters({ items, group, filter, children }: {
  items: Opening[]; group?: Group; filter: (group: Group) => void; children?: ReactNode
}) {
  return <div className="filters">
    {filters.map(([key, label]) => <button key={key} aria-pressed={group === key} onClick={() => filter(key)}>
      {label} <small>{key === 'all' ? items.length : items.filter(o => o.group === key).length}</small>
    </button>)}
    {children}
  </div>
}

function LibraryResult({ side, score }: { side: 'White' | 'Black'; score?: Score }) {
  const label = side + ' · ' + resultLabel(score)
  return <span role="img" aria-label={label} title={label}>{scoreMark(score)}</span>
}

function Results({ opening, progress }: { opening: Opening; progress: Progress }) {
  const white = scoreFor(progress, opening, 'w')
  const black = scoreFor(progress, opening, 'b')
  if (!white && !black) return null
  return <span className="choice-scores">
    <LibraryResult side="White" score={white}/>
    {moveCount(opening, 'b') ? <LibraryResult side="Black" score={black}/>
      : <span role="img" aria-label="White only" title="Only White moves in this base line">–</span>}
  </span>
}

type Browse = { current: Opening | undefined; progress: Progress; choose: (opening: Opening) => void }
type ListProps = {
  items: Opening[]
  alphabetical: boolean
  initialGroup?: Group
  memory?: PageMemory
  folder?: OpeningFolder
  hash?: string
  actions?: (visible: Opening[]) => ReactNode
} & (Browse | { selected: string[]; toggle: (id: string) => void })

function Breadcrumbs({ branch, navigate }: { branch: Branch; navigate: (target?: Branch) => void }) {
  const trail = [branch]
  while (trail[0].parent) trail.unshift(trail[0].parent)
  return <div className="library-path" aria-label="Variation path">
    <button aria-label="Back one level" onClick={() => navigate(branch.parent)}><ArrowLeft/></button>
    <button onClick={() => navigate()}>Library</button>
    {trail.map(b => <Fragment key={b.hash}>
      <ChevronRight/>
      {b === branch ? <strong>{b.label}</strong> : <button onClick={() => navigate(b)}>{b.label}</button>}
    </Fragment>)}
    <span>{branch.lines.length} lines</span>
  </div>
}

// The picker owns its selection outside this filterable list so changing tabs keeps every pick.
function OpeningList(props: ListProps) {
  const { items, alphabetical, actions, hash, folder } = props
  const { query, search, group, filter } = useListFilters(props.memory, props.initialGroup)
  const [popupBranch, setPopupBranch] = useState(() =>
    hash === undefined && 'current' in props && props.current ? parentOf(props.current) : undefined)
  const branch = hash === undefined ? popupBranch : branchAt(hash)
  const term = query.trim()
  function navigate(target?: Branch) {
    search('')
    if (hash === undefined) setPopupBranch(target)
    else window.location.hash = target?.hash ?? '#openings'
  }

  const roots = items.filter(o => group === 'all' || o.group === group)
  const scope = branch?.lines ?? (folder || !term ? roots : roots.flatMap(o => [o, ...familyBranch(o.familyId).lines]))
  const visible = term ? searchLines(scope, term) : scope
  if (term && alphabetical) visible.sort(alphabeticalOrder)

  function lineButton(o: Opening, family?: Branch) {
    const title = branch ? entryLabel(o, branch) : o.name
    const length = o.moves.length
    const count = length % 2 ? length + ' half-moves' : length === 2 ? '1 move' : length / 2 + ' moves'
    const info = <>
      <span className="eco">{o.eco}</span>
      <span className="choice-info"><b>{title}</b><span>{o.summary ?? <>
        {branch ? linePreview(o, branch) : o.variation} · {count}
      </>}</span></span>
    </>
    const row = 'selected' in props
      ? <button className="choice" aria-pressed={props.selected.includes(o.id)} onClick={() => props.toggle(o.id)}>
          {info}
          <span className="pick-icon" aria-hidden="true">{props.selected.includes(o.id) ? <Check/> : <Plus/>}</span>
        </button>
      : <button className="choice" aria-current={props.current === o} onClick={() => props.choose(o)}>
          {info}
          <Results opening={o} progress={props.progress}/>
          {!family && <ChevronRight/>}
        </button>
    if (!family) return <Fragment key={o.id}>{row}</Fragment>
    const picked = 'selected' in props ? family.lines.filter(line => props.selected.includes(line.id)).length : 0
    return <div key={o.id} className="family-choice">
      {row}
      <button className="explore" onClick={() => navigate(family)} aria-label={'Browse ' + family.label + ' variations'}>
        <span><GitFork/>{family.lines.length}</span>
        <small>{picked ? picked + ' selected' : 'Variations'}</small>
      </button>
    </div>
  }

  function entries(b: Branch) {
    const children = [...b.entries].sort((a, c) => alphabetical
      ? entryLabel(a, b).localeCompare(entryLabel(c, b), 'en', { sensitivity: 'base' })
      : ('lines' in c ? c.lines.length : 0) - ('lines' in a ? a.lines.length : 0))
    return children.map(entry => {
      if (!('entries' in entry)) return lineButton(entry)
      const total = entry.lines.length
      const done = 'selected' in props
        ? entry.lines.filter(o => props.selected.includes(o.id)).length
        : entry.lines.filter(o => scoreFor(props.progress, o, 'w') || scoreFor(props.progress, o, 'b')).length
      return <button key={entry.hash} className="choice branch-choice" onClick={() => navigate(entry)}>
        <span className="eco"><GitFork/></span>
        <span className="choice-info"><b>{entry.label}</b><span>{total} lines
          {done > 0 && ' · ' + done + ('selected' in props ? ' selected' : ' practiced')}
        </span></span>
        <ChevronRight/>
      </button>
    })
  }

  return <>
    <SearchBar query={query} search={search}/>
    <Filters items={items} group={group} filter={next => {
      filter(next)
      if (branch) navigate()
    }}>{actions?.(visible)}</Filters>
    {branch && <Breadcrumbs branch={branch} navigate={navigate}/>}
    <div className="collection" key={group + query + branch?.hash}>
      {branch && !term ? entries(branch) : visible.map(o =>
        lineButton(o, folder || !o.summary ? undefined : familyBranch(o.familyId)))}
      {!visible.length && <div className="no-match">No openings found.
        <button className="text-btn" onClick={() => { navigate(); filter('all') }}>Show all openings</button>
      </div>}
    </div>
  </>
}

function RandomButton({ pick, disabled }: { pick: () => void; disabled?: boolean }) {
  return <button className="icon-btn" title="Random opening" aria-label="Random opening"
    onClick={pick} disabled={disabled}><Shuffle/></button>
}

export function LibraryPopup({ alphabetical, ...browse }: Browse & { alphabetical: boolean }) {
  return <OpeningList {...browse} alphabetical={alphabetical} items={orderedOpenings(undefined, alphabetical)}
    actions={visible => <RandomButton disabled={!visible.length} pick={() => browse.choose(randomOpening(visible, browse.current))}/>}/>
}

type SaveFolder = (folder: OpeningFolder) => void

function FolderEditor({ folder, alphabetical, save, close }: {
  folder?: OpeningFolder; alphabetical: boolean; save: SaveFolder; close: () => void
}) {
  const [name, setName] = useState(folder?.name ?? '')
  const [selected, setSelected] = useState<string[]>(folder?.openingIds ?? [])
  function toggle(id: string) {
    setSelected(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids, id])
  }
  return <Modal panel="folder" label={folder ? 'Edit folder' : 'Add Folder'} close={close} title={
    <input aria-label="Folder name" placeholder="Enter folder name" value={name} onChange={e => setName(e.target.value)}/>
  }>
    <OpeningList alphabetical={alphabetical} items={orderedOpenings(undefined, alphabetical)} selected={selected} toggle={toggle}/>
    <div className="folder-actions">
      <span role="status">{selected.length} selected</span>
      <button className="primary" disabled={!selected.length}
        onClick={() => save({ id: folder?.id ?? crypto.randomUUID(), name, openingIds: selected })}>Save</button>
    </div>
  </Modal>
}

function FoldersButton({ active = false }: { active?: boolean }) {
  return <button className="folders-button" aria-pressed={active}
    onClick={() => { window.location.hash = foldersPath }}><Folder/>Folders</button>
}

type FolderProps = {
  folders: OpeningFolder[]; alphabetical: boolean; save: SaveFolder; remove: (id: string) => void
}
type FolderDialog = { kind: 'add' } | { kind: 'edit' | 'delete'; id: string }

function FolderList({ folders, alphabetical, save, remove, filter, memory }: FolderProps & { filter: (group: Group) => void; memory: PageMemory }) {
  const { query, search } = useListFilters(memory)
  const [dialog, setDialog] = useState<FolderDialog | null>(null)
  const target = dialog && dialog.kind !== 'add' ? folders.find(f => f.id === dialog.id) : undefined
  const close = () => setDialog(null)
  const matches = folders.filter(f => f.name.toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <CollectionPage page="openings">
      <SearchBar query={query} search={search} folders/>
      <Filters items={orderedOpenings(undefined, alphabetical)} filter={filter}><FoldersButton active/></Filters>
      <div className="collection folder-list">
        <button className="choice add-folder" aria-haspopup="dialog" onClick={() => setDialog({ kind: 'add' })}>
          Add Folder <Plus/>
        </button>
        {matches.map(folder => <div className="folder-entry" key={folder.id}>
          <button className="choice folder-row" onClick={() => { window.location.hash = folderPath(folder) }}>
            <Folder/>
            <span className="choice-info"><b>{folder.name}</b></span>
            <span className="folder-count">{folder.openingIds.length} {folder.openingIds.length === 1 ? 'opening' : 'openings'}</span>
            <ChevronRight/>
          </button>
          <MoreOptions className="folder-options" label={'Folder options for ' + folder.name} actions={[
            { label: 'Edit folder', icon: Pencil, run: () => setDialog({ kind: 'edit', id: folder.id }) },
            { label: 'Delete folder', icon: Trash2, danger: true, run: () => setDialog({ kind: 'delete', id: folder.id }) },
          ]}/>
        </div>)}
        {query && !matches.length && <div className="no-match">No folders found.</div>}
      </div>
    </CollectionPage>
    {(dialog?.kind === 'add' || (dialog?.kind === 'edit' && target)) &&
      <FolderEditor folder={target} alphabetical={alphabetical} close={close} save={folder => {
        save(folder)
        if (!target || !folderName(folder.name).toLowerCase().includes(query.trim().toLowerCase())) search('')
        close()
      }}/>}
    {dialog?.kind === 'delete' && target && <Modal panel="deleteFolder" close={close}>
      <p>Delete <strong>{target.name}</strong>? Your openings, progress and pedros will stay intact.</p>
      <div className="reset-actions">
        <button className="secondary" onClick={close}>Cancel</button>
        <button className="confirm-reset" onClick={() => { remove(target.id); close() }}>Delete folder</button>
      </div>
    </Modal>}
  </>
}

function FolderHeading({ folder, save }: { folder: OpeningFolder; save: SaveFolder }) {
  const [draft, edit] = useState<string | null>(null)
  return <>
    <h1 className="folder-heading">
      <Folder/>
      <span className="folder-label">
        {/* Size the heading to the pending name so blur never moves a button out from under a click. */}
        <span>{draft === null ? folder.name : folderName(draft)}</span>
        <button className="icon-btn" aria-label="Edit folder name" title="Edit folder name"
          onClick={() => edit(folder.name)}><Pencil/></button>
        {draft !== null && <input autoFocus aria-label="Folder name" value={draft}
          onChange={e => edit(e.target.value)}
          onFocus={e => e.target.select()}
          onBlur={() => { save({ ...folder, name: draft }); edit(null) }}
          onKeyDown={e => {
            if (e.key === 'Enter' && !e.nativeEvent.isComposing) e.currentTarget.blur()
            if (e.key === 'Escape') edit(null)
          }}/>}
      </span>
    </h1>
    <a href={foldersPath}><ArrowLeft/>Back to folders</a>
  </>
}

type PageProps = FolderProps & {
  hash: string
  memory: PageMemory
  current: Opening | undefined; progress: Progress; practice: (opening: Opening, folder?: OpeningFolder) => void
}

export function LibraryPage({ hash, folders, save, remove, alphabetical, current, progress, practice, memory }: PageProps) {
  const [initialGroup, setGroup] = useState<Group>('all')
  const resume = memory.resume
  useLayoutEffect(() => {
    if (resume) window.scrollTo(0, resume.scroll)
  }, [resume])
  if (hash === foldersPath) return <FolderList memory={memory} folders={folders} alphabetical={alphabetical}
    save={save} remove={remove} filter={group => { setGroup(group); window.location.hash = 'openings' }}/>

  const folder = folders.find(f => folderPath(f) === hash)
  const choose = (opening: Opening) => practice(opening, folder)
  return <CollectionPage page="openings" title={folder?.name}
    heading={folder && <FolderHeading key={folder.id} folder={folder} save={save}/>}>
    <OpeningList hash={hash} memory={memory} folder={folder} alphabetical={alphabetical} key={folder?.id ?? 'all'} items={orderedOpenings(folder, alphabetical)}
      current={current} progress={progress} choose={choose} initialGroup={folder ? 'all' : initialGroup}
      actions={visible => folder ? <>
        <button className="icon-btn first-opening" title="First opening" aria-label="First opening"
          disabled={!visible.length} onClick={() => choose(visible[0])}><ArrowRight/></button>
        <RandomButton disabled={!visible.length} pick={() => choose(randomOpening(visible, current))}/>
      </> : <FoldersButton/>}/>
  </CollectionPage>
}
