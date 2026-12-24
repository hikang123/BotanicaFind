'use strict'

;(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory()
  } else {
    root.BotanicaEngine = factory()
  }
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const DEFAULT_CONFIG = {
    defaultMode: 'normal',
    modes: [
      { id: 'easy', label: '쉬움', differences: 5, hints: 3, seconds: 75, missPenaltySec: 3 },
      { id: 'normal', label: '보통', differences: 7, hints: 2, seconds: 95, missPenaltySec: 4 },
      { id: 'hard', label: '어려움', differences: 10, hints: 1, seconds: 120, missPenaltySec: 5 },
    ],
  }

  function createEngine(config = DEFAULT_CONFIG, scenes = []) {
    const cfg = config && config.modes ? config : DEFAULT_CONFIG
    let state = null

    function getMode(id) {
      return cfg.modes.find((m) => m.id === id) || cfg.modes[0]
    }

    function newGame({ sceneIndex = 0, modeId = cfg.defaultMode, timed = false, now = Date.now() } = {}) {
      const safeIndex = scenes.length ? ((sceneIndex % scenes.length) + scenes.length) % scenes.length : 0
      const scene = scenes[safeIndex] || { id: 'scene-0', differences: [] }
      const mode = getMode(modeId)
      const count = Math.min(mode.differences, scene.differences.length)
      const activeDiffs = scene.differences.slice(0, count).map((d, idx) => ({
        ...d,
        index: idx,
        found: false,
      }))

      state = {
        sceneIndex: safeIndex,
        sceneId: scene.id,
        modeId: mode.id,
        modeLabel: mode.label,
        timed: !!timed,
        started: false,
        paused: false,
        won: false,
        lost: false,
        differences: activeDiffs,
        foundCount: 0,
        totalDiffs: activeDiffs.length,
        hintsLeft: mode.hints,
        hintsUsed: 0,
        clicks: 0,
        misses: 0,
        score: 0,
        combo: 0,
        bestCombo: 0,
        elapsedMs: 0,
        limitMs: mode.seconds * 1000,
        missPenaltyMs: (mode.missPenaltySec || 3) * 1000,
        lastTickAt: now,
        hintTargetIndex: null,
        hintUntil: 0,
      }
      return snapshot(now)
    }

    function advanceClock(now) {
      if (!state || !state.started || state.paused || state.won || state.lost) {
        if (state) state.lastTickAt = now
        return
      }
      const dt = Math.max(0, now - state.lastTickAt)
      state.elapsedMs += dt
      state.lastTickAt = now
      if (state.timed && state.elapsedMs >= state.limitMs) {
        state.elapsedMs = state.limitMs
        state.lost = true
      }
    }

    function start(now = Date.now()) {
      if (!state) return null
      if (!state.started && !state.won && !state.lost) {
        state.started = true
        state.paused = false
        state.lastTickAt = now
      }
      return snapshot(now)
    }

    function togglePause(force, now = Date.now()) {
      if (!state || !state.started || state.won || state.lost) return snapshot(now)
      advanceClock(now)
      const next = typeof force === 'boolean' ? force : !state.paused
      state.paused = next
      state.lastTickAt = now
      return snapshot(now)
    }

    function clickAt(x, y, now = Date.now()) {
      if (!state || !state.started || state.paused || state.won || state.lost) {
        return { hit: false, ignored: true, state: snapshot(now) }
      }
      advanceClock(now)
      if (state.lost) return { hit: false, ignored: true, state: snapshot(now) }

      state.clicks += 1

      let matched = null
      let bestDist = Infinity
      for (const d of state.differences) {
        if (d.found) continue
        const dx = x - d.x
        const dy = y - d.y
        const dist = Math.hypot(dx, dy)
        const hitRadius = Math.max(d.r || 38, 36)
        if (dist <= hitRadius && dist < bestDist) {
          bestDist = dist
          matched = d
        }
      }

      if (matched) {
        matched.found = true
        state.foundCount += 1
        state.combo += 1
        if (state.combo > state.bestCombo) state.bestCombo = state.combo
        const points = Math.min(350, 120 + (state.combo - 1) * 45)
        state.score += points
        let bonusSec = 0
        if (state.timed && state.combo >= 2) {
          bonusSec = 5
          state.limitMs += bonusSec * 1000
        }
        if (state.hintTargetIndex === matched.index) {
          state.hintTargetIndex = null
          state.hintUntil = 0
        }
        if (state.foundCount >= state.totalDiffs) {
          state.won = true
          // Accuracy & speed bonus
          const acc = state.clicks > 0 ? state.foundCount / state.clicks : 1
          state.score += Math.round(acc * 250)
          if (state.timed) {
            const remSec = Math.max(0, Math.floor((state.limitMs - state.elapsedMs) / 1000))
            state.score += remSec * 8
          }
        }
        return {
          hit: true,
          diff: { ...matched },
          points,
          bonusSec,
          won: state.won,
          state: snapshot(now),
        }
      } else {
        state.misses += 1
        state.combo = 0
        let penaltySec = 0
        if (state.timed) {
          penaltySec = Math.round(state.missPenaltyMs / 1000)
          state.elapsedMs = Math.min(state.limitMs, state.elapsedMs + state.missPenaltyMs)
          if (state.elapsedMs >= state.limitMs) {
            state.lost = true
          }
        }
        return {
          hit: false,
          x,
          y,
          penaltySec,
          lost: state.lost,
          state: snapshot(now),
        }
      }
    }

    function useHint(now = Date.now()) {
      if (!state || !state.started || state.paused || state.won || state.lost) {
        return { ok: false, state: snapshot(now) }
      }
      advanceClock(now)
      if (state.lost || state.hintsLeft <= 0) {
        return { ok: false, state: snapshot(now) }
      }
      const unfound = state.differences.find((d) => !d.found)
      if (!unfound) return { ok: false, state: snapshot(now) }
      state.hintsLeft -= 1
      state.hintsUsed += 1
      state.combo = 0
      state.hintTargetIndex = unfound.index
      state.hintUntil = now + 4000
      return { ok: true, diff: { ...unfound }, state: snapshot(now) }
    }

    function tick(now = Date.now()) {
      advanceClock(now)
      return snapshot(now)
    }

    function accuracy() {
      if (!state || state.clicks === 0) return 100
      return Math.round((state.foundCount / state.clicks) * 100)
    }

    function stars() {
      if (!state || !state.won) return 0
      const acc = accuracy()
      if (acc >= 88 && state.hintsUsed === 0) return 3
      if (acc >= 70) return 2
      return 1
    }

    function snapshot(now = Date.now()) {
      if (!state) return null
      const remainingMs = state.timed ? Math.max(0, state.limitMs - state.elapsedMs) : 0
      return {
        ...state,
        differences: state.differences.map((d) => ({ ...d })),
        accuracy: accuracy(),
        stars: stars(),
        remainingMs,
        hintActive: state.hintTargetIndex !== null && now < state.hintUntil,
      }
    }

    return {
      config: cfg,
      newGame,
      start,
      togglePause,
      clickAt,
      useHint,
      tick,
      snapshot,
    }
  }

  function rankRecords(records, nextRecord) {
    const list = nextRecord ? [nextRecord, ...records] : [...records]
    list.sort((a, b) => {
      if (a.score !== b.score) return b.score - a.score
      if (a.elapsedMs !== b.elapsedMs) return a.elapsedMs - b.elapsedMs
      return b.accuracy - a.accuracy
    })
    const counts = {}
    const out = []
    for (const r of list) {
      const key = `${r.modeId}:${r.timed ? 'rush' : 'classic'}`
      counts[key] = (counts[key] || 0) + 1
      if (counts[key] <= 10) out.push(r)
    }
    return out
  }

  return { createEngine, rankRecords, DEFAULT_CONFIG }
})
