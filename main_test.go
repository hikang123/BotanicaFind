//go:build !windows

package main

import (
	"bufio"
	"bytes"
	"encoding/json"
	"net/http/httptest"
	"os"
	"path/filepath"
	"testing"
)

func TestPythonPipeline(t *testing.T) {
	s := Server{
		path: filepath.Join(t.TempDir(), "records.json"),
		profile: Profile{
			Prefs:   map[string]any{},
			Records: []Record{},
			Cleared: map[string]ClearedEntry{},
		},
	}
	b, _ := files.ReadFile("config.json")
	if json.Unmarshal(b, &s.cfg) != nil || !s.cfg.valid() {
		t.Fatal("config")
	}
	src, _ := files.ReadFile("game/engine.py")
	cmd := python(string(src))
	cmd.Stderr = os.Stderr
	input, _ := cmd.StdinPipe()
	output, _ := cmd.StdoutPipe()
	if err := cmd.Start(); err != nil {
		t.Fatal(err)
	}
	defer func() { input.Close(); cmd.Wait() }()
	s.input = json.NewEncoder(input)
	s.output = bufio.NewScanner(output)
	s.output.Buffer(make([]byte, 64*1024), 1024*1024)
	s.input.Encode(s.cfg)

	type diff struct {
		X float64 `json:"x"`
		Y float64 `json:"y"`
	}
	type state struct {
		Differences []diff `json:"differences"`
		Won         bool   `json:"won"`
		Finished    bool   `json:"finished"`
		FoundCount  int    `json:"foundCount"`
	}

	for idx, m := range s.cfg.Modes {
		req := func(payload map[string]any) state {
			payload["session"] = "integration"
			data, _ := json.Marshal(payload)
			r := httptest.NewRequest("POST", "/api", bytes.NewReader(data))
			r.Header.Set("Content-Type", "application/json")
			w := httptest.NewRecorder()
			s.api(w, r)
			var res state
			if w.Code != 200 || json.Unmarshal(w.Body.Bytes(), &res) != nil {
				t.Fatalf("%v %v %s", payload["action"], w.Code, w.Body)
			}
			return res
		}
		st := req(map[string]any{"action": "new", "mode": m.ID, "sceneIndex": idx})
		if len(st.Differences) != m.Differences {
			t.Fatalf("expected %d diffs, got %d", m.Differences, len(st.Differences))
		}
		req(map[string]any{"action": "start"})
		var last state
		for _, d := range st.Differences {
			last = req(map[string]any{"action": "click", "x": d.X, "y": d.Y})
		}
		if !last.Won || !last.Finished || last.FoundCount != m.Differences {
			t.Fatalf("mode %s did not finish cleanly", m.ID)
		}
		if req(map[string]any{"action": "sync"}).Finished {
			t.Fatal("duplicate finish")
		}
	}

	var saved Profile
	raw, err := os.ReadFile(s.path)
	if err != nil || json.Unmarshal(raw, &saved) != nil || len(saved.Records) != len(s.cfg.Modes) {
		t.Fatalf("records mismatch: %v", err)
	}
}

func TestTopTen(t *testing.T) {
	s := Server{
		path: filepath.Join(t.TempDir(), "scores.json"),
		profile: Profile{
			Prefs:   map[string]any{},
			Records: []Record{},
			Cleared: map[string]ClearedEntry{},
		},
	}
	for i := 1; i <= 15; i++ {
		if err := s.saveWin(Record{ModeID: "normal", Score: 500 + i*50, ElapsedMs: 30000, Accuracy: 95}, "conservatory", 3); err != nil {
			t.Fatal(err)
		}
	}
	if len(s.profile.Records) != 10 || s.profile.Records[0].Score != 1250 {
		t.Fatalf("unexpected ranking: %+v", s.profile.Records)
	}
}
