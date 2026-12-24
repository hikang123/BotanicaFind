package main

import (
	"encoding/json"
	"math"
	"os"
	"path/filepath"
	"sort"
	"sync"
	"time"
)

type WinMode struct {
	ID             string `json:"id"`
	Label          string `json:"label"`
	Differences    int    `json:"differences"`
	Hints          int    `json:"hints"`
	Seconds        int    `json:"seconds"`
	MissPenaltySec int    `json:"missPenaltySec"`
}

type WinConfig struct {
	Port    int       `json:"port"`
	Open    bool      `json:"openBrowser"`
	Default string    `json:"defaultMode"`
	Modes   []WinMode `json:"modes"`
}

type DiffSpec struct {
	Index int     `json:"index"`
	X     float64 `json:"x"`
	Y     float64 `json:"y"`
	R     float64 `json:"r"`
	Label string  `json:"label"`
	Found bool    `json:"found"`
}

type SceneSpec struct {
	ID          string     `json:"id"`
	Title       string     `json:"title"`
	Differences []DiffSpec `json:"differences"`
}

var Scenes = []SceneSpec{
	{
		ID: "conservatory", Title: "유리 온실의 아침",
		Differences: []DiffSpec{
			{X: 512, Y: 118, R: 50, Label: "스테인드글라스 장미창 색"},
			{X: 210, Y: 252, R: 46, Label: "매달린 화분의 덩굴"},
			{X: 830, Y: 207, R: 46, Label: "황동 랜턴의 불빛"},
			{X: 210, Y: 440, R: 54, Label: "몬스테라 화분 색상"},
			{X: 432, Y: 435, R: 54, Label: "황동 물뿌리개 방향"},
			{X: 682, Y: 336, R: 40, Label: "난초 꽃송이 개수"},
			{X: 892, Y: 316, R: 42, Label: "고사리 위의 황금 나비"},
			{X: 355, Y: 215, R: 44, Label: "날아가는 나비 색상"},
			{X: 340, Y: 538, R: 46, Label: "책 더미 맨 위의 붉은 책"},
			{X: 652, Y: 684, R: 44, Label: "고양이 목의 방울"},
		},
	},
	{
		ID: "lotus-pond", Title: "연못의 수련 정원",
		Differences: []DiffSpec{
			{X: 259, Y: 64, R: 46, Label: "나무 데크 위의 등불"},
			{X: 883, Y: 156, R: 44, Label: "석등 안의 불빛"},
			{X: 465, Y: 395, R: 50, Label: "중앙의 작은 연잎"},
			{X: 205, Y: 305, R: 48, Label: "왼쪽 수련 꽃 색상"},
			{X: 265, Y: 580, R: 46, Label: "아래쪽 분홍 수련"},
			{X: 565, Y: 590, R: 46, Label: "오른쪽 아래 수련 색상"},
			{X: 435, Y: 495, R: 54, Label: "주황 비단잉어의 방향"},
			{X: 755, Y: 620, R: 52, Label: "오른쪽 비단잉어 색상"},
			{X: 505, Y: 125, R: 44, Label: "물 위의 잠자리"},
			{X: 795, Y: 385, R: 44, Label: "연잎 위의 청개구리"},
		},
	},
	{
		ID: "apothecary", Title: "허브 약초사의 책상",
		Differences: []DiffSpec{
			{X: 165, Y: 170, R: 48, Label: "왼쪽 첫 번째 약병 색상"},
			{X: 385, Y: 80, R: 42, Label: "세 번째 약병 코르크 마개"},
			{X: 895, Y: 135, R: 50, Label: "오른쪽 끝 라벤더 다발"},
			{X: 190, Y: 345, R: 50, Label: "중간 선반 발광 약병"},
			{X: 495, Y: 315, R: 56, Label: "황동 천칭 저울의 기울기"},
			{X: 827, Y: 352, R: 42, Label: "테라리움 안의 버섯"},
			{X: 412, Y: 645, R: 48, Label: "스케치북 속 꽃 색깔"},
			{X: 185, Y: 585, R: 46, Label: "돌절구의 절굿공이"},
			{X: 814, Y: 516, R: 44, Label: "밀랍 양초의 불꽃"},
			{X: 912, Y: 635, R: 48, Label: "깃털 펜의 색상"},
		},
	},
	{
		ID: "mushroom-glade", Title: "버섯 요정의 숲길",
		Differences: []DiffSpec{
			{X: 845, Y: 118, R: 52, Label: "밤하늘의 달 모양"},
			{X: 220, Y: 405, R: 62, Label: "거대 버섯 갓의 색상"},
			{X: 355, Y: 565, R: 48, Label: "작은 주황 버섯"},
			{X: 690, Y: 415, R: 56, Label: "푸른 버섯의 반점 색상"},
			{X: 860, Y: 505, R: 52, Label: "오른쪽 버섯 갓 색상"},
			{X: 175, Y: 185, R: 48, Label: "나뭇가지 위의 부엉이"},
			{X: 512, Y: 235, R: 46, Label: "중앙의 황금 반딧불이"},
			{X: 132, Y: 648, R: 44, Label: "고사리 위의 노란 꽃"},
			{X: 652, Y: 670, R: 44, Label: "이끼 돌 위의 달팽이"},
			{X: 412, Y: 115, R: 46, Label: "발광 덩굴 열매 색상"},
		},
	},
	{
		ID: "cactus-pavilion", Title: "선인장 사막 온실",
		Differences: []DiffSpec{
			{X: 512, Y: 175, R: 56, Label: "사막 태양의 크기"},
			{X: 274, Y: 335, R: 48, Label: "사와로 선인장 오른쪽 팔"},
			{X: 214, Y: 230, R: 42, Label: "선인장 꼭대기 꽃"},
			{X: 395, Y: 572, R: 48, Label: "화분 무늬 띠 색상"},
			{X: 668, Y: 405, R: 46, Label: "부채선인장 오른쪽 잎"},
			{X: 828, Y: 390, R: 54, Label: "기둥 선인장 색상"},
			{X: 315, Y: 262, R: 42, Label: "마크라메 화분 술 장식"},
			{X: 512, Y: 692, R: 56, Label: "러그 다이아몬드 문양 색"},
			{X: 182, Y: 668, R: 48, Label: "모래 위의 사막 도마뱀"},
			{X: 785, Y: 172, R: 48, Label: "하늘을 나는 새의 수"},
		},
	},
	{
		ID: "butterfly-pavilion", Title: "나비의 화원",
		Differences: []DiffSpec{
			{X: 512, Y: 478, R: 56, Label: "정원 벤치 색상"},
			{X: 155, Y: 195, R: 54, Label: "매달린 황금 새장"},
			{X: 155, Y: 540, R: 54, Label: "왼쪽 수국 꽃 색상"},
			{X: 795, Y: 560, R: 44, Label: "오른쪽 수국 꽃송이"},
			{X: 576, Y: 635, R: 44, Label: "네 번째 튤립 색상"},
			{X: 512, Y: 160, R: 48, Label: "중앙 상단 제왕나비"},
			{X: 315, Y: 290, R: 48, Label: "왼쪽 날아가는 나비 색"},
			{X: 755, Y: 215, R: 48, Label: "오른쪽 상단 분홍 나비"},
			{X: 645, Y: 375, R: 44, Label: "벤치 위 노란 나비 각도"},
			{X: 412, Y: 500, R: 48, Label: "벤치 위의 밀짚모자"},
		},
	},
	{
		ID: "autumn-tea", Title: "단풍 찻집 정원",
		Differences: []DiffSpec{
			{X: 220, Y: 130, R: 50, Label: "왼쪽 종이 등불 색상"},
			{X: 512, Y: 112, R: 50, Label: "가운데 매달린 등불"},
			{X: 455, Y: 595, R: 58, Label: "도자기 찻주전자 색상"},
			{X: 558, Y: 515, R: 46, Label: "주전자에서 피어오르는 김"},
			{X: 732, Y: 646, R: 44, Label: "오른쪽 두 번째 찻잔"},
			{X: 282, Y: 636, R: 44, Label: "접시 위의 화과자 색상"},
			{X: 130, Y: 472, R: 52, Label: "분재 화분 색상"},
			{X: 790, Y: 326, R: 46, Label: "단풍나무 잎 색상"},
			{X: 355, Y: 330, R: 44, Label: "떨어지는 단풍잎"},
			{X: 92, Y: 195, R: 48, Label: "왼쪽 상단 풍경 종"},
		},
	},
	{
		ID: "biolum-dome", Title: "야간 발광 온실",
		Differences: []DiffSpec{
			{X: 512, Y: 340, R: 56, Label: "중앙 달빛꽃 색상"},
			{X: 418, Y: 415, R: 44, Label: "왼쪽 달빛꽃 봉오리"},
			{X: 608, Y: 412, R: 44, Label: "오른쪽 달빛꽃 색상"},
			{X: 136, Y: 535, R: 46, Label: "왼쪽 보라색 수정 기둥"},
			{X: 825, Y: 505, R: 54, Label: "오른쪽 수정 기둥 색상"},
			{X: 318, Y: 618, R: 46, Label: "왼쪽 반딧불이 병 불빛"},
			{X: 710, Y: 622, R: 46, Label: "오른쪽 반딧불이 유리병"},
			{X: 275, Y: 215, R: 48, Label: "왼쪽 발광 나방"},
			{X: 765, Y: 225, R: 48, Label: "오른쪽 발광 나방 색상"},
			{X: 520, Y: 125, R: 50, Label: "밤하늘의 별똥별"},
		},
	},
}

