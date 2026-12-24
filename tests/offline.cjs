const assert = require('node:assert/strict')
const fs = require('node:fs')
const vm = require('node:vm')
const path = require('node:path')

const html = fs.readFileSync(path.join(__dirname, '..', 'dist', 'BotanicaFind.html'), 'utf8')
const m = html.match(/const offline = localGame\((\{.*?\}), (\[.*?\])\);/s)
assert.ok(m, 'offline bundle script not found')

const store = {}
const sandbox = {
  performance: { now: () => 1000 },
  localStorage: {
    getItem: (k) => store[k] || null,
    setItem: (k, v) => { store[k] = String(v) },
  },
}
const offline = vm.runInNewContext(
  html.match(/function localGame\([\s\S]*?\n\}\n/)[0] + `\nlocalGame(${m[1]}, ${m[2]});`,
  sandbox,
)

const cfg = offline('config')
assert.equal(cfg.modes.length, 3)

let st = offline('new', { sceneIndex: 0, mode: 'easy', timed: false, now: 100 })
assert.equal(st.totalDiffs, 5)
assert.equal(offline('click', { x: 512, y: 118, now: 200 }).ignored, true)

st = offline('start', { now: 1000 })
assert.equal(st.started, true)

const miss = offline('click', { x: 10, y: 10, now: 1500 })
assert.equal(miss.hit, false)
assert.equal(miss.combo, 0)

for (let i = 0; i < 5; i++) {
  const d = st.differences[i]
  const res = offline('click', { x: d.x, y: d.y, now: 2000 + i * 1000 })
  assert.equal(res.hit, true)
  if (i === 4) {
    assert.equal(res.won, true)
    assert.equal(res.finished, true)
  }
}

const prof = offline('profile')
assert.equal(prof.records.length, 1)
assert.equal(prof.cleared.conservatory.stars, 2)
console.log('BotanicaFind offline.cjs passed!')
