"""Botanica Find authoritative game rules. All times are monotonic milliseconds."""
import json
import math
import sys
import time

SCENES = [
    {
        "id": "conservatory",
        "title": "유리 온실의 아침",
        "differences": [
            {"x": 512, "y": 118, "r": 50, "label": "스테인드글라스 장미창 색"},
            {"x": 210, "y": 252, "r": 46, "label": "매달린 화분의 덩굴"},
            {"x": 830, "y": 207, "r": 46, "label": "황동 랜턴의 불빛"},
            {"x": 210, "y": 440, "r": 54, "label": "몬스테라 화분 색상"},
            {"x": 432, "y": 435, "r": 54, "label": "황동 물뿌리개 방향"},
            {"x": 682, "y": 336, "r": 40, "label": "난초 꽃송이 개수"},
            {"x": 892, "y": 316, "r": 42, "label": "고사리 위의 황금 나비"},
            {"x": 355, "y": 215, "r": 44, "label": "날아가는 나비 색상"},
            {"x": 340, "y": 538, "r": 46, "label": "책 더미 맨 위의 붉은 책"},
            {"x": 652, "y": 684, "r": 44, "label": "고양이 목의 방울"},
        ],
    },
    {
        "id": "lotus-pond",
        "title": "연못의 수련 정원",
        "differences": [
            {"x": 259, "y": 64, "r": 46, "label": "나무 데크 위의 등불"},
            {"x": 883, "y": 156, "r": 44, "label": "석등 안의 불빛"},
            {"x": 465, "y": 395, "r": 50, "label": "중앙의 작은 연잎"},
            {"x": 205, "y": 305, "r": 48, "label": "왼쪽 수련 꽃 색상"},
            {"x": 265, "y": 580, "r": 46, "label": "아래쪽 분홍 수련"},
            {"x": 565, "y": 590, "r": 46, "label": "오른쪽 아래 수련 색상"},
            {"x": 435, "y": 495, "r": 54, "label": "주황 비단잉어의 방향"},
            {"x": 755, "y": 620, "r": 52, "label": "오른쪽 비단잉어 색상"},
            {"x": 505, "y": 125, "r": 44, "label": "물 위의 잠자리"},
            {"x": 795, "y": 385, "r": 44, "label": "연잎 위의 청개구리"},
        ],
    },
    {
        "id": "apothecary",
        "title": "허브 약초사의 책상",
        "differences": [
            {"x": 165, "y": 170, "r": 48, "label": "왼쪽 첫 번째 약병 색상"},
            {"x": 385, "y": 80, "r": 42, "label": "세 번째 약병 코르크 마개"},
            {"x": 895, "y": 135, "r": 50, "label": "오른쪽 끝 라벤더 다발"},
            {"x": 190, "y": 345, "r": 50, "label": "중간 선반 발광 약병"},
            {"x": 495, "y": 315, "r": 56, "label": "황동 천칭 저울의 기울기"},
            {"x": 827, "y": 352, "r": 42, "label": "테라리움 안의 버섯"},
            {"x": 412, "y": 645, "r": 48, "label": "스케치북 속 꽃 색깔"},
            {"x": 185, "y": 585, "r": 46, "label": "돌절구의 절굿공이"},
            {"x": 814, "y": 516, "r": 44, "label": "밀랍 양초의 불꽃"},
            {"x": 912, "y": 635, "r": 48, "label": "깃털 펜의 색상"},
        ],
    },
    {
        "id": "mushroom-glade",
        "title": "버섯 요정의 숲길",
        "differences": [
            {"x": 845, "y": 118, "r": 52, "label": "밤하늘의 달 모양"},
            {"x": 220, "y": 405, "r": 62, "label": "거대 버섯 갓의 색상"},
            {"x": 355, "y": 565, "r": 48, "label": "작은 주황 버섯"},
            {"x": 690, "y": 415, "r": 56, "label": "푸른 버섯의 반점 색상"},
            {"x": 860, "y": 505, "r": 52, "label": "오른쪽 버섯 갓 색상"},
            {"x": 175, "y": 185, "r": 48, "label": "나뭇가지 위의 부엉이"},
            {"x": 512, "y": 235, "r": 46, "label": "중앙의 황금 반딧불이"},
            {"x": 132, "y": 648, "r": 44, "label": "고사리 위의 노란 꽃"},
            {"x": 652, "y": 670, "r": 44, "label": "이끼 돌 위의 달팽이"},
            {"x": 412, "y": 115, "r": 46, "label": "발광 덩굴 열매 색상"},
        ],
    },
    {
        "id": "cactus-pavilion",
        "title": "선인장 사막 온실",
        "differences": [
            {"x": 512, "y": 175, "r": 56, "label": "사막 태양의 크기"},
            {"x": 274, "y": 335, "r": 48, "label": "사와로 선인장 오른쪽 팔"},
            {"x": 214, "y": 230, "r": 42, "label": "선인장 꼭대기 꽃"},
            {"x": 395, "y": 572, "r": 48, "label": "화분 무늬 띠 색상"},
            {"x": 668, "y": 405, "r": 46, "label": "부채선인장 오른쪽 잎"},
            {"x": 828, "y": 390, "r": 54, "label": "기둥 선인장 색상"},
            {"x": 315, "y": 262, "r": 42, "label": "마크라메 화분 술 장식"},
            {"x": 512, "y": 692, "r": 56, "label": "러그 다이아몬드 문양 색"},
            {"x": 182, "y": 668, "r": 48, "label": "모래 위의 사막 도마뱀"},
            {"x": 785, "y": 172, "r": 48, "label": "하늘을 나는 새의 수"},
        ],
    },
    {
        "id": "butterfly-pavilion",
        "title": "나비의 화원",
        "differences": [
            {"x": 512, "y": 478, "r": 56, "label": "정원 벤치 색상"},
            {"x": 155, "y": 195, "r": 54, "label": "매달린 황금 새장"},
            {"x": 155, "y": 540, "r": 54, "label": "왼쪽 수국 꽃 색상"},
            {"x": 795, "y": 560, "r": 44, "label": "오른쪽 수국 꽃송이"},
            {"x": 576, "y": 635, "r": 44, "label": "네 번째 튤립 색상"},
            {"x": 512, "y": 160, "r": 48, "label": "중앙 상단 제왕나비"},
            {"x": 315, "y": 290, "r": 48, "label": "왼쪽 날아가는 나비 색"},
            {"x": 755, "y": 215, "r": 48, "label": "오른쪽 상단 분홍 나비"},
            {"x": 645, "y": 375, "r": 44, "label": "벤치 위 노란 나비 각도"},
            {"x": 412, "y": 500, "r": 48, "label": "벤치 위의 밀짚모자"},
        ],
    },
    {
        "id": "autumn-tea",
        "title": "단풍 찻집 정원",
        "differences": [
            {"x": 220, "y": 130, "r": 50, "label": "왼쪽 종이 등불 색상"},
            {"x": 512, "y": 112, "r": 50, "label": "가운데 매달린 등불"},
            {"x": 455, "y": 595, "r": 58, "label": "도자기 찻주전자 색상"},
            {"x": 558, "y": 515, "r": 46, "label": "주전자에서 피어오르는 김"},
            {"x": 732, "y": 646, "r": 44, "label": "오른쪽 두 번째 찻잔"},
            {"x": 282, "y": 636, "r": 44, "label": "접시 위의 화과자 색상"},
            {"x": 130, "y": 472, "r": 52, "label": "분재 화분 색상"},
            {"x": 790, "y": 326, "r": 46, "label": "단풍나무 잎 색상"},
            {"x": 355, "y": 330, "r": 44, "label": "떨어지는 단풍잎"},
            {"x": 92, "y": 195, "r": 48, "label": "왼쪽 상단 풍경 종"},
        ],
    },
    {
        "id": "biolum-dome",
        "title": "야간 발광 온실",
        "differences": [
            {"x": 512, "y": 340, "r": 56, "label": "중앙 달빛꽃 색상"},
            {"x": 418, "y": 415, "r": 44, "label": "왼쪽 달빛꽃 봉오리"},
            {"x": 608, "y": 412, "r": 44, "label": "오른쪽 달빛꽃 색상"},
            {"x": 136, "y": 535, "r": 46, "label": "왼쪽 보라색 수정 기둥"},
            {"x": 825, "y": 505, "r": 54, "label": "오른쪽 수정 기둥 색상"},
            {"x": 318, "y": 618, "r": 46, "label": "왼쪽 반딧불이 병 불빛"},
            {"x": 710, "y": 622, "r": 46, "label": "오른쪽 반딧불이 유리병"},
            {"x": 275, "y": 215, "r": 48, "label": "왼쪽 발광 나방"},
            {"x": 765, "y": 225, "r": 48, "label": "오른쪽 발광 나방 색상"},
            {"x": 520, "y": 125, "r": 50, "label": "밤하늘의 별똥별"},
        ],
    },
]