type WinRecord struct {
	SceneTitle string `json:"sceneTitle"`
	ModeID     string `json:"modeId"`
	ModeLabel  string `json:"modeLabel"`
	Timed      bool   `json:"timed"`
	Score      int    `json:"score"`
	ElapsedMs  int    `json:"elapsedMs"`
	Accuracy   int    `json:"accuracy"`
	Date       string `json:"date"`
}

type ClearedEntry struct {
	Stars     int `json:"stars"`
	BestScore int `json:"bestScore"`
}

type NativeProfile struct {
	Prefs   map[string]any          `json:"prefs"`
	Records []WinRecord             `json:"records"`
	Cleared map[string]ClearedEntry `json:"cleared"`
}

type Round struct {
	cfg           WinConfig
	mode          WinMode
	sceneIndex    int
	scene         SceneSpec
	diffs         []DiffSpec
	timed         bool
	limitMs       int64
	missPenaltyMs int64
	hintsLeft     int
	hintsUsed     int
	clicks        int
	misses        int
	foundCount    int
	combo         int
	bestCombo     int
	score         int
	started       bool
	won           bool
	lost          bool
	hasStart      bool
	startMs       int64
	hasEnd        bool
	endMs         int64
	hasPaused     bool
	pausedMs      int64
	penaltyMs     int64
	hintTarget    *int
	hintUntil     int64
}

