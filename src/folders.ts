import { openings, type Opening } from './openings.ts'

export type OpeningFolder = { id: string; name: string; openingIds: string[] }
export type FolderStore = { folders: OpeningFolder[] }

export const foldersPath = '#openings/folders'
export const folderPath = (folder: OpeningFolder) => foldersPath + '/' + folder.id
export const folderName = (name: string) => name.trim() || 'Untitled folder'

export function saveFolder(store: FolderStore, folder: OpeningFolder): FolderStore {
  const updated = { ...folder, name: folderName(folder.name) }
  const exists = store.folders.some(f => f.id === folder.id)
  return { folders: exists
    ? store.folders.map(f => f.id === folder.id ? updated : f)
    : [updated, ...store.folders] }
}

export function deleteFolder(store: FolderStore, id: string): FolderStore {
  return { folders: store.folders.filter(folder => folder.id !== id) }
}

const byId = new Map(openings.map(o => [o.id, o]))
const byName = new Intl.Collator('en', { sensitivity: 'base' })

// Use the same order for the visible folder, its counter, and Next opening.
export function orderedOpenings(folder: OpeningFolder | undefined, alphabetical: boolean) {
  const items = folder
    ? folder.openingIds.map(id => byId.get(id)).filter((o): o is Opening => !!o)
    : openings
  return alphabetical ? [...items].sort((a, b) => byName.compare(a.name, b.name)) : items
}

export function randomOpening(items: Opening[], current: Opening) {
  const others = items.filter(o => o !== current)
  return others.length ? others[Math.floor(Math.random() * others.length)] : items[0]
}
