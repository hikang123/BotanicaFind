'use strict'

;(function () {
  const $ = (s) => document.querySelector(s)
  const paths = {
    leaf: 'M5 19C5 10 11 4 20 4c0 9-6 15-15 15Z M5 19l9-9',
    bolt: 'M14 2 4 14h7l-1 8 10-13h-7Z',
    book: 'M12 6Q6 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
    star: 'M12 2 15 9 22 10 17 15 18 22 12 18 6 22 7 15 2 10 9 9Z',
    cup: 'M7 3h10v6a5 5 0 0 1-10 0z M7 5H3v2q0 5 5 5m9-7h4v2q0 5-5 5m-4 2v6m-5 1h10',
    gear: 'M10 2h4l.6 2.6 2 .9 2.3-1.3 2.8 4-2 1.8v3.6l2 1.9-2.8 4-2.6-1.2-1.9.8L14 22h-4l-.6-2.9-2-.8-2.4 1.2-2.7-4 2-2V10l-2-1.8 2.7-4 2.4 1.3 2-.9z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0',
    search: 'M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16Z M21 21l-4.3-4.3',
    time: 'M21 12a9 9 0 1 0-18 0 9 9 0 1 0 18 0 M12 7v5l3 2',
    target: 'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20Z M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z',
    check: 'M20 6 9 17l-5-5',
    reset: 'M3 10a9 9 0 1 1 2 8M3 4v6h6',
    eye: 'M2 12Q12-3 22 12 12 27 2 12z M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0',
    pause: 'M7 5h3v14H7z M15 5h3v14h-3z',
    play: 'M7 4l13 8-13 8V4Z',
    chevLeft: 'M15 18l-6-6 6-6',
    chevRight: 'M9 18l6-6-6-6',
    close: 'M6 6l12 12M18 6 6 18',
  }

  const icon = (name) =>
    '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="' +
    (paths[name] || '') +
    '"/></svg>'

  document.querySelectorAll('[data-icon]').forEach((el) => el.insertAdjacentHTML('afterbegin', icon(el.dataset.icon)))

  const macBridge = window.webkit?.messageHandlers?.botanicaAudio
  if (macBridge) {
    document.addEventListener(
      'click',
      (e) => {
        if (e.target.closest('button:not(:disabled),input[type=checkbox]')) macBridge.postMessage('click')
      },
      true,
    )
  }

  const session = crypto.randomUUID?.() || Date.now() + '-' + Math.random()
  const SCENES = window.BotanicaScenes.SCENES
  const renderSceneToCanvas = window.BotanicaScenes.renderSceneToCanvas
  const audio = window.BotanicaAudio

  const canvasLeft = $('#canvasLeft')
  const canvasRight = $('#canvasRight')
  const overlayLeft = $('#overlayLeft')
  const overlayRight = $('#overlayRight')
  const loupeLeft = $('#loupeLeft')
  const loupeRight = $('#loupeRight')
  const stage = $('#stage')
  const popup = $('#popup')
  const modalContent = $('#content')

  let cfg = null
  let profile = {
    prefs: {
      music: true,
      sfx: true,
      loupe: true,
      reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
      autoPause: true,
      modeId: 'normal',
      timed: false,
      sceneIndex: 0,
    },
    records: [],
    cleared: {},
  }
  let state = null
  let received = 0
  let busy = false
  let hoverPos = null
  let wrongMarks = []
  let particles = []
  let toastTimer = null
  let rewardTimer = null
  let endHandled = false

  async function api(action, extra = {}) {
    if (typeof offline === 'function') return offline(action, extra)
    const res = await fetch('/api', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session, action, ...extra }),
      signal: AbortSignal.timeout(6000),
    })
    if (!res.ok) throw Error('server')
    return res.json()
  }

  function fmtTime(ms) {
    const s = Math.max(0, Math.floor(ms / 1000))
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0')
  }

  function toast(msg) {
    clearTimeout(toastTimer)
    const el = $('#message')
    el.textContent = msg
    el.style.display = 'block'
    toastTimer = setTimeout(() => (el.style.display = 'none'), 2500)
  }

  function showReward(msg) {
    clearTimeout(rewardTimer)
    const el = $('#reward')
    el.textContent = msg
    el.style.display = 'block'
    rewardTimer = setTimeout(() => (el.style.display = 'none'), 1900)
  }

  function applyPrefs() {
    document.body.classList.toggle('reduced', !!profile.prefs.reduced)
    audio.setMusic(profile.prefs.music)
    audio.setSfx(profile.prefs.sfx)
    $('#loupeBtn').setAttribute('aria-pressed', String(!!profile.prefs.loupe))
    $('#loupePair').classList.toggle('hidden', !profile.prefs.loupe)
  }

  function savePrefs() {
    api('prefs', { prefs: profile.prefs }).catch(() => {})
  }

  function buildModeTabs() {
    const el = $('#modes')
    el.replaceChildren()
    for (const m of cfg.modes) {
      const b = document.createElement('button')
      b.textContent = m.label
      b.title = `${m.differences}곳 · 힌트 ${m.hints}회`
      b.dataset.mode = m.id
      b.onclick = () => {
        audio.unlock()
        audio.click()
        profile.prefs.modeId = m.id
        savePrefs()
        setupGame()
      }
      el.append(b)
    }
  }

  function renderSceneDots() {
    const wrap = $('#sceneDots')
    wrap.replaceChildren()
    SCENES.forEach((sc, idx) => {
      const dot = document.createElement('span')
      if (state && state.sceneIndex === idx) dot.classList.add('active')
      else if (profile.cleared?.[sc.id]) dot.classList.add('cleared')
      dot.title = sc.title
      dot.onclick = () => {
        audio.unlock()
        audio.click()
        profile.prefs.sceneIndex = idx
        savePrefs()
        setupGame()
      }
      wrap.append(dot)
    })
  }

  function applyState(next) {
    state = next
    received = performance.now()
    syncHUD()
  }

  async function setupGame() {
    endHandled = false
    wrongMarks = []
    const next = await api('new', {
      sceneIndex: profile.prefs.sceneIndex || 0,
      mode: profile.prefs.modeId || cfg.defaultMode,
      timed: !!profile.prefs.timed,
    })
    applyState(next)
    const scene = SCENES[state.sceneIndex]
    renderSceneToCanvas(canvasLeft, scene, false, state.totalDiffs)
    renderSceneToCanvas(canvasRight, scene, true, state.totalDiffs)

    $('#sceneNumber').textContent = `SCENE ${String(state.sceneIndex + 1).padStart(2, '0')} / ${String(SCENES.length).padStart(2, '0')}`
    $('#sceneTitle').textContent = scene.title
    $('#sceneDesc').textContent = scene.desc
    $('#overlaySceneTitle').textContent = scene.title
    $('#overlayMeta').textContent =
      `${state.modeLabel} · ${state.totalDiffs}곳 찾기 · 힌트 ${state.hintsLeft}회` +
      (state.timed ? ` · ${Math.round(state.limitMs / 1000)}초` : '')

    $('#classic').setAttribute('aria-pressed', String(!state.timed))
    $('#rush').setAttribute('aria-pressed', String(state.timed))
    document.querySelectorAll('#modes button').forEach((b) => {
      b.setAttribute('aria-pressed', String(b.dataset.mode === state.modeId))
    })

    stage.classList.add('locked')
    $('#startOverlay').classList.remove('hidden')
    $('#pauseOverlay').classList.add('hidden')
    $('#guide').textContent = '난이도를 고르고 게임 시작을 눌러 주세요.'
    renderSceneDots()
  }

  async function startGame() {
    audio.unlock()
    audio.click()
    applyState(await api('start'))
    stage.classList.remove('locked')
    $('#startOverlay').classList.add('hidden')
    $('#pauseOverlay').classList.add('hidden')
    $('#guide').textContent = '양쪽 그림을 비교해 다른 부분을 찾아보세요!'
    audio.setPaused(false)
  }

  function liveElapsed() {
    if (!state || !state.started) return 0
    const running = !state.paused && !state.won && !state.lost
    const delta = running ? Math.max(0, performance.now() - received) : 0
    return state.elapsedMs + delta
  }

  function syncHUD() {
    if (!state) return
    $('#score').textContent = String(state.score)
    $('#chain').textContent = `콤보 ×${state.combo}`
    $('#foundCount').textContent = `${state.foundCount} / ${state.totalDiffs}`
    $('#accuracy').textContent = `${state.accuracy}%`
    $('#hintsLeft').textContent = String(state.hintsLeft)
    $('#hintBtn').disabled = !state.started || state.paused || state.won || state.lost || state.hintsLeft <= 0
    $('#pauseBtn').disabled = !state.started || state.won || state.lost

    const el = liveElapsed()
    const rem = state.timed ? Math.max(0, state.limitMs - el) : 0
    $('#clock').textContent = fmtTime(state.timed ? Math.ceil(rem / 1000) * 1000 : el)
    document.body.classList.toggle('urgent', state.timed && state.started && !state.paused && !state.won && !state.lost && rem <= 15000)

    const pct = state.timed ? (rem / Math.max(1, state.limitMs)) * 100 : (state.foundCount / Math.max(1, state.totalDiffs)) * 100
    $('#fill').style.width = `${Math.max(0, Math.min(100, pct))}%`

    if (state.timed && state.started && !state.paused && !state.won && !state.lost && rem <= 0 && !busy) {
      busy = true
      api('sync')
        .then((s) => {
          applyState(s)
          if (s.lost) handleGameEnd(false)
        })
        .finally(() => (busy = false))
    }
  }

  function spawnParticles(clientX, clientY, color = '#8ff0c2', count = 20) {
    if (profile.prefs.reduced) return
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4
      const spd = 1.8 + Math.random() * 4.5
      particles.push({ x: clientX, y: clientY, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd - 1.2, r: 2.5 + Math.random() * 3.5, color, life: 1 })
    }
  }

  async function handlePaneClick(pane, ev) {
    if (!state || !state.started || state.paused || state.won || state.lost || busy) return
    audio.unlock()
    busy = true
    try {
      const rect = pane.getBoundingClientRect()
      const x = ((ev.clientX - rect.left) / rect.width) * 1024
      const y = ((ev.clientY - rect.top) / rect.height) * 768
      const res = await api('click', { x, y })
      applyState(res)
      if (res.ignored) return

      if (res.hit) {
        audio.found(res.combo)
        spawnParticles(ev.clientX, ev.clientY, '#ecd086', 24)
        const bonusText = res.bonusSec ? ` · +${res.bonusSec}초` : ''
        showReward(`+${res.points}점 (${res.diff.label})${bonusText}`)
        $('#guide').textContent = `발견! ${res.diff.label} (${res.foundCount}/${res.totalDiffs})`
        if (res.won) await handleGameEnd(true)
      } else {
        audio.miss()
        wrongMarks.push({ x, y, until: performance.now() + 700 })
        stage.classList.remove('shake')
        void stage.offsetWidth
        stage.classList.add('shake')
        const pen = res.penaltySec ? ` (-${res.penaltySec}초)` : ''
        toast(`여기는 같은 부분입니다${pen}`)
        if (res.lost) await handleGameEnd(false)
      }
    } finally {
      busy = false
    }
  }

  async function handleGameEnd(won) {
    if (endHandled) return
    endHandled = true
    if (won) {
      audio.win()
      profile = await api('profile')
      renderSceneDots()
      openResultModal(true)
    } else {
      audio.lose()
      openResultModal(false)
    }
  }

  function drawOverlays() {
    const now = performance.now()
    wrongMarks = wrongMarks.filter((m) => m.until > now)
    for (const ov of [overlayLeft, overlayRight]) {
      const ctx = ov.getContext('2d')
      ctx.clearRect(0, 0, 1024, 768)
      if (!state) continue

      for (const d of state.differences) {
        if (!d.found) continue
        ctx.save()
        ctx.strokeStyle = '#8ff0c2'
        ctx.lineWidth = 6
        ctx.shadowColor = 'rgba(143, 240, 194, 0.7)'
        ctx.shadowBlur = 12
        ctx.beginPath()
        ctx.arc(d.x, d.y, Math.max(30, d.r * 0.82), 0, Math.PI * 2)
        ctx.stroke()
        ctx.strokeStyle = '#ecd086'
        ctx.lineWidth = 2.5
        ctx.beginPath()
        ctx.arc(d.x, d.y, Math.max(36, d.r * 0.94), 0, Math.PI * 2)
        ctx.stroke()
        ctx.restore()
      }

      if (state.hintActive && state.hintTargetIndex !== null) {
        const hd = state.differences[state.hintTargetIndex]
        if (hd && !hd.found) {
          const pulse = 0.5 + 0.5 * Math.sin(now / 140)
          ctx.save()
          ctx.strokeStyle = `rgba(236, 208, 134, ${0.55 + pulse * 0.45})`
          ctx.lineWidth = 6
          ctx.setLineDash([12, 8])
          ctx.beginPath()
          ctx.arc(hd.x, hd.y, 38 + pulse * 14, 0, Math.PI * 2)
          ctx.stroke()
          ctx.restore()
        }
      }

      for (const m of wrongMarks) {
        const alpha = (m.until - now) / 700
        ctx.save()
        ctx.strokeStyle = `rgba(255, 118, 118, ${alpha})`
        ctx.lineWidth = 6
        ctx.lineCap = 'round'
        ctx.beginPath()
        ctx.moveTo(m.x - 18, m.y - 18)
        ctx.lineTo(m.x + 18, m.y + 18)
        ctx.moveTo(m.x + 18, m.y - 18)
        ctx.lineTo(m.x - 18, m.y + 18)
        ctx.stroke()
        ctx.restore()
      }

      if (hoverPos && state.started && !state.paused && !state.won && !state.lost) {
        ctx.save()
        ctx.strokeStyle = 'rgba(236, 208, 134, 0.72)'
        ctx.lineWidth = 2.2
        ctx.beginPath()
        ctx.arc(hoverPos.x, hoverPos.y, 16, 0, Math.PI * 2)
        ctx.moveTo(hoverPos.x - 24, hoverPos.y)
        ctx.lineTo(hoverPos.x - 8, hoverPos.y)
        ctx.moveTo(hoverPos.x + 8, hoverPos.y)
        ctx.lineTo(hoverPos.x + 24, hoverPos.y)
        ctx.moveTo(hoverPos.x, hoverPos.y - 24)
        ctx.lineTo(hoverPos.x, hoverPos.y - 8)
        ctx.moveTo(hoverPos.x, hoverPos.y + 8)
        ctx.lineTo(hoverPos.x, hoverPos.y + 24)
        ctx.stroke()
        ctx.restore()
      }
    }

    if (profile.prefs.loupe && hoverPos && state && state.started && !state.paused) {
      const srcSize = 96
      const sx = Math.max(0, Math.min(1024 - srcSize, hoverPos.x - srcSize / 2))
      const sy = Math.max(0, Math.min(768 - srcSize, hoverPos.y - srcSize / 2))
      for (const [src, dst] of [[canvasLeft, loupeLeft], [canvasRight, loupeRight]]) {
        const lctx = dst.getContext('2d')
        lctx.clearRect(0, 0, 160, 160)
        lctx.drawImage(src, sx, sy, srcSize, srcSize, 0, 0, 160, 160)
        lctx.strokeStyle = 'rgba(236, 208, 134, 0.65)'
        lctx.lineWidth = 1.5
        lctx.beginPath()
        lctx.moveTo(80, 68)
        lctx.lineTo(80, 92)
        lctx.moveTo(68, 80)
        lctx.lineTo(92, 80)
        lctx.stroke()
      }
    }
  }

  function openModal(title, bodyHtml, onReady) {
    modalContent.innerHTML = `<div class="modal-head"><h2>${title}</h2><button class="close-btn" id="closeModalBtn" aria-label="닫기">${icon('close')}</button></div>${bodyHtml}`
    $('#closeModalBtn').onclick = () => popup.close()
    if (onReady) onReady()
    if (!popup.open) popup.showModal()
  }

  function openResultModal(won) {
    const scene = SCENES[state.sceneIndex]
    const starStr = won ? '★'.repeat(state.stars) + '☆'.repeat(3 - state.stars) : '☆☆☆'
    openModal(
      won ? '온실의 비밀을 모두 찾았습니다!' : '시간이 종료되었습니다',
      `<div class="result-summary">
        <div class="result-stars">${starStr}</div>
        <p style="margin:0;color:var(--muted)">${scene.title} · ${state.modeLabel} (${state.timed ? '시간 도전' : '클래식'})</p>
        <div class="result-grid">
          <div class="result-box"><span>최종 점수</span><b>${state.score}</b></div>
          <div class="result-box"><span>소요 시간</span><b>${fmtTime(state.elapsedMs)}</b></div>
          <div class="result-box"><span>정확도</span><b>${state.accuracy}%</b></div>
        </div>
        <div class="overlay-actions">
          <button id="resNext" class="primary-cta">${won ? '다음 장면으로' : '다시 도전'}</button>
          <button id="resReplay" class="ghost-btn">이 장면 다시하기</button>
        </div>
      </div>`,
      () => {
        $('#resNext').onclick = async () => {
          popup.close()
          if (won) {
            profile.prefs.sceneIndex = (state.sceneIndex + 1) % SCENES.length
            savePrefs()
          }
          await setupGame()
          await startGame()
        }
        $('#resReplay').onclick = async () => {
          popup.close()
          await setupGame()
          await startGame()
        }
      },
    )
  }

  async function openGallery() {
    audio.click()
    profile = await api('profile')
    const cleared = profile.cleared || {}
    const items = SCENES.map((sc, idx) => {
      const rec = cleared[sc.id]
      const stars = rec ? '★'.repeat(rec.stars) + '☆'.repeat(3 - rec.stars) : '미발견'
      return `<div class="gallery-item ${rec ? '' : 'locked'}" data-idx="${idx}"><canvas width="1024" height="768" id="gal_${idx}"></canvas><div class="gallery-meta"><strong>${idx + 1}. ${sc.title}</strong><span>${stars}${rec ? ' · ' + rec.bestScore + '점' : ''}</span></div></div>`
    }).join('')
    openModal(`온실 도감 (${Object.keys(cleared).length} / ${SCENES.length})`, `<div class="gallery-grid">${items}</div>`, () => {
      SCENES.forEach((sc, idx) => {
        const c = $(`#gal_${idx}`)
        if (c) renderSceneToCanvas(c, sc, false, 0)
      })
      modalContent.querySelectorAll('.gallery-item').forEach((el) => {
        el.onclick = () => {
          profile.prefs.sceneIndex = Number(el.dataset.idx)
          savePrefs()
          popup.close()
          setupGame()
        }
      })
    })
  }

  async function openRecords() {
    audio.click()
    profile = await api('profile')
    const recs = profile.records || []
    const rows = recs.length
      ? recs.slice(0, 15).map((r, i) => `<tr><td>${i + 1}</td><td>${r.sceneTitle}</td><td>${r.modeLabel} · ${r.timed ? '시간' : '클래식'}</td><td><strong>${r.score}</strong></td><td>${fmtTime(r.elapsedMs)}</td><td>${r.accuracy}%</td></tr>`).join('')
      : `<tr><td colspan="6" style="text-align:center;color:var(--muted);padding:26px">아직 기록이 없습니다. 첫 장면을 완료해 보세요!</td></tr>`
    openModal('최고 기록', `<table class="records-table"><thead><tr><th>#</th><th>장면</th><th>모드</th><th>점수</th><th>시간</th><th>정확도</th></tr></thead><tbody>${rows}</tbody></table>`)
  }

  function openSettings() {
    audio.click()
    openModal(
      '환경 설정',
      `<div>
        <div class="setting-row"><label><strong>배경 음악</strong><small>온실 하프 앰비언트 배경음</small></label><input type="checkbox" id="optMusic" ${profile.prefs.music ? 'checked' : ''}></div>
        <div class="setting-row"><label><strong>효과음</strong><small>발견, 힌트, 클릭 효과음</small></label><input type="checkbox" id="optSfx" ${profile.prefs.sfx ? 'checked' : ''}></div>
        <div class="setting-row"><label><strong>동기화 돋보기</strong><small>마우스 위치를 양쪽 화면에서 확대 비교</small></label><input type="checkbox" id="optLoupe" ${profile.prefs.loupe ? 'checked' : ''}></div>
        <div class="setting-row"><label><strong>자동 일시정지</strong><small>창을 벗어나면 자동으로 일시정지</small></label><input type="checkbox" id="optAutoPause" ${profile.prefs.autoPause ? 'checked' : ''}></div>
        <div class="setting-row"><label><strong>모션 줄이기</strong><small>입자 효과와 흔들림 애니메이션 최소화</small></label><input type="checkbox" id="optReduced" ${profile.prefs.reduced ? 'checked' : ''}></div>
      </div>`,
      () => {
        const bind = (id, key) => {
          $(id).onchange = (e) => {
            profile.prefs[key] = e.target.checked
            applyPrefs()
            savePrefs()
          }
        }
        bind('#optMusic', 'music')
        bind('#optSfx', 'sfx')
        bind('#optLoupe', 'loupe')
        bind('#optAutoPause', 'autoPause')
        bind('#optReduced', 'reduced')
      },
    )
  }

  for (const pane of [$('#paneLeft'), $('#paneRight')]) {
    pane.addEventListener('pointermove', (ev) => {
      const rect = pane.getBoundingClientRect()
      hoverPos = { x: ((ev.clientX - rect.left) / rect.width) * 1024, y: ((ev.clientY - rect.top) / rect.height) * 768 }
    })
    pane.addEventListener('pointerleave', () => (hoverPos = null))
    pane.addEventListener('click', (ev) => handlePaneClick(pane, ev))
  }

  $('#startBtn').onclick = startGame
  $('#resumeBtn').onclick = async () => {
    audio.click()
    applyState(await api('resume'))
    $('#pauseOverlay').classList.add('hidden')
    stage.classList.remove('locked')
    audio.setPaused(false)
  }
  $('#restartFromPause').onclick = async () => {
    audio.click()
    await setupGame()
    await startGame()
  }
  $('#resetBtn').onclick = async () => {
    audio.unlock()
    audio.click()
    await setupGame()
    await startGame()
  }
  $('#hintBtn').onclick = async () => {
    audio.unlock()
    const res = await api('hint')
    applyState(res)
    if (res.hintOk) {
      audio.hint()
      toast(`힌트: ${res.hintDiff.label}`)
    }
  }
  $('#pauseBtn').onclick = async () => {
    if (!state || !state.started || state.won || state.lost) return
    audio.click()
    const res = await api(state.paused ? 'resume' : 'pause')
    applyState(res)
    $('#pauseOverlay').classList.toggle('hidden', !res.paused)
    stage.classList.toggle('locked', res.paused)
    audio.setPaused(res.paused)
  }
  $('#classic').onclick = () => {
    audio.unlock()
    audio.click()
    profile.prefs.timed = false
    savePrefs()
    setupGame()
  }
  $('#rush').onclick = () => {
    audio.unlock()
    audio.click()
    profile.prefs.timed = true
    savePrefs()
    setupGame()
  }
  $('#prevScene').onclick = () => {
    audio.unlock()
    audio.click()
    profile.prefs.sceneIndex = (profile.prefs.sceneIndex - 1 + SCENES.length) % SCENES.length
    savePrefs()
    setupGame()
  }
  $('#nextScene').onclick = () => {
    audio.unlock()
    audio.click()
    profile.prefs.sceneIndex = (profile.prefs.sceneIndex + 1) % SCENES.length
    savePrefs()
    setupGame()
  }
  $('#loupeBtn').onclick = () => {
    audio.click()
    profile.prefs.loupe = !profile.prefs.loupe
    applyPrefs()
    savePrefs()
  }
  $('#galleryBtn').onclick = openGallery
  $('#recordsBtn').onclick = openRecords
  $('#settingsBtn').onclick = openSettings

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (popup.open) popup.close()
      else $('#pauseBtn').click()
    } else if (!popup.open && (e.key === 'h' || e.key === 'H')) $('#hintBtn').click()
    else if (!popup.open && (e.key === 'm' || e.key === 'M')) $('#loupeBtn').click()
  })

  window.addEventListener('blur', async () => {
    if (profile.prefs.autoPause && state && state.started && !state.paused && !state.won && !state.lost) {
      applyState(await api('pause'))
      $('#pauseOverlay').classList.remove('hidden')
      stage.classList.add('locked')
      audio.setPaused(true)
    }
  })

  const ambCanvas = $('#ambient')
  const fxCanvas = $('#fx')
  const fireflies = Array.from({ length: 34 }, () => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00025,
    vy: -0.0001 - Math.random() * 0.00025,
    r: 1.4 + Math.random() * 2.4,
    phase: Math.random() * Math.PI * 2,
  }))

  function resizeFull() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2)
    for (const c of [ambCanvas, fxCanvas]) {
      c.width = Math.floor(window.innerWidth * dpr)
      c.height = Math.floor(window.innerHeight * dpr)
      c.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0)
    }
  }
  window.addEventListener('resize', resizeFull)
  resizeFull()

  function loop() {
    syncHUD()
    drawOverlays()
    const actx = ambCanvas.getContext('2d')
    const W = window.innerWidth, H = window.innerHeight
    actx.clearRect(0, 0, W, H)
    if (!profile.prefs.reduced) {
      for (const f of fireflies) {
        f.x = (f.x + f.vx + 1) % 1
        f.y = (f.y + f.vy + 1) % 1
        f.phase += 0.025
        actx.fillStyle = `rgba(236, 212, 134, ${0.25 + 0.5 * (0.5 + 0.5 * Math.sin(f.phase))})`
        actx.beginPath()
        actx.arc(f.x * W, f.y * H, f.r, 0, Math.PI * 2)
        actx.fill()
      }
    }
    const fctx = fxCanvas.getContext('2d')
    fctx.clearRect(0, 0, W, H)
    particles = particles.filter((p) => p.life > 0.02)
    for (const p of particles) {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.14
      p.life *= 0.94
      fctx.globalAlpha = p.life
      fctx.fillStyle = p.color
      fctx.beginPath()
      fctx.arc(p.x, p.y, p.r, 0, Math.PI * 2)
      fctx.fill()
    }
    fctx.globalAlpha = 1
    requestAnimationFrame(loop)
  }

  ;(async () => {
    cfg = await api('config')
    const p = await api('profile')
    if (p && p.prefs) {
      profile = { prefs: { ...profile.prefs, ...p.prefs }, records: p.records || [], cleared: p.cleared || {} }
    }
    buildModeTabs()
    applyPrefs()
    await setupGame()
    requestAnimationFrame(loop)
  })()
})()