func NewRound(cfg WinConfig, sceneIdx int, modeID string, timed bool) *Round {
	if modeID == "" {
		modeID = cfg.Default
	}
	mode := cfg.Modes[0]
	for _, m := range cfg.Modes {
		if m.ID == modeID {
			mode = m
			break
		}
	}
	n := len(Scenes)
	idx := ((sceneIdx % n) + n) % n
	sc := Scenes[idx]
	count := mode.Differences
	if count > len(sc.Differences) {
		count = len(sc.Differences)
	}
	diffs := make([]DiffSpec, count)
	for i := 0; i < count; i++ {
		d := sc.Differences[i]
		d.Index = i
		d.Found = false
		diffs[i] = d
	}
	pen := mode.MissPenaltySec
	if pen <= 0 {
		pen = 3
	}
	return &Round{
		cfg:           cfg,
		mode:          mode,
		sceneIndex:    idx,
		scene:         sc,
		diffs:         diffs,
		timed:         timed,
		limitMs:       int64(mode.Seconds) * 1000,
		missPenaltyMs: int64(pen) * 1000,
		hintsLeft:     mode.Hints,
	}
}

func (r *Round) rawElapsed(now int64) int64 {
	if !r.started || !r.hasStart {
		return 0
	}
	stop := now
	if r.hasEnd {
		stop = r.endMs
	} else if r.hasPaused {
		stop = r.pausedMs
	}
	v := stop - r.startMs + r.penaltyMs
	if v < 0 {
		return 0
	}
	return v
}

func (r *Round) Advance(now int64) {
	if !r.started || r.hasPaused || r.won || r.lost {
		return
	}
	if r.timed && r.rawElapsed(now) >= r.limitMs {
		r.lost = true
		r.hasEnd = true
		r.endMs = now
	}
}

func (r *Round) Accuracy() int {
	if r.clicks == 0 {
		return 100
	}
	return int(math.Round(float64(r.foundCount) / float64(r.clicks) * 100))
}

func (r *Round) Stars() int {
	if !r.won {
		return 0
	}
	acc := r.Accuracy()
	if acc >= 88 && r.hintsUsed == 0 {
		return 3
	}
	if acc >= 70 {
		return 2
	}
	return 1
}

