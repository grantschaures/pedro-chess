import { openings, originalLines, type Opening } from './openings.ts'
import { milestones } from './liveBook.ts'
import { variations } from './variations.ts'
import { planFor } from './plans.ts'

export type Branch = {
  label: string
  hash: string
  parent?: Branch
  lines: Opening[]
  entries: (Branch | Opening)[]
}

const branches = new Map<string, Branch>()
const parents = new Map<string, Branch>()
export const familyBranch = (id: string) => branches.get('#openings/' + id)!
export const branchAt = (hash: string) => branches.get(hash)
export const parentOf = (opening: Opening) => parents.get(opening.id)
export const lineName = (o: Opening) => o.summary ? o.name : o.name + ' · ' + o.variation

// Only create a level when several drills share a named branch. A shorter
// playable line can have the same name as the branch that contains it.
function makeBranch(label: string, hash: string, lines: Opening[], depth = 0, parent?: Branch): Branch {
  const branch: Branch = { label, hash, lines, parent, entries: [] }
  branches.set(hash, branch)
  const groups = new Map<string, Opening[]>()
  for (const line of lines) {
    const key = line.variation.split(', ')[depth] ?? ''
    if (!groups.has(key)) groups.set(key, [])
    groups.get(key)!.push(line)
  }
  for (const [key, group] of groups) {
    if (key && (depth === 0 && group.length >= 2 || depth === 1 && group.length >= 4)) {
      branch.entries.push(makeBranch(key, hash + '/' + encodeURIComponent(key), group, depth + 1, branch))
    } else {
      for (const line of group) {
        parents.set(line.id, branch)
        branch.entries.push(line)
      }
    }
  }
  return branch
}

export function entryLabel(entry: Branch | Opening, branch: Branch) {
  if ('entries' in entry) return entry.label
  const depth = branch.parent?.parent ? 2 : branch.parent ? 1 : 0
  return entry.variation.split(', ').slice(depth).join(', ') || branch.label
}

// Preview the first turn that distinguishes a drill from its closest sibling.
// Short introductory drills can be prefixes of longer ones, so show their last turn.
export function linePreview(opening: Opening, branch: Branch) {
  const { moves } = opening
  let shared = 0
  for (const sibling of branch.lines) {
    if (sibling === opening) continue
    let ply = 0
    while (ply < moves.length && moves[ply] === sibling.moves[ply]) ply++
    shared = Math.max(shared, ply)
  }
  const turn = Math.floor(Math.min(shared, moves.length - 1) / 2)
  return (turn + 1) + '. ' + moves.slice(2 * turn, 2 * turn + 2).join(' ')
}

function buildFamily(root: Opening) {
  const { familyId, group } = root
  const original = originalLines.find(line => line.id === familyId)
  const name = original?.name ?? root.name
  function drill(id: string, eco: string, variation: string, san: string): Opening {
    return { id, eco, name, variation, familyId, group, moves: san.split(' '),
      description: planFor(familyId, variation) }
  }
  const lines = variations[familyId].map(row => drill(...row))
  if (original) lines.unshift(original)
  // Several live move orders can share one name. Only the chosen order gets
  // a permanent Classic ID, so folders and progress refer to the same drill.
  for (const [san, eco, variation, id, reply] of milestones[familyId]) {
    if (id) lines.push(drill(id, eco, variation, reply ? san + ' ' + reply : san))
  }
  makeBranch(name, '#openings/' + familyId, lines)
  return [root, ...lines]
}

export const repertoire = openings.flatMap(buildFamily)
export const byId = new Map(repertoire.map(o => [o.id, o]))
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true })
export const alphabeticalOrder = (a: Opening, b: Opening) => collator.compare(lineName(a), lineName(b))

export function practiceLines(branch: Branch | undefined, alphabetical: boolean) {
  if (!branch) return openings
  return alphabetical ? [...branch.lines].sort(alphabeticalOrder) : branch.lines
}

function normalize(text: string) {
  return text.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '')
}

const searchIndex = new Map(repertoire.map(o => [
  o.id, normalize([o.name, o.variation, o.eco, o.familyId === 'modern-benoni' ? 'Benoni Defense' : ''].join(' ')),
]))

export function searchLines(items: Opening[], query: string) {
  const terms = query.split(/\s+/).map(normalize).filter(Boolean)
  return items.filter(o => terms.every(t => searchIndex.get(o.id)!.includes(t)))
}
