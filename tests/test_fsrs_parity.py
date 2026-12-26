#!/usr/bin/env python3
"""Verify 1:1 numerical parity between docs/fsrs.js and official py-fsrs + deck/image integrity."""

from __future__ import annotations

import json
import random
import subprocess
import sys
from datetime import datetime, timedelta, timezone
from pathlib import Path

from fsrs import Card, Rating, Scheduler

ROOT = Path(__file__).resolve().parent.parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))
from tools.pack_cards import load_cards

DAY_MS = 86_400_000


def run_parity() -> None:
    sched = Scheduler(enable_fuzzing=False)
    rng = random.Random(2026)
    base = datetime(2026, 1, 1, 12, 0, 0, tzinfo=timezone.utc)

    traces = []
    py_results = []
    total_steps = 0

    for t_idx in range(30):
        card = Card()
        cur = base + timedelta(days=t_idx)
        trace = []
        py_trace = []
        for step_i in range(15):
            r_int = rng.choice([1, 2, 3, 3, 3, 4])
            rating = Rating(r_int)
            r_before = sched.get_card_retrievability(card, cur) if step_i > 0 else None
            card, _ = sched.review_card(card, rating, cur)
            r_after = sched.get_card_retrievability(card, cur)
            trace.append({"rating": r_int, "nowMs": int(cur.timestamp() * 1000)})
            py_trace.append({
                "stability": card.stability,
                "difficulty": card.difficulty,
                "state": int(card.state.value),
                "step": card.step,
                "due": int(card.due.timestamp() * 1000),
                "rBefore": r_before,
                "rAfter": r_after,
            })
            # Advance to around due time (either same-day or future)
            delta_s = max(60, int((card.due - cur).total_seconds()))
            if rng.random() < 0.25:
                cur = cur + timedelta(seconds=min(delta_s, 1800))
            else:
                cur = card.due + timedelta(hours=rng.randint(0, 36))
            total_steps += 1
        traces.append(trace)
        py_results.append(py_trace)

    proc = subprocess.run(
        ["node", str(ROOT / "tests" / "fsrs_parity_dump.mjs")],
        input=json.dumps(traces),
        text=True,
        capture_output=True,
        check=True,
    )
    js_results = json.loads(proc.stdout)

    max_s_err = 0.0
    max_d_err = 0.0
    max_r_err = 0.0
    for ti, (pt, jt) in enumerate(zip(py_results, js_results)):
        for si, (p, j) in enumerate(zip(pt, jt)):
            s_err = abs(p["stability"] - j["stability"])
            d_err = abs(p["difficulty"] - j["difficulty"])
            max_s_err = max(max_s_err, s_err)
            max_d_err = max(max_d_err, d_err)
            assert s_err < 1e-9, f"Trace {ti} step {si}: stability mismatch {p['stability']} vs {j['stability']}"
            assert d_err < 1e-9, f"Trace {ti} step {si}: difficulty mismatch {p['difficulty']} vs {j['difficulty']}"
            assert p["state"] == j["state"], f"Trace {ti} step {si}: state mismatch {p['state']} vs {j['state']}"
            assert p["step"] == j["step"], f"Trace {ti} step {si}: step mismatch {p['step']} vs {j['step']}"
            assert p["due"] == j["due"], f"Trace {ti} step {si}: due mismatch {p['due']} vs {j['due']}"
            if p["rBefore"] is not None:
                r_err = abs(p["rBefore"] - j["rBefore"])
                max_r_err = max(max_r_err, r_err)
                assert r_err < 1e-9, f"Trace {ti} step {si}: rBefore mismatch"
            assert abs(p["rAfter"] - j["rAfter"]) < 1e-9

    print(
        f"PASS FSRS-6 parity: {total_steps} steps verified | "
        f"max |ΔS|={max_s_err:.2e}, max |ΔD|={max_d_err:.2e}, max |ΔR|={max_r_err:.2e}"
    )


def verify_assets() -> None:
    docs = ROOT / "docs"
    topics = json.loads((docs / "topics.json").read_text(encoding="utf-8"))
    cards = load_cards(docs / "cards.json")
    sw_text = (docs / "sw.js").read_text(encoding="utf-8")

    topic_ids = {t["id"] for t in topics}
    assert len(topics) == 12
    assert len(cards) == 4499

    for char_img in [
        "img/char_honig.webp",
        "img/char_bombonig.webp",
        "img/char_corazonig.webp",
        "img/char_coconig.webp",
        "img/char_gemeinonig.webp",
        "img/char_squad.webp",
        "img/scene_juist.webp",
        "img/scene_almtal.webp",
        "img/scene_almtal_ski.webp",
        "img/scene_heide.webp",
        "img/scene_tretboot.webp",
        "img/scene_fidelio_pferde.webp",
        "img/scene_lutzhansa.webp",
        "img/scene_oldenburg_essen.webp",
        "img/scene_weihnachten_kamin.svg",
    ]:
        p = docs / char_img
        assert p.exists() and p.stat().st_size > 2000, f"Missing artwork {p}"
        assert f"./{char_img}" in sw_text, f"Artwork {char_img} missing from sw.js"

    for t in topics:
        img = docs / t["image"]
        assert img.exists() and img.stat().st_size > 5000, f"Missing/empty image {img}"
        assert f"./{t['image']}" in sw_text, f"Image {t['image']} missing from sw.js cache list"

    seen_imgs: set[str] = set()
    for c in cards:
        assert c.get("topic") in topic_ids, f"Card {c['id']} missing valid topic"
        assert c.get("sentence", "").count("____") == 1, f"Card {c['id']} invalid blank"
        img_rel = c.get("img")
        assert img_rel, f"Card {c['id']} missing img field"
        if img_rel not in seen_imgs:
            img_path = docs / img_rel
            assert img_path.exists() and img_path.stat().st_size > 5000, f"Missing/empty card image {img_path}"
            seen_imgs.add(img_rel)

    print(
        f"PASS Assets & Deck: {len(cards)} cards, {len(topics)} topics, "
        f"{len(seen_imgs)} distinct card/topic WebP illustrations verified"
    )


if __name__ == "__main__":
    run_parity()
    verify_assets()