func (r *Round) Act(action string, now int64, x, y float64) map[string]any {
	r.Advance(now)
	ev := map[string]any{}
	if action == "sync" || r.won || r.lost {
		return r.Snapshot(now, ev)
	}
	switch action {
	case "start":
		if !r.started {
			r.started = true
			r.hasStart = true
			r.startMs = now
		}
	case "pause":
		if r.started && !r.hasPaused {
			r.hasPaused = true
			r.pausedMs = now
		}
	case "resume":
		if r.hasPaused {
			delta := now - r.pausedMs
			if r.hasStart {
				r.startMs += delta
			}
			if r.hintUntil > 0 {
				r.hintUntil += delta
			}
			r.hasPaused = false
		}
	case "hint":
		if !r.started || r.hasPaused || r.hintsLeft <= 0 {
			ev["hintOk"] = false
			break
		}
		var target *DiffSpec
		for i := range r.diffs {
			if !r.diffs[i].Found {
				target = &r.diffs[i]
				break
			}
		}
		if target == nil {
			ev["hintOk"] = false
			break
		}
		r.hintsLeft--
		r.hintsUsed++
		r.combo = 0
		idx := target.Index
		r.hintTarget = &idx
		r.hintUntil = now + 4000
		ev["hintOk"] = true
		ev["hintDiff"] = *target
	case "click":
		if !r.started || r.hasPaused {
			ev["ignored"] = true
			break
		}
		r.clicks++
		var matched *DiffSpec
		bestDist := math.Inf(1)
		for i := range r.diffs {
			if r.diffs[i].Found {
				continue
			}
			dist := math.Hypot(x-r.diffs[i].X, y-r.diffs[i].Y)
			radius := math.Max(r.diffs[i].R, 36)
			if dist <= radius && dist < bestDist {
				bestDist = dist
				matched = &r.diffs[i]
			}
		}
		if matched != nil {
			matched.Found = true
			r.foundCount++
			r.combo++
			if r.combo > r.bestCombo {
				r.bestCombo = r.combo
			}
			pts := 120 + (r.combo-1)*45
			if pts > 350 {
				pts = 350
			}
			r.score += pts
			bonusSec := 0
			if r.timed && r.combo >= 2 {
				bonusSec = 5
				r.limitMs += 5000
			}
			if r.hintTarget != nil && *r.hintTarget == matched.Index {
				r.hintTarget = nil
				r.hintUntil = 0
			}
			if r.foundCount >= len(r.diffs) {
				r.won = true
				r.hasEnd = true
				r.endMs = now
				acc := float64(r.foundCount) / float64(r.clicks)
				r.score += int(math.Round(acc * 250))
				if r.timed {
					remSec := (r.limitMs - r.rawElapsed(now)) / 1000
					if remSec > 0 {
						r.score += int(remSec) * 8
					}
				}
			}
			ev["hit"] = true
			ev["diff"] = *matched
			ev["points"] = pts
			ev["bonusSec"] = bonusSec
		} else {
			r.misses++
			r.combo = 0
			penSec := 0
			if r.timed {
				penSec = int(math.Round(float64(r.missPenaltyMs) / 1000))
				r.penaltyMs += r.missPenaltyMs
				if r.rawElapsed(now) >= r.limitMs {
					r.lost = true
					r.hasEnd = true
					r.endMs = now
				}
			}
			ev["hit"] = false
			ev["x"] = x
			ev["y"] = y
			ev["penaltySec"] = penSec
		}
	}
	return r.Snapshot(now, ev)
}

func (r *Round) Snapshot(now int64, extra map[string]any) map[string]any {
	r.Advance(now)
	elapsed := r.rawElapsed(now)
	if r.timed && elapsed > r.limitMs {
		elapsed = r.limitMs
	}
	remaining := int64(0)
	if r.timed {
		remaining = r.limitMs - elapsed
		if remaining < 0 {
			remaining = 0
		}
	}
	diffsCopy := make([]DiffSpec, len(r.diffs))
	copy(diffsCopy, r.diffs)
	out := map[string]any{
		"sceneIndex":      r.sceneIndex,
		"sceneId":         r.scene.ID,
		"sceneTitle":      r.scene.Title,
		"modeId":          r.mode.ID,
		"modeLabel":       r.mode.Label,
		"timed":           r.timed,
		"started":         r.started,
		"paused":          r.hasPaused,
		"won":             r.won,
		"lost":            r.lost,
		"differences":     diffsCopy,
		"foundCount":      r.foundCount,
		"totalDiffs":      len(r.diffs),
		"hintsLeft":       r.hintsLeft,
		"hintsUsed":       r.hintsUsed,
		"clicks":          r.clicks,
		"misses":          r.misses,
		"score":           r.score,
		"combo":           r.combo,
		"bestCombo":       r.bestCombo,
		"elapsedMs":       elapsed,
		"limitMs":         r.limitMs,
		"remainingMs":     remaining,
		"accuracy":        r.Accuracy(),
		"stars":           r.Stars(),
		"hintTargetIndex": r.hintTarget,
		"hintUntil":       r.hintUntil,
		"hintActive":      r.hintTarget != nil && now < r.hintUntil,
	}
	for k, v := range extra {
		out[k] = v
	}
	return out
}

