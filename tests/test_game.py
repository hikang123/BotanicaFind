import json
import math
from pathlib import Path
import unittest
from game.engine import Round, SCENES

CONFIG = json.loads((Path(__file__).resolve().parents[1] / "config.json").read_text(encoding="utf-8"))


class BotanicaEngineTests(unittest.TestCase):
    def test_all_scenes_valid_and_separated(self):
        self.assertEqual(len(SCENES), 8)
        ids = set()
        for sc in SCENES:
            self.assertTrue(sc["id"] and sc["id"] not in ids)
            ids.add(sc["id"])
            diffs = sc["differences"]
            self.assertEqual(len(diffs), 10)
            for i, a in enumerate(diffs):
                self.assertTrue(40 <= a["x"] <= 984)
                self.assertTrue(40 <= a["y"] <= 728)
                self.assertTrue(36 <= a["r"] <= 70)
                for b in diffs[i + 1 :]:
                    self.assertGreaterEqual(math.hypot(a["x"] - b["x"], a["y"] - b["y"]), 70.0)

    def test_classic_lifecycle_and_pause(self):
        r = Round(CONFIG, scene_index=0, mode_id="easy", timed=False)
        r.act("click", 100, 512, 118)
        self.assertEqual(r.clicks, 0)

        r.act("start", 1000)
        r.act("click", 2000, r.diffs[0]["x"], r.diffs[0]["y"])
        self.assertEqual((r.found_count, r.combo), (1, 1))

        # Pause excludes idle time
        r.act("pause", 3000)
        self.assertEqual(r.snapshot(9000)["elapsedMs"], 2000)
        r.act("resume", 9000)
        self.assertEqual(r.snapshot(10000)["elapsedMs"], 3000)

        # Miss resets combo, hint decrements
        r.act("click", 10500, 10, 10)
        self.assertEqual((r.combo, r.misses), (0, 1))
        r.act("hint", 11000)
        self.assertEqual(r.hints_left, 2)
        self.assertEqual(r.hint_target, 1)

        for d in r.diffs[1:]:
            r.act("click", 12000, d["x"], d["y"])
        snap = r.snapshot(12000)
        self.assertTrue(snap["won"])
        self.assertGreater(snap["score"], 500)

    def test_time_attack_combo_and_penalty(self):
        r = Round(CONFIG, scene_index=1, mode_id="easy", timed=True)
        base_limit = r.limit_ms
        r.act("start", 1000)
        r.act("click", 2000, r.diffs[0]["x"], r.diffs[0]["y"])
        r.act("click", 3000, r.diffs[1]["x"], r.diffs[1]["y"])
        self.assertEqual(r.limit_ms, base_limit + 5000)

        r.act("click", 4000, 10, 10)
        self.assertEqual(r.combo, 0)
        snap = r.snapshot(4000 + r.limit_ms + 1000)
        self.assertTrue(snap["lost"])
        self.assertEqual(snap["remainingMs"], 0)
