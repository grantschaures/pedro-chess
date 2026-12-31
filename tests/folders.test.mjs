import test from 'node:test'
import assert from 'node:assert/strict'
import { openings } from '../src/openings.ts'
import { deleteFolder, folderPath, orderedOpenings, randomOpening, saveFolder } from '../src/folders.ts'

const [sicilian, french, ruy] = openings
const first = { id: 'one', name: '   ', openingIds: [ruy.id, sicilian.id, french.id] }
const second = { id: 'two', name: '  Single line  ', openingIds: [french.id] }

test('new folders go first, blank names get a default, and renaming preserves order and links', () => {
  const one = saveFolder({ folders: [] }, first)
  const two = saveFolder(one, second)
  assert.deepEqual(two.folders.map(f => f.name), ['Single line', 'Untitled folder'])
  const renamed = saveFolder(two, { ...first, name: 'French / Sicilian & Ruy' })
  assert.deepEqual(renamed.folders.map(f => f.name), ['Single line', 'French / Sicilian & Ruy'])
  assert.equal(folderPath(renamed.folders[1]), folderPath(first))
  assert.equal(one.folders[0].name, 'Untitled folder')
})

test('editing membership updates the original folder in place without changing the previous selections', () => {
  const before = saveFolder(saveFolder({ folders: [] }, first), second)
  const edited = saveFolder(before, { ...first, name: 'Updated', openingIds: [french.id, ruy.id] })
  assert.deepEqual(edited.folders.map(f => f.id), [second.id, first.id])
  assert.equal(edited.folders[1].name, 'Updated')
  assert.deepEqual(orderedOpenings(edited.folders[1], false), [french, ruy])
  assert.deepEqual(orderedOpenings(before.folders[1], false), [ruy, sicilian, french])
})

test('deletion targets one folder by ID even with duplicate names and overlapping openings', () => {
  const before = saveFolder(saveFolder({ folders: [] }, first), { ...second, name: first.name })
  const after = deleteFolder(before, first.id)
  assert.deepEqual(after.folders, [before.folders[0]])
  assert.deepEqual(orderedOpenings(after.folders[0], false), [french])
  assert.deepEqual(deleteFolder(after, first.id), after)
  assert.deepEqual(deleteFolder(after, second.id).folders, [])
  assert.equal(before.folders.length, 2)
})

test('opening IDs survive reload, retain selection order and use the original opening records', () => {
  const reloaded = JSON.parse(JSON.stringify(first))
  const sequence = orderedOpenings(reloaded, false)
  assert.deepEqual(sequence, [ruy, sicilian, french])
  assert.equal(sequence.indexOf(sicilian), 1)
  assert.deepEqual(orderedOpenings({ ...first, openingIds: ['retired', french.id] }, false), [french])
})

test('alphabetical display leaves both folder order and default repertoire intact', () => {
  const original = [...openings]
  assert.deepEqual(orderedOpenings(first, true), [french, ruy, sicilian])
  assert.deepEqual(orderedOpenings(first, false), [ruy, sicilian, french])
  orderedOpenings(undefined, true)
  assert.deepEqual(openings, original)
})

test('shuffle stays inside the selection, avoiding repeats unless there is only one choice', () => {
  assert.equal(randomOpening([sicilian, french], sicilian), french)
  assert.equal(randomOpening([french], french), french)
  assert.equal(randomOpening([french], ruy), french)
})
