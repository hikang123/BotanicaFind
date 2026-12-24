import assert from 'node:assert/strict'
import test from 'node:test'
import { createRequire } from 'node:module'

const require = createRequire(import.meta.url)
const { SCENES } = require('../web/scenes.js')
const { createEngine, rankRecords, DEFAULT_CONFIG } = require('../web/engine.js')

test('all 8 scenes define 10 valid, non-overlapping differences inside 1024x768', () => {
  assert.equal(SCENES.length, 8)
  const ids = new Set()
  for (const sc of SCENES) {
    assert.ok(sc.id && !ids.has(sc.id))
    ids.add(sc.id)
    assert.equal(sc.differences.length, 10, `${sc.id} must have 10 differences`)
    for (let i = 0; i < sc.differences.length; i++) {
      const a = sc.differences[i]
      assert.ok(a.x >= 40 && a.x <= 984, `${sc.id}[${i}].x out of bounds`)
      assert.ok(a.y >= 40 && a.y <= 728, `${sc.id}[${i}].y out of bounds`)
      assert.ok(a.r >= 36 && a.r <= 70, `${sc.id}[${i}].r invalid`)
      assert.ok(a.label && a.label.length > 0)
      for (let j = i + 1; j < sc.differences.length; j++) {
        const b = sc.differences[j]
        const dist = Math.hypot(a.x - b.x, a.y - b.y)
        assert.ok(dist >= 70, `${sc.id} diffs ${i} and ${j} too close (${dist.toFixed(1)}px)`)
      }
    }
  }
})

test('classic game lifecycle: start, hit, combo, miss, hint, win', () => {
  const engine = createEngine(DEFAULT_CONFIG, SCENES)
  let t = 1000
  let s = engine.newGame({ sceneIndex: 0, modeId: 'easy', timed: false, now: t })
  assert.equal(s.totalDiffs, 5)
  assert.equal(s.hintsLeft, 3)
  assert.equal(s.started, false)

  // Click before start is ignored
  assert.equal(engine.clickAt(512, 118, t).ignored, true)

  s = engine.start(t)
  assert.equal(s.started, true)

  // Hit first difference
  t += 2000
  const hit1 = engine.clickAt(s.differences[0].x, s.differences[0].y, t)
  assert.equal(hit1.hit, true)
  assert.equal(hit1.state.combo, 1)
  assert.equal(hit1.state.foundCount, 1)

  // Miss resets combo
  t += 1000
  const miss = engine.clickAt(10, 10, t)
  assert.equal(miss.hit, false)
  assert.equal(miss.state.combo, 0)
  assert.equal(miss.state.misses, 1)

  // Hint highlights next unfound difference and decrements hintsLeft
  const hint = engine.useHint(t)
  assert.equal(hint.ok, true)
  assert.equal(hint.state.hintsLeft, 2)
  assert.equal(hint.diff.index, 1)

  // Find remaining 4 differences
  for (let i = 1; i < 5; i++) {
    t += 1500
    const res = engine.clickAt(s.differences[i].x, s.differences[i].y, t)
    assert.equal(res.hit, true)
    if (i === 4) {
      assert.equal(res.won, true)
      assert.equal(res.state.won, true)
      assert.ok(res.state.score > 500)
    }
  }
})

test('time attack mode awards combo bonus seconds and ends on timeout', () => {
  const engine = createEngine(DEFAULT_CONFIG, SCENES)
  let t = 5000
  let s = engine.newGame({ sceneIndex: 1, modeId: 'easy', timed: true, now: t })
  const baseLimit = s.limitMs
  engine.start(t)

  // Two consecutive hits grant +5s
  t += 1000
  engine.clickAt(s.differences[0].x, s.differences[0].y, t)
  t += 1000
  const h2 = engine.clickAt(s.differences[1].x, s.differences[1].y, t)
  assert.equal(h2.bonusSec, 5)
  assert.equal(h2.state.limitMs, baseLimit + 5000)

  // Advance past limit triggers loss
  t += h2.state.limitMs + 1000
  const endState = engine.tick(t)
  assert.equal(endState.lost, true)
  assert.equal(endState.remainingMs, 0)
})

test('rankRecords keeps top 10 per mode/variant sorted by score', () => {
  let records = []
  for (let i = 0; i < 15; i++) {
    records = rankRecords(records, {
      sceneTitle: '유리 온실의 아침',
      modeId: 'normal',
      modeLabel: '보통',
      timed: false,
      score: 500 + i * 50,
      elapsedMs: 30000,
      accuracy: 95,
      date: '2026-12-24',
    })
  }
  assert.equal(records.length, 10)
  assert.equal(records[0].score, 1200)
})