type Manager struct {
	mu       sync.Mutex
	cfg      WinConfig
	sessions map[string]*Round
	recorded map[string]bool
	profile  NativeProfile
	path     string
}

func NewManager(cfg WinConfig, profilePath string) *Manager {
	m := &Manager{
		cfg:      cfg,
		sessions: map[string]*Round{},
		recorded: map[string]bool{},
		path:     profilePath,
		profile: NativeProfile{
			Prefs:   map[string]any{},
			Records: []WinRecord{},
			Cleared: map[string]ClearedEntry{},
		},
	}
	if b, err := os.ReadFile(profilePath); err == nil {
		_ = json.Unmarshal(b, &m.profile)
	}
	if m.profile.Prefs == nil {
		m.profile.Prefs = map[string]any{}
	}
	if m.profile.Cleared == nil {
		m.profile.Cleared = map[string]ClearedEntry{}
	}
	return m
}

func (m *Manager) save() {
	if m.path == "" {
		return
	}
	_ = os.MkdirAll(filepath.Dir(m.path), 0755)
	if b, err := json.MarshalIndent(m.profile, "", "  "); err == nil {
		_ = os.WriteFile(m.path+".tmp", b, 0600)
		_ = os.Rename(m.path+".tmp", m.path)
	}
}

func (m *Manager) Handle(session, action, mode string, sceneIndex int, timed bool, x, y float64, prefs map[string]any, now int64) (any, int) {
	m.mu.Lock()
	defer m.mu.Unlock()

	switch action {
	case "config":
		return m.cfg, 200
	case "profile":
		return m.profile, 200
	case "prefs":
		if prefs != nil {
			m.profile.Prefs = prefs
			m.save()
		}
		return m.profile, 200
	case "new":
		m.sessions[session] = NewRound(m.cfg, sceneIndex, mode, timed)
		delete(m.recorded, session)
		snap := m.sessions[session].Snapshot(now, nil)
		snap["finished"] = false
		return snap, 200
	}

	r, ok := m.sessions[session]
	if !ok {
		return map[string]string{"error": "unknown session"}, 400
	}
	snap := r.Act(action, now, x, y)
	if r.won && !m.recorded[session] {
		m.recorded[session] = true
		snap["finished"] = true
		rec := WinRecord{
			SceneTitle: r.scene.Title,
			ModeID:     r.mode.ID,
			ModeLabel:  r.mode.Label,
			Timed:      r.timed,
			Score:      r.score,
			ElapsedMs:  int(r.rawElapsed(now)),
			Accuracy:   r.Accuracy(),
			Date:       time.Now().Format("2006-01-02"),
		}
		m.recordWin(rec, r.scene.ID, r.Stars())
	} else {
		snap["finished"] = false
	}
	return snap, 200
}

func (m *Manager) recordWin(rec WinRecord, sceneID string, stars int) {
	temp := append([]WinRecord{rec}, m.profile.Records...)
	sort.SliceStable(temp, func(i, j int) bool {
		a, b := temp[i], temp[j]
		if a.Score != b.Score {
			return a.Score > b.Score
		}
		if a.ElapsedMs != b.ElapsedMs {
			return a.ElapsedMs < b.ElapsedMs
		}
		return a.Accuracy > b.Accuracy
	})
	type grp struct {
		Mode  string
		Timed bool
	}
	counts := map[grp]int{}
	next := []WinRecord{}
	for _, r := range temp {
		k := grp{r.ModeID, r.Timed}
		if counts[k] < 10 {
			next = append(next, r)
			counts[k]++
		}
	}
	m.profile.Records = next
	prev := m.profile.Cleared[sceneID]
	if stars > prev.Stars {
		prev.Stars = stars
	}
	if rec.Score > prev.BestScore {
		prev.BestScore = rec.Score
	}
	m.profile.Cleared[sceneID] = prev
	m.save()
}
