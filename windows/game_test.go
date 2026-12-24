package main

import (
	"math"
	"path/filepath"
	"testing"
)

func testConfig() WinConfig {
	return WinConfig{
		Port:    18741,
		Default: "normal",
		Modes: []WinMode{
			{ID: "easy", Label: "쉬움", Differences: 5, Hints: 3, Seconds: 75, MissPenaltySec: 3},
			{ID: "normal", Label: "보통", Differences: 7, Hints: 2, Seconds: 95, MissPenaltySec: 4},
			{ID: "hard", Label: "어려움", Differences: 10, Hints: 1, Seconds: 120, MissPenaltySec: 5},
		},
	}
}

func TestAllScenesSeparation(t *testing.T) {
	if len(Scenes) != 8 {
		t.Fatalf("expected 8 scenes, got %d", len(Scenes))
	}
	for _, sc := range Scenes {
		if len(sc.Differences) != 10 {
			t.Fatalf("%s expected 10 diffs", sc.ID)
		}
		for i, a := range sc.Differences {
			if a.X < 40 || a.X > 984 || a.Y < 40 || a.Y > 728 {
				t.Fatalf("%s[%d] out of bounds", sc.ID, i)
			}
			for j := i + 1; j < len(sc.Differences); j++ {
				b := sc.Differences[j]
				if d := math.Hypot(a.X-b.X, a.Y-b.Y); d < 70 {
					t.Fatalf("%s[%d,%d] too close: %.1f", sc.ID, i, j, d)
				}
			}
		}
	}
}

func TestManagerLifecycleAndRanking(t *testing.T) {
	mgr := NewManager(testConfig(), filepath.Join(t.TempDir(), "profile.json"))
	mgr.Handle("s1", "new", "easy", 0, false, 0, 0, nil, 100)
	mgr.Handle("s1", "start", "", 0, false, 0, 0, nil, 1000)

	// Pause excludes idle time
	mgr.Handle("s1", "pause", "", 0, false, 0, 0, nil, 2000)
	st, _ := mgr.Handle("s1", "resume", "", 0, false, 0, 0, nil, 7000)
	_ = st

	diffs := Scenes[0].Differences[:5]
	var last map[string]any
	for i, d := range diffs {
		res, code := mgr.Handle("s1", "click", "", 0, false, d.X, d.Y, nil, int64(8000+i*1000))
		if code != 200 {
			t.Fatalf("unexpected status %d", code)
		}
		last = res.(map[string]any)
	}
	if last["won"] != true || last["finished"] != true {
		t.Fatalf("expected win, got %+v", last)
	}
	if len(mgr.profile.Records) != 1 || mgr.profile.Cleared["conservatory"].Stars != 3 {
		t.Fatalf("profile not saved: %+v", mgr.profile)
	}
}

func TestTimeAttackBonusAndExpiry(t *testing.T) {
	r := NewRound(testConfig(), 1, "easy", true)
	base := r.limitMs
	r.Act("start", 1000, 0, 0)
	r.Act("click", 2000, r.diffs[0].X, r.diffs[0].Y)
	r.Act("click", 3000, r.diffs[1].X, r.diffs[1].Y)
	if r.limitMs != base+5000 {
		t.Fatalf("expected +5s bonus, got %d", r.limitMs)
	}
	snap := r.Act("sync", 3000+r.limitMs+500, 0, 0)
	if snap["lost"] != true {
		t.Fatalf("expected timeout loss")
	}
}
