import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { availablePedro, buy, catalog, owns } from '../src/catalog.ts'
import { originalLines as openings } from '../src/openings.ts'
import { balance, prepareLine, record, resetOpeningProgress, scoreKey, start } from '../src/trainer.ts'

const skin = catalog.find(item => item.kind === 'skin' && item.price > 0)
const theme = catalog.find(item => item.kind === 'theme' && item.price > 0)
const budget = openings.reduce((total, o) => total + o.moves.length, 0)

test('elemental sets include every piece on both sides and Deep Space has local artwork', () => {
  for (const id of ['inferno', 'thunderbolt', 'bedrock', 'space']) {
    const item = catalog.find(entry => entry.id === id)
    assert.equal(item?.kind, id === 'space' ? 'theme' : 'skin')
    const svg = readFileSync(new URL('../public/' + id + '.svg', import.meta.url), 'utf8')
    assert.match(svg, /<svg\b/)
    if (item.kind === 'skin') {
      for (const side of 'wb') for (const type of 'pnbrqk') {
        const code = side + type
        assert.ok(svg.includes('id="' + code + '"'), id + ' is missing ' + code)
      }
    }
    for (const [, reference] of svg.matchAll(/(?:href="|url\()#([\w-]+)/g)) {
      assert.ok(svg.includes('id="' + reference + '"'), id + ' is missing ' + reference)
    }
  }
})

test('original items lead each store category even after purchases', () => {
  const purchases = { [skin.id]: skin.price, [theme.id]: theme.price }
  for (const list of [catalog, catalog.filter(item => owns(purchases, item))]) {
    const ids = kind => list.filter(item => item.kind === kind).map(item => item.id)
    assert.equal(ids('skin')[0], 'classic')
    assert.deepEqual(ids('theme').slice(0, 3), ['green', 'blue', 'walnut'])
  }
})

test('every item can be collected with the one-time rewards from both sides', () => {
  assert.equal(new Set(catalog.map(item => item.id)).size, catalog.length)
  assert.ok(catalog.every(item => Number.isInteger(item.price) && item.price >= 0))
  assert.ok(catalog.reduce((total, item) => total + item.price, 0) <= budget)
  const free = catalog.filter(item => item.price === 0)
  for (const id of ['classic', 'green', 'blue', 'walnut']) {
    assert.ok(free.some(item => item.id === id), id + ' should remain free')
  }
  const empty = {}
  for (const item of free) {
    assert.ok(owns(empty, item))
    assert.equal(buy({}, empty, item.id), empty)
  }
})

test('each new skin or board costs exactly 25 pedro at checkout', () => {
  const progress = { [scoreKey(openings[0], 'w')]: { completions: 1, pedro: 25 } }
  for (const item of catalog.filter(item => item.price > 0)) {
    assert.equal(item.price, 25)
    assert.deepEqual(buy(progress, {}, item.id), { [item.id]: 25 })
  }
})

test('existing purchases keep their original cost when store prices change', () => {
  const progress = { [scoreKey(openings[0], 'w')]: { completions: 1, pedro: 100 } }
  const receipts = { arcade: 5, royal: 60, tide: 5 }
  assert.equal(availablePedro(progress, receipts), 30)
  for (const id of Object.keys(receipts)) {
    assert.equal(buy(progress, receipts, id), receipts)
  }
})

test('purchases require sufficient unspent pedro and a known item', () => {
  const progress = { [scoreKey(openings[0], 'w')]: { completions: 1, pedro: skin.price } }
  assert.equal(buy(progress, {}, 'missing-item'), null)
  assert.equal(buy({}, {}, skin.id), null)
  const purchases = buy(progress, {}, skin.id)
  assert.deepEqual(purchases, { [skin.id]: skin.price })
  assert.equal(availablePedro(progress, purchases), 0)
  assert.equal(buy(progress, purchases, theme.id), null)
  assert.equal(buy(progress, purchases, skin.id), purchases)
})

test('switching sets, reloading and mastering a reset line never double-charge or repay', () => {
  const progress = Object.fromEntries(openings.flatMap(o => ['w', 'b'].map(side =>
    [scoreKey(o, side), { completions: 1, mastered: true, pedro: o.moves.length / 2 }])))
  const before = structuredClone(progress)
  const first = buy(progress, {}, skin.id)
  const other = catalog.find(item => item.kind === 'skin' && item.price > 0 && item !== skin)
  const purchases = buy(progress, buy(progress, first, other.id), theme.id)
  assert.deepEqual(first, { [skin.id]: skin.price })
  assert.deepEqual(progress, before)
  const saved = JSON.parse(JSON.stringify(purchases))
  const line = prepareLine(openings[0])
  const reset = resetOpeningProgress(progress, line.opening)
  const replay = record(reset, { ...start(line, 'w'), ply: line.moves.length })
  for (const item of [skin, other, theme]) {
    assert.ok(owns(saved, item))
    assert.equal(buy(replay, saved, item.id), saved)
  }
  assert.equal(balance(replay), budget)
  assert.equal(availablePedro(replay, saved), budget - skin.price - other.price - theme.price)
})
