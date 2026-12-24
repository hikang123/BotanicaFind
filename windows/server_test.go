package main

import (
	"path/filepath"
	"sync"
	"testing"
)

func TestManagerHintsPrefsAndConcurrency(t *testing.T) {
	profilePath := filepath.Join(t.TempDir(), "native-profile.json")
	mgr := NewManager(testConfig(), profilePath)

	// Persist preferences and reload from disk
	prefs := map[string]any{"music": false, "sfx": true, "loupe": false, "modeId": "hard"}
	res, code := mgr.Handle("sess-0001", "prefs", "", 0, false, 0, 0, prefs, 100)
	if code != 200 {
		t.Fatalf("prefs status %d", code)
	}
	prof := res.(NativeProfile)
	if prof.Prefs["loupe"] != false {
		t.Fatalf("expected loupe=false, got %+v", prof.Prefs)
	}

	reloaded := NewManager(testConfig(), profilePath)
	if reloaded.profile.Prefs["modeId"] != "hard" {
		t.Fatalf("prefs did not reload from disk: %+v", reloaded.profile.Prefs)
	}

	// Verify unknown session returns 400
	if _, c := mgr.Handle("missing-session", "start", "", 0, false, 0, 0, nil, 100); c != 400 {
		t.Fatalf("expected 400 for missing session, got %d", c)
	}

	// Verify hint and miss penalty behavior
	mgr.Handle("sess-hint", "new", "normal", 2, true, 0, 0, nil, 100)
	mgr.Handle("sess-hint", "start", "", 0, false, 0, 0, nil, 1000)
	hintSnap, _ := mgr.Handle("sess-hint", "hint", "", 0, false, 0, 0, nil, 1500)
	hm := hintSnap.(map[string]any)
	if hm["hintOk"] != true || hm["hintsLeft"] != 1 {
		t.Fatalf("expected hintOk=true and hintsLeft=1, got %+v", hm)
	}
	missSnap, _ := mgr.Handle("sess-hint", "click", "", 0, false, 10, 10, nil, 2000)
	mm := missSnap.(map[string]any)
	if mm["hit"] != false || mm["penaltySec"] != 4 {
		t.Fatalf("expected 4s miss penalty, got %+v", mm)
	}

	// Concurrent multi-session safety
	var wg sync.WaitGroup
	for i := 0; i < 8; i++ {
		wg.Add(1)
		go func(idx int) {
			defer wg.Done()
			sid := "concurrent-" + string(rune('a'+idx))
			mgr.Handle(sid, "new", "easy", idx, false, 0, 0, nil, 100)
			mgr.Handle(sid, "start", "", 0, false, 0, 0, nil, 200)
			for _, d := range Scenes[idx].Differences[:5] {
				mgr.Handle(sid, "click", "", 0, false, d.X, d.Y, nil, 300)
			}
		}(i)
	}
	wg.Wait()
	if len(mgr.profile.Cleared) < 8 {
		t.Fatalf("expected 8 cleared scenes, got %d", len(mgr.profile.Cleared))
	}
}
