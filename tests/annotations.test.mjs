import test from 'node:test'
import assert from 'node:assert/strict'
import { SQUARES } from 'chess.js'
import { annotate, arrowGeometry, emptyAnnotations } from '../src/annotations.ts'

test('arrows can connect any two different squares, including empty ones', () => {
  for (const from of SQUARES) {
    for (const to of SQUARES) {
      if (from === to) continue
      const marks = annotate(emptyAnnotations, from, to)
      assert.deepEqual(marks.arrows, [{ from, to }])
      assert.equal(annotate(marks, from, to), marks)
    }
  }
  assert.deepEqual(emptyAnnotations.arrows, [])
})

test('a repeat right-click removes just that highlight and leaves arrows in place', () => {
  const arrows = annotate(annotate(emptyAnnotations, 'b1', 'c3'), 'c3', 'e4')
  const empty = annotate(arrows, 'c3', 'c3')
  const both = annotate(empty, 'b1', 'b1')
  assert.deepEqual(both.highlights, ['c3', 'b1'])
  const one = annotate(both, 'c3', 'c3')
  assert.deepEqual(one.highlights, ['b1'])
  assert.deepEqual(annotate(one, 'b1', 'b1'), arrows)
  assert.equal(annotate(both, 'e7', null), both)
  assert.deepEqual(emptyAnnotations.highlights, [])
})

test('all eight knight directions bend after two squares and point along the final leg on either board', () => {
  for (const squares of [SQUARES, [...SQUARES].reverse()]) {
    const x = (squares.indexOf('d4') % 8) * 100 + 50
    const y = Math.floor(squares.indexOf('d4') / 8) * 100 + 50
    for (const to of ['c6', 'e6', 'b5', 'f5', 'b3', 'f3', 'c2', 'e2']) {
      const { shaft, tip, angle } = arrowGeometry({ from: 'd4', to }, squares)
      const [tail, bend, base] = shaft
      assert.equal(shaft.length, 3)
      assert.equal(Math.hypot(bend.x - x, bend.y - y), 200)
      assert.equal(Math.hypot(tip.x - bend.x, tip.y - bend.y), 100)
      assert.ok((bend.x === x && bend.y === tip.y) || (bend.x === tip.x && bend.y === y))
      assert.equal(Math.hypot(tail.x - x, tail.y - y), 39)
      assert.equal(Math.hypot(bend.x - tail.x, bend.y - tail.y), 161)
      assert.equal(Math.hypot(tip.x - base.x, tip.y - base.y), 38)
      assert.equal(angle, Math.atan2(tip.y - bend.y, tip.x - bend.x) * 180 / Math.PI)
    }
  }
})

test('straight arrows start in the last fifth, including diagonal and longer non-knight paths', () => {
  for (const to of ['b1', 'a6', 'h8', 'e3']) {
    const { shaft, tip } = arrowGeometry({ from: 'a1', to }, SQUARES)
    assert.equal(shaft.length, 2)
    const dx = tip.x - 50
    const dy = tip.y - 750
    const tailDistance = Math.hypot(shaft[0].x - 50, shaft[0].y - 750) - 9
    const squareSpan = 100 * Math.hypot(dx, dy) / Math.max(Math.abs(dx), Math.abs(dy))
    assert.ok(Math.abs(tailDistance / squareSpan - .3) < 1e-10)
  }
})
