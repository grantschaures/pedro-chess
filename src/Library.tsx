import { useState, type ReactNode } from 'react'
import { ArrowLeft, ArrowRight, Check, ChevronRight, Folder, Pencil, Plus, Search, Shuffle, Trash2 } from 'lucide-react'
import { CollectionPage, Modal, resultLabel, scoreMark } from './Dialogs'
import { MoreOptions } from './MoreOptions'
import { openings, type Opening } from './openings'
import { folderName, folderPath, foldersPath, orderedOpenings, randomOpening, type OpeningFolder } from './folders'
import { scoreFor, type Progress, type Score } from './trainer'

const filters = [
  ['all', 'All'], ['e4', '1. e4'], ['d4', '1. d4'], ['other', 'Other'],
] as const
type Group = typeof filters[number][0]

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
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
    <LibraryResult side="Black" score={black}/>
  </span>
}

type Browse = { current: Opening; progress: Progress; choose: (opening: Opening) => void }
type ListProps = {
  items: Opening[]
  initialGroup?: Group
  actions?: (visible: Opening[]) => ReactNode
} & (Browse | { selected: string[]; toggle: (id: string) => void })

// The picker owns its selection outside this filterable list so changing tabs keeps every pick.
function OpeningList(props: ListProps) {
  const { items, actions } = props
  const [query, search] = useState('')
  const [group, filter] = useState<Group>(props.initialGroup ?? 'all')
  const term = normalize(query)
  const matches = items.filter(o => (group === 'all' || o.group === group) &&
    normalize([o.name, o.variation, o.eco].join(' ')).includes(term))

  return <>
    <SearchBar query={query} search={search}/>
    <Filters items={items} group={group} filter={filter}>{actions?.(matches)}</Filters>
    <div className="collection" key={group + query}>
      {matches.map(o => {
        const info = <>
          <span className="eco">{o.eco}</span>
          <span className="choice-info"><b>{o.name}</b><span>{o.variation} · {o.moves.length / 2} moves</span></span>
        </>
        if ('selected' in props) {
          const picked = props.selected.includes(o.id)
          return <button key={o.id} className="choice" aria-pressed={picked} onClick={() => props.toggle(o.id)}>
            {info}
            <span className="pick-icon" aria-hidden="true">{picked ? <Check/> : <Plus/>}</span>
          </button>
        }
        return <button key={o.id} className="choice" aria-current={props.current === o} onClick={() => props.choose(o)}>
          {info}
          <Results opening={o} progress={props.progress}/>
          <ChevronRight/>
        </button>
      })}
      {!matches.length && <div className="no-match">No openings found.
        <button className="text-btn" onClick={() => { search(''); filter('all') }}>Show all openings</button>
      </div>}
    </div>
  </>
}

function RandomButton({ pick, disabled }: { pick: () => void; disabled?: boolean }) {
  return <button className="icon-btn" title="Random opening" aria-label="Random opening"
    onClick={pick} disabled={disabled}><Shuffle/></button>
}

export function LibraryPopup({ alphabetical, ...browse }: Browse & { alphabetical: boolean }) {
  return <OpeningList {...browse} items={orderedOpenings(undefined, alphabetical)}
    actions={() => <RandomButton pick={() => browse.choose(randomOpening(openings, browse.current))}/>}/>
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
    <OpeningList items={orderedOpenings(undefined, alphabetical)} selected={selected} toggle={toggle}/>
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

function FolderList({ folders, alphabetical, save, remove, filter }: FolderProps & { filter: (group: Group) => void }) {
  const [query, search] = useState('')
  const [dialog, setDialog] = useState<FolderDialog | null>(null)
  const target = dialog && dialog.kind !== 'add' ? folders.find(f => f.id === dialog.id) : undefined
  const close = () => setDialog(null)
  const matches = folders.filter(f => f.name.toLowerCase().includes(query.toLowerCase().trim()))
  return <>
    <CollectionPage page="openings">
      <SearchBar query={query} search={search} folders/>
      <Filters items={openings} filter={filter}><FoldersButton active/></Filters>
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
  current: Opening; progress: Progress; practice: (opening: Opening, folder?: OpeningFolder) => void
}

export function LibraryPage({ hash, folders, save, remove, alphabetical, current, progress, practice }: PageProps) {
  const [initialGroup, setGroup] = useState<Group>('all')
  if (hash === foldersPath) return <FolderList folders={folders} alphabetical={alphabetical}
    save={save} remove={remove} filter={group => { setGroup(group); window.location.hash = 'openings' }}/>

  const folder = folders.find(f => folderPath(f) === hash)
  const choose = (opening: Opening) => practice(opening, folder)
  return <CollectionPage page="openings" title={folder?.name}
    heading={folder && <FolderHeading key={folder.id} folder={folder} save={save}/>}>
    <OpeningList key={folder?.id ?? 'all'} items={orderedOpenings(folder, alphabetical)}
      current={current} progress={progress} choose={choose} initialGroup={folder ? 'all' : initialGroup}
      actions={visible => folder ? <>
        <button className="icon-btn first-opening" title="First opening" aria-label="First opening"
          disabled={!visible.length} onClick={() => choose(visible[0])}><ArrowRight/></button>
        <RandomButton disabled={!visible.length} pick={() => choose(randomOpening(visible, current))}/>
      </> : <FoldersButton/>}/>
  </CollectionPage>
}
