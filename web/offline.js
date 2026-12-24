'use strict'

function localGame(config, scenes) {
  const KEY = 'botanica_find_v1'
  let store = {
    prefs: {
      music: true,
      sfx: true,
      loupe: true,
      reduced: false,
      autoPause: true,
      modeId: config.defaultMode || 'normal',
      timed: false,
      sceneIndex: 0,
    },
    records: [],
    cleared: {},
  }
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      const p = JSON.parse(raw)
      if (p && typeof p === 'object') {
        store.prefs = { ...store.prefs, ...(p.prefs || {}) }
        store.records = Array.isArray(p.records) ? p.records : []
        store.cleared = p.cleared && typeof p.cleared === 'object' ? p.cleared : {}
      }
    }
  } catch {}

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(store))
    } catch {}
  }

  function rank(rec, sceneId, stars) {
    const list = [rec, ...store.records].sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score
      if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs - b.elapsedMs
      return b.accuracy - a.accuracy
    })
    const counts = {}
    store.records = list.filter((r) => {
      const k = `${r.modeId}:${r.timed ? 'rush' : 'classic'}`
      counts[k] = (counts[k] || 0) + 1
      return counts[k] <= 10
    })
    const prev = store.cleared[sceneId] || { stars: 0, bestScore: 0 }
    store.cleared[sceneId] = {
      stars: Math.max(prev.stars, stars),
      bestScore: Math.max(prev.bestScore, rec.score),
    }
    persist()
  }

  let r = null
  let savedWin = false

  function elapsed(now) {
    if (!r || !r.started || r.startMs === null) return 0
    const stop = r.endMs !== null ? r.endMs : r.pausedMs !== null ? r.pausedMs : now
    return Math.max(0, stop - r.startMs + r.penaltyMs)
  }

  function advance(now) {
    if (!r || !r.started || r.pausedMs !== null || r.won || r.lost) return
    if (r.timed && elapsed(now) >= r.limitMs) {
      r.lost = true
      r.endMs = now
    }
  }

  function accuracy() {
    return !r || r.clicks === 0 ? 100 : Math.round((r.foundCount / r.clicks) * 100)
  }

  function stars() {
    if (!r || !r.won) return 0
    const a = accuracy()
    return a >= 88 && r.hintsUsed === 0 ? 3 : a >= 70 ? 2 : 1
  }

  function snap(now, extra = {}) {
    advance(now)
    let el = elapsed(now)
    if (r.timed) el = Math.min(el, r.limitMs)
    const rem = r.timed ? Math.max(0, r.limitMs - el) : 0
    return {
      sceneIndex: r.sceneIndex,
      sceneId: r.scene.id,
      sceneTitle: r.scene.title,
      modeId: r.mode.id,
      modeLabel: r.mode.label,
      timed: r.timed,
      started: r.started,
      paused: r.pausedMs !== null,
      won: r.won,
      lost: r.lost,
      differences: r.diffs.map((d) => ({ ...d })),
      foundCount: r.foundCount,
      totalDiffs: r.diffs.length,
      hintsLeft: r.hintsLeft,
      hintsUsed: r.hintsUsed,
      clicks: r.clicks,
      misses: r.misses,
      score: r.score,
      combo: r.combo,
      bestCombo: r.bestCombo,
      elapsedMs: el,
      limitMs: r.limitMs,
      remainingMs: rem,
      accuracy: accuracy(),
      stars: stars(),
      hintTargetIndex: r.hintTarget,
      hintUntil: r.hintUntil,
      hintActive: r.hintTarget !== null && now < r.hintUntil,
      finished: false,
      ...extra,
    }
  }

  return function offline(action, extra = {}) {
    const now = typeof extra.now === 'number' ? extra.now : Math.round(performance.now())
    if (action === 'config') return config
    if (action === 'profile') return store
    if (action === 'prefs') {
      if (extra.prefs) {
        store.prefs = { ...store.prefs, ...extra.prefs }
        persist()
      }
      return store
    }
    if (action === 'new') {
      const mode = config.modes.find((m) => m.id === (extra.mode || config.defaultMode)) || config.modes[0]
      const idx = ((extra.sceneIndex || 0) % scenes.length + scenes.length) % scenes.length
      const sc = scenes[idx]
      const count = Math.min(mode.differences, sc.differences.length)
      r = {
        mode,
        sceneIndex: idx,
        scene: sc,
        diffs: sc.differences.slice(0, count).map((d, i) => ({ ...d, index: i, found: false })),
        timed: !!extra.timed,
        limitMs: (mode.seconds || 95) * 1000,
        missPenaltyMs: (mode.missPenaltySec || 3) * 1000,
        hintsLeft: mode.hints,
        hintsUsed: 0,
        clicks: 0,
        misses: 0,
        foundCount: 0,
        combo: 0,
        bestCombo: 0,
        score: 0,
        started: false,
        won: false,
        lost: false,
        startMs: null,
        endMs: null,
        pausedMs: null,
        penaltyMs: 0,
        hintTarget: null,
        hintUntil: 0,
      }
      savedWin = false
      return snap(now)
    }
    if (!r) return { error: 'no session' }
    advance(now)
    const ev = {}
    if (action !== 'sync' && !r.won && !r.lost) {
      if (action === 'start') {
        if (!r.started) {
          r.started = true
          r.startMs = now
        }
      } else if (!r.started) {
        ev.ignored = true
      } else {
        if (action === 'resume' && r.pausedMs !== null) {
          const d = now - r.pausedMs
          if (r.startMs !== null) r.startMs += d
          if (r.hintUntil) r.hintUntil += d
          r.pausedMs = null
        } else if (r.pausedMs !== null) {
          if (action === 'click') ev.ignored = true
        } else {
          if (action === 'pause') r.pausedMs = now
          else if (action === 'hint') {
            const t = r.diffs.find((d) => !d.found)
            if (r.hintsLeft > 0 && t) {
              r.hintsLeft--
              r.hintsUsed++
              r.combo = 0
              r.hintTarget = t.index
              r.hintUntil = now + 4000
              ev.hintOk = true
              ev.hintDiff = { ...t }
            } else ev.hintOk = false
          } else if (action === 'click') {
            const px = Number(extra.x), py = Number(extra.y)
            r.clicks++
            let m = null, best = Infinity
            for (const d of r.diffs) {
              if (d.found) continue
              const dist = Math.hypot(px - d.x, py - d.y)
              if (dist <= Math.max(d.r, 36) && dist < best) { best = dist; m = d }
            }
            if (m) {
              m.found = true
              r.foundCount++
              r.combo++
              r.bestCombo = Math.max(r.bestCombo, r.combo)
              const pts = Math.min(350, 120 + (r.combo - 1) * 45)
              r.score += pts
              let bonusSec = 0
              if (r.timed && r.combo >= 2) { bonusSec = 5; r.limitMs += 5000 }
              if (r.hintTarget === m.index) { r.hintTarget = null; r.hintUntil = 0 }
              if (r.foundCount >= r.diffs.length) {
                r.won = true
                r.endMs = now
                r.score += Math.round((r.foundCount / r.clicks) * 250)
                if (r.timed) r.score += Math.max(0, Math.floor((r.limitMs - elapsed(now)) / 1000)) * 8
              }
              Object.assign(ev, { hit: true, diff: { ...m }, points: pts, bonusSec })
            } else {
              r.misses++
              r.combo = 0
              let penaltySec = 0
              if (r.timed) {
                penaltySec = Math.round(r.missPenaltyMs / 1000)
                r.penaltyMs += r.missPenaltyMs
                if (elapsed(now) >= r.limitMs) { r.lost = true; r.endMs = now }
              }
              Object.assign(ev, { hit: false, x: px, y: py, penaltySec })
            }
          }
        }
      }
    }
    const out = snap(now, ev)
    if (out.won && !savedWin) {
      savedWin = true
      out.finished = true
      rank(
        {
          sceneTitle: r.scene.title,
          modeId: r.mode.id,
          modeLabel: r.mode.label,
          timed: r.timed,
          score: out.score,
          elapsedMs: out.elapsedMs,
          accuracy: out.accuracy,
          date: new Date().toISOString().slice(0, 10),
        },
        r.scene.id,
        out.stars,
      )
    }
    return out
  }
}