class Round:
    def __init__(self, config, scene_index=0, mode_id=None, timed=False):
        self.config = config
        mode_id = mode_id or config["defaultMode"]
        self.mode = next(m for m in config["modes"] if m["id"] == mode_id)
        idx = int(scene_index) % len(SCENES)
        self.scene_index = idx
        self.scene = SCENES[idx]
        count = min(self.mode["differences"], len(self.scene["differences"]))
        self.diffs = [
            {**d, "index": i, "found": False}
            for i, d in enumerate(self.scene["differences"][:count])
        ]
        self.timed = bool(timed)
        self.limit_ms = self.mode.get("seconds", 95) * 1000
        self.miss_penalty_ms = self.mode.get("missPenaltySec", 3) * 1000
        self.hints_left = self.mode["hints"]
        self.hints_used = 0
        self.clicks = 0
        self.misses = 0
        self.found_count = 0
        self.combo = 0
        self.best_combo = 0
        self.score = 0
        self.started = False
        self.won = False
        self.lost = False
        self.start_ms = None
        self.end_ms = None
        self.paused_ms = None
        self.penalty_ms = 0
        self.hint_target = None
        self.hint_until = 0
        self.last_event = {}

    def _raw_elapsed(self, now):
        if not self.started or self.start_ms is None:
            return 0
        stop = self.end_ms if self.end_ms is not None else self.paused_ms
        base = (now if stop is None else stop) - self.start_ms
        return max(0, base + self.penalty_ms)

    def advance(self, now):
        if not self.started or self.paused_ms is not None or self.won or self.lost:
            return
        if self.timed and self._raw_elapsed(now) >= self.limit_ms:
            self.lost = True
            self.end_ms = now

    def act(self, action, now, x=None, y=None):
        self.last_event = {}
        self.advance(now)
        if action == "sync" or self.won or self.lost:
            return
        if action == "start":
            if not self.started:
                self.started = True
                self.start_ms = now
            return
        if not self.started:
            self.last_event = {"ignored": True}
            return
        if action == "resume":
            if self.paused_ms is not None:
                delta = now - self.paused_ms
                if self.start_ms is not None:
                    self.start_ms += delta
                if self.hint_until:
                    self.hint_until += delta
                self.paused_ms = None
            return
        if self.paused_ms is not None:
            self.last_event = {"ignored": True}
            return
        if action == "pause":
            self.paused_ms = now
            return
        if action == "hint":
            if self.hints_left <= 0:
                self.last_event = {"hintOk": False}
                return
            target = next((d for d in self.diffs if not d["found"]), None)
            if not target:
                self.last_event = {"hintOk": False}
                return
            self.hints_left -= 1
            self.hints_used += 1
            self.combo = 0
            self.hint_target = target["index"]
            self.hint_until = now + 4000
            self.last_event = {"hintOk": True, "hintDiff": dict(target)}
            return
        if action == "click":
            if x is None or y is None or isinstance(x, bool) or isinstance(y, bool):
                raise ValueError("invalid coordinates")
            px, py = float(x), float(y)
            self.clicks += 1
            matched = None
            best_dist = float("inf")
            for d in self.diffs:
                if d["found"]:
                    continue
                dist = math.hypot(px - d["x"], py - d["y"])
                if dist <= max(d["r"], 36) and dist < best_dist:
                    best_dist = dist
                    matched = d
            if matched is not None:
                matched["found"] = True
                self.found_count += 1
                self.combo += 1
                self.best_combo = max(self.best_combo, self.combo)
                points = min(350, 120 + (self.combo - 1) * 45)
                self.score += points
                bonus_sec = 0
                if self.timed and self.combo >= 2:
                    bonus_sec = 5
                    self.limit_ms += bonus_sec * 1000
                if self.hint_target == matched["index"]:
                    self.hint_target = None
                    self.hint_until = 0
                if self.found_count >= len(self.diffs):
                    self.won = True
                    self.end_ms = now
                    acc = self.found_count / self.clicks if self.clicks else 1.0
                    self.score += round(acc * 250)
                    if self.timed:
                        rem_sec = max(0, (self.limit_ms - self._raw_elapsed(now)) // 1000)
                        self.score += int(rem_sec * 8)
                self.last_event = {
                    "hit": True,
                    "diff": dict(matched),
                    "points": points,
                    "bonusSec": bonus_sec,
                }
            else:
                self.misses += 1
                self.combo = 0
                pen_sec = 0
                if self.timed:
                    pen_sec = round(self.miss_penalty_ms / 1000)
                    self.penalty_ms += self.miss_penalty_ms
                    if self._raw_elapsed(now) >= self.limit_ms:
                        self.lost = True
                        self.end_ms = now
                self.last_event = {"hit": False, "x": px, "y": py, "penaltySec": pen_sec}

    def accuracy(self):
        return 100 if self.clicks == 0 else round((self.found_count / self.clicks) * 100)

    def stars(self):
        if not self.won:
            return 0
        acc = self.accuracy()
        if acc >= 88 and self.hints_used == 0:
            return 3
        if acc >= 70:
            return 2
        return 1

    def snapshot(self, now):
        self.advance(now)
        elapsed = self._raw_elapsed(now)
        if self.timed:
            elapsed = min(elapsed, self.limit_ms)
        remaining = max(0, self.limit_ms - elapsed) if self.timed else 0
        return {
            "sceneIndex": self.scene_index,
            "sceneId": self.scene["id"],
            "sceneTitle": self.scene["title"],
            "modeId": self.mode["id"],
            "modeLabel": self.mode["label"],
            "timed": self.timed,
            "started": self.started,
            "paused": self.paused_ms is not None,
            "won": self.won,
            "lost": self.lost,
            "differences": [dict(d) for d in self.diffs],
            "foundCount": self.found_count,
            "totalDiffs": len(self.diffs),
            "hintsLeft": self.hints_left,
            "hintsUsed": self.hints_used,
            "clicks": self.clicks,
            "misses": self.misses,
            "score": self.score,
            "combo": self.combo,
            "bestCombo": self.best_combo,
            "elapsedMs": elapsed,
            "limitMs": self.limit_ms,
            "remainingMs": remaining,
            "accuracy": self.accuracy(),
            "stars": self.stars(),
            "hintTargetIndex": self.hint_target,
            "hintUntil": self.hint_until,
            "hintActive": self.hint_target is not None and now < self.hint_until,
            **self.last_event,
        }


def serve():
    config = json.loads(sys.stdin.readline())
    sessions = {}
    recorded = set()
    for line in sys.stdin:
        try:
            req = json.loads(line)
            sid = req["session"]
            action = req["action"]
            if action == "new":
                if sid not in sessions and len(sessions) >= 64:
                    oldest = next(iter(sessions))
                    sessions.pop(oldest)
                    recorded.discard(oldest)
                sessions[sid] = Round(
                    config,
                    req.get("sceneIndex", 0),
                    req.get("mode") or config["defaultMode"],
                    bool(req.get("timed", False)),
                )
                recorded.discard(sid)
            elif sid not in sessions:
                raise KeyError("unknown session")
            else:
                sessions[sid].act(action, time.monotonic_ns() // 1_000_000, req.get("x"), req.get("y"))
            state = sessions[sid].snapshot(time.monotonic_ns() // 1_000_000)
            if state["won"] and sid not in recorded:
                recorded.add(sid)
                state["finished"] = True
            else:
                state["finished"] = False
            print(json.dumps(state), flush=True)
        except Exception as err:
            print(json.dumps({"error": str(err)}), flush=True)


if __name__ == "__main__":
    serve()
