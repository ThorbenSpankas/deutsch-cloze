#!/usr/bin/env python3
"""
Deutsch Cloze Trainer (Spanisch -> Deutsch) — FSRS + Async Multi-Track DAG + Rule of 85%
"""

from __future__ import annotations

import asyncio
import json
import os
import random
import re
import sqlite3
import unicodedata
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

import httpx
from fastapi import FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from fsrs import Card, Rating, Scheduler
from pydantic import BaseModel

from sync_gist import get_sync_status, sync_now

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "deutsch_fsrs.db"
LLM_URL = os.environ.get("TINY_LLM_URL", "http://127.0.0.1:8089/v1/chat/completions")
LLM_MODEL = os.environ.get("TINY_LLM_MODEL", "qwen3-8b-spec")

scheduler = Scheduler()

SOLID_STABILITY = 1.5
UNLOCK_RATIO = 0.75
NODE_UNSTABLE_CAP = 4
MAX_ACTIVE_GRAMMAR = 2

CORE_NODES: list[tuple[str, str, str, tuple[str, ...]]] = [
    ("g_sein", "G", "sein, haben y preguntas", ()),
    ("g_pres", "G", "Verbos en presente", ()),
    ("g_art", "G", "Artículos, género y negación", ("g_sein",)),
    ("g_modal", "G", "Verbos modales y Satzklammer", ("g_pres",)),
    ("g_trenn", "G", "Verbos separables", ("g_pres",)),
    ("g_akk_dat", "G", "Acusativo, dativo y pronombres", ("g_art", "g_pres")),
    ("g_perf", "G", "Perfekt (haben vs. sein)", ("g_sein", "g_pres")),
    ("g_praep", "G", "Preposiciones de lugar y tiempo", ("g_art",)),
    ("g_praet", "G", "Präteritum y Plusquamperfekt", ("g_perf",)),
    ("g_neb", "G", "Subordinadas y conectores", ("g_pres", "g_modal")),
    ("g_konj", "G", "Konjunktiv II, pasiva y relativas", ("g_praet", "g_neb")),
    ("g_c1", "G", "Genitivo, verbos con prep. y C1", ("g_akk_dat", "g_neb")),
    ("w_a1", "W", "Vocabulario A1", ()),
    ("w_a2", "W", "Vocabulario A2", ("w_a1",)),
    ("w_b1", "W", "Vocabulario B1", ("w_a2",)),
    ("w_b2", "W", "Vocabulario B2", ("w_b1",)),
    ("c_a2", "C", "Diálogo y frases A1–A2", ()),
    ("c_b1", "C", "Expresiones y partículas B1", ("c_a2",)),
    ("c_b2", "C", "Expresiones B2 y trabajo", ("c_b1",)),
    ("a_alltag", "A", "Vida diaria en Alemania", ()),
    ("a_buro", "A", "Oficina, e-mail y trámites", ("a_alltag",)),
    ("a_trampas", "A", "Falsos amigos ES→DE", ("a_alltag",)),
]
NODE_PREFIXES = tuple(nid for nid, _, _, _ in CORE_NODES)


def get_db() -> sqlite3.Connection:
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn


def init_db() -> None:
    with get_db() as conn:
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS concepts (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                slug TEXT UNIQUE NOT NULL,
                category TEXT NOT NULL,
                cefr TEXT NOT NULL,
                target TEXT NOT NULL,
                hint TEXT NOT NULL,
                prompt_goal TEXT NOT NULL,
                fsrs_json TEXT NOT NULL,
                due_ts REAL NOT NULL,
                reps INTEGER NOT NULL DEFAULT 0,
                lapses INTEGER NOT NULL DEFAULT 0,
                correct_count INTEGER NOT NULL DEFAULT 0,
                default_sentence TEXT DEFAULT '',
                default_translation TEXT DEFAULT ''
            )
            """
        )
        conn.execute(
            """
            CREATE TABLE IF NOT EXISTS reviews (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                concept_id INTEGER NOT NULL,
                ts TEXT NOT NULL,
                sentence TEXT NOT NULL,
                expected TEXT NOT NULL,
                user_answer TEXT NOT NULL,
                is_correct INTEGER NOT NULL,
                rating TEXT NOT NULL,
                error_type TEXT NOT NULL,
                feedback TEXT NOT NULL,
                FOREIGN KEY(concept_id) REFERENCES concepts(id)
            )
            """
        )


def norm_de_strip(s: str) -> str:
    t = unicodedata.normalize("NFD", s.replace("ß", "ss"))
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


def norm_de_digraph(s: str) -> str:
    out = (
        s.replace("ä", "ae")
        .replace("ö", "oe")
        .replace("ü", "ue")
        .replace("Ä", "Ae")
        .replace("Ö", "Oe")
        .replace("Ü", "Ue")
        .replace("ß", "ss")
    )
    t = unicodedata.normalize("NFD", out)
    return "".join(c for c in t if unicodedata.category(c) != "Mn")


async def call_llm_json(system: str, user: str, max_tokens: int = 240) -> dict[str, Any] | None:
    payload = {
        "model": LLM_MODEL,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.65,
        "max_tokens": max_tokens,
        "chat_template_kwargs": {"enable_thinking": False},
    }
    try:
        async with httpx.AsyncClient(timeout=12.0) as client:
            r = await client.post(LLM_URL, json=payload)
            r.raise_for_status()
            content = r.json()["choices"][0]["message"]["content"].strip()
            m = re.search(r"\{.*\}", content, re.S)
            if not m:
                return None
            return json.loads(m.group(0))
    except Exception:
        return None


app = FastAPI(title="Deutsch Cloze FSRS Trainer")


@app.on_event("startup")
async def on_startup() -> None:
    init_db()
    asyncio.create_task(sync_now(DB_PATH))


class AnswerIn(BaseModel):
    concept_id: int
    sentence: str
    expected: str
    user_answer: str
    used_hint: bool = False
    use_llm: bool = False


def _card_stability(row: sqlite3.Row) -> float:
    try:
        data = json.loads(row["fsrs_json"] or "{}")
        return float(data.get("stability") or 0.0)
    except Exception:
        return 0.0


def _is_solid(row: sqlite3.Row) -> bool:
    return int(row["reps"] or 0) > 0 and _card_stability(row) >= SOLID_STABILITY


def _is_unstable(row: sqlite3.Row) -> bool:
    return int(row["reps"] or 0) > 0 and _card_stability(row) < SOLID_STABILITY


def _core_node(slug: str) -> str:
    for nid in NODE_PREFIXES:
        if slug.startswith(nid + "_"):
            return nid
    return "a_alltag"


def assign_nodes(rows: list[sqlite3.Row]) -> dict[int, str]:
    return {row["id"]: _core_node(row["slug"]) for row in rows}


def compute_dag_state(
    rows: list[sqlite3.Row], node_map: dict[int, str]
) -> dict[str, Any]:
    grouped: dict[str, list[sqlite3.Row]] = {}
    for row in rows:
        grouped.setdefault(node_map[row["id"]], []).append(row)

    stats: dict[str, dict[str, Any]] = {}
    for order, (nid, track, label, prereqs) in enumerate(CORE_NODES):
        n_rows = grouped.get(nid, [])
        total = len(n_rows)
        seen = sum(1 for r in n_rows if int(r["reps"] or 0) > 0)
        solid = sum(1 for r in n_rows if _is_solid(r))
        unstable = sum(1 for r in n_rows if _is_unstable(r))
        unseen = total - seen
        mastered = (
            total == 0
            or (solid / total >= UNLOCK_RATIO)
            or (unseen == 0 and solid / total >= 0.70)
        )
        throttled = unstable >= NODE_UNSTABLE_CAP
        stats[nid] = {
            "id": nid,
            "track": track,
            "label": label,
            "prereqs": prereqs,
            "order": order,
            "total": total,
            "seen": seen,
            "solid": solid,
            "unstable": unstable,
            "unseen": unseen,
            "mastered": mastered,
            "throttled": throttled,
            "unlocked": False,
        }

    for st in stats.values():
        st["unlocked"] = all(stats[p]["mastered"] for p in st["prereqs"])

    frontier: list[dict[str, Any]] = []
    g_cands = sorted(
        (
            st
            for st in stats.values()
            if st["track"] == "G" and st["unlocked"] and st["unseen"] > 0
        ),
        key=lambda s: (s["throttled"], s["mastered"], not (s["seen"] > 0), s["order"]),
    )
    g_healthy = [s for s in g_cands if not s["throttled"]]
    frontier.extend(g_healthy[:MAX_ACTIVE_GRAMMAR] if g_healthy else g_cands[:1])

    for tr in ("W", "C", "A"):
        t_cands = sorted(
            (
                st
                for st in stats.values()
                if st["track"] == tr and st["unlocked"] and st["unseen"] > 0
            ),
            key=lambda s: (s["throttled"], s["mastered"], not (s["seen"] > 0), s["order"]),
        )
        t_healthy = [s for s in t_cands if not s["throttled"]]
        if t_healthy:
            frontier.append(t_healthy[0])
        elif t_cands:
            frontier.append(t_cands[0])

    healthy_frontier = [s for s in frontier if not s["throttled"]]
    pick_nodes = healthy_frontier if healthy_frontier else sorted(
        (s for s in stats.values() if s["unlocked"] and s["unseen"] > 0),
        key=lambda s: (s["unstable"], s["order"]),
    )

    non_empty_core = [
        stats[nid] for nid, _, _, _ in CORE_NODES if stats[nid]["total"] > 0
    ]
    mastered_core = sum(1 for st in non_empty_core if st["mastered"])
    throttled_labels = [
        st["label"]
        for st in stats.values()
        if st["unlocked"] and st["unseen"] > 0 and st["throttled"]
    ]

    progress = {
        "mastered_core": mastered_core,
        "total_core": len(non_empty_core),
        "unlocked_cards": sum(
            st["total"] for st in stats.values() if st["unlocked"] and st["total"] > 0
        ),
        "total_cards": len(rows),
        "active_nodes": [
            {
                "id": st["id"],
                "track": st["track"],
                "label": st["label"],
                "solid": st["solid"],
                "total": st["total"],
                "unstable": st["unstable"],
                "throttled": st["throttled"],
            }
            for st in frontier
        ],
        "throttled_nodes": throttled_labels,
    }
    return {
        "stats": stats,
        "frontier": frontier,
        "pick_nodes": pick_nodes,
        "progress": progress,
    }


def pick_next_concept(
    conn: sqlite3.Connection,
    exclude_id: int | None = None,
    plan: str = "auto",
) -> tuple[sqlite3.Row, dict[str, Any]]:
    mode = "all" if plan == "all" else "auto"
    now_ts = datetime.now(timezone.utc).timestamp()
    all_rows = conn.execute("SELECT * FROM concepts").fetchall()
    node_map = assign_nodes(all_rows)
    dag = compute_dag_state(all_rows, node_map)
    prog = dag["progress"]

    exclude_row = next((r for r in all_rows if r["id"] == exclude_id), None)
    exclude_cat = exclude_row["category"] if exclude_row else None
    exclude_node = node_map[exclude_id] if exclude_row else None

    # 1. Overdue started cards first
    overdue = sorted(
        (
            r
            for r in all_rows
            if int(r["reps"] or 0) > 0 and float(r["due_ts"]) <= now_ts and r["id"] != exclude_id
        ),
        key=lambda r: float(r["due_ts"]),
    )
    if overdue:
        return overdue[0], prog

    # 2. Async Multi-Track i+1 unseen card
    if mode == "all":
        unseen = [
            r for r in all_rows if int(r["reps"] or 0) == 0 and r["id"] != exclude_id
        ]
        if unseen:
            diff_cat = [r for r in unseen if r["category"] != exclude_cat]
            return random.choice(diff_cat or unseen), prog
    else:
        pick_nodes = dag["pick_nodes"]
        if pick_nodes:
            cands = (
                [s for s in pick_nodes if s["id"] != exclude_node]
                if len(pick_nodes) > 1
                else pick_nodes
            )
            weights = [2.0 if s["seen"] > 0 else 1.0 for s in cands]
            chosen_node = random.choices(cands, weights=weights, k=1)[0]
            node_unseen = [
                r
                for r in all_rows
                if node_map[r["id"]] == chosen_node["id"]
                and int(r["reps"] or 0) == 0
                and r["id"] != exclude_id
            ]
            if node_unseen:
                diff_cat = [r for r in node_unseen if r["category"] != exclude_cat]
                return random.choice(diff_cat or node_unseen), prog

    # 3. Soonest due fallback within eligible pool
    stats = dag["stats"]
    eligible = (
        all_rows
        if mode == "all"
        else [
            r
            for r in all_rows
            if stats[node_map[r["id"]]]["unlocked"] or int(r["reps"] or 0) > 0
        ]
    ) or all_rows
    eligible_sorted = sorted(eligible, key=lambda r: float(r["due_ts"]))
    for r in eligible_sorted:
        if r["id"] != exclude_id:
            return r, prog
    return eligible_sorted[0], prog


@app.get("/api/next")
async def get_next_card(
    exclude_id: int | None = None,
    use_llm: bool = False,
    plan: str = "auto",
) -> dict[str, Any]:
    with get_db() as conn:
        row, progress = pick_next_concept(conn, exclude_id, plan=plan)

    target = row["target"]
    default_sent = row["default_sentence"] if "default_sentence" in row.keys() else ""
    default_trans = row["default_translation"] if "default_translation" in row.keys() else ""
    sentence = default_sent if (default_sent and "____" in default_sent) else f"Completa: ____."
    translation = default_trans or row["hint"]

    return {
        "concept_id": row["id"],
        "slug": row["slug"],
        "category": row["category"],
        "cefr": row["cefr"],
        "sentence": sentence,
        "translation": translation,
        "hint": row["hint"],
        "expected": target,
        "reps": row["reps"],
        "llm_generated": False,
        "progress": progress,
    }


@app.post("/api/answer")
async def submit_answer(body: AnswerIn) -> dict[str, Any]:
    ans = body.user_answer.strip()
    exp = body.expected.strip()
    ans_low = ans.lower()
    exp_low = exp.lower()

    with get_db() as conn:
        row = conn.execute("SELECT * FROM concepts WHERE id = ?", (body.concept_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="Concept not found")

    if ans_low == exp_low:
        is_correct = True
        rating_name = "Hard" if body.used_hint else "Good"
        error_type = "none"
        feedback = f"✓ {exp}"
    elif norm_de_strip(ans_low) == norm_de_strip(exp_low) or norm_de_digraph(ans_low) == norm_de_digraph(exp_low):
        is_correct = True
        rating_name = "Hard"
        error_type = "umlaut"
        feedback = f"~ {exp} (ä/ö/ü/ß)"
    else:
        if body.use_llm:
            sys_p = (
                "Evalúa brevemente si la respuesta en alemán es una alternativa válida. "
                "Responde SOLO con JSON: "
                '{"is_correct": true/false, "error_type": "none|umlaut|case|verb|word_order|vocab|gender"}.'
            )
            user_p = f"Frase: {body.sentence}\nEsperado: {exp}\nRespuesta: {ans}"
            ev = await call_llm_json(sys_p, user_p, max_tokens=60)
        else:
            ev = None
        if ev and isinstance(ev.get("is_correct"), bool):
            is_correct = ev["is_correct"]
            error_type = str(ev.get("error_type", "vocab" if not is_correct else "none"))
            feedback = f"✓ {ans}" if is_correct else f"✗ {exp}"
            rating_name = ("Hard" if body.used_hint else "Good") if is_correct else "Again"
        else:
            is_correct = False
            error_type = row["category"].lower().replace(" ", "_")
            rating_name = "Again"
            feedback = f"✗ {exp}"

    card = Card.from_dict(json.loads(row["fsrs_json"]))
    rating_enum = getattr(Rating, rating_name)
    new_card, _ = scheduler.review_card(card, rating_enum)
    new_due_ts = new_card.due.timestamp()
    retrievability = scheduler.get_card_retrievability(new_card)

    with get_db() as conn:
        conn.execute(
            """
            UPDATE concepts
            SET fsrs_json = ?, due_ts = ?, reps = reps + 1,
                lapses = lapses + ?, correct_count = correct_count + ?
            WHERE id = ?
            """,
            (
                json.dumps(new_card.to_dict()),
                new_due_ts,
                0 if is_correct else 1,
                1 if is_correct else 0,
                body.concept_id,
            ),
        )
        conn.execute(
            """
            INSERT INTO reviews (concept_id, ts, sentence, expected, user_answer, is_correct, rating, error_type, feedback)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            """,
            (
                body.concept_id,
                datetime.now(timezone.utc).isoformat(),
                body.sentence,
                exp,
                ans,
                1 if is_correct else 0,
                rating_name,
                error_type,
                feedback,
            ),
        )

    asyncio.create_task(sync_now(DB_PATH, force_push=True))

    return {
        "is_correct": is_correct,
        "expected": exp,
        "rating": rating_name,
        "error_type": error_type,
        "feedback": feedback,
        "next_due": new_card.due.isoformat(),
        "stability_days": round(new_card.stability or 0.0, 2),
        "difficulty": round(new_card.difficulty or 0.0, 2),
        "retrievability": round(retrievability * 100, 1),
    }


@app.get("/api/dashboard")
def get_dashboard() -> dict[str, Any]:
    now_ts = datetime.now(timezone.utc).timestamp()
    with get_db() as conn:
        concepts = conn.execute("SELECT * FROM concepts ORDER BY category, cefr, id").fetchall()
        reviews = conn.execute("SELECT * FROM reviews ORDER BY id DESC LIMIT 100").fetchall()

    cards_out = []
    cat_stats: dict[str, dict[str, Any]] = {}
    due_count = 0
    mastered = 0

    for r in concepts:
        card = Card.from_dict(json.loads(r["fsrs_json"]))
        ret = round(scheduler.get_card_retrievability(card) * 100, 1) if r["reps"] > 0 else None
        is_due = r["reps"] > 0 and r["due_ts"] <= now_ts
        if is_due:
            due_count += 1
        if ret is not None and ret >= 90 and (card.stability or 0) >= 2.0:
            mastered += 1

        if r["reps"] > 0 or len(cards_out) < 36:
            cards_out.append(
                {
                    "id": r["id"],
                    "category": r["category"],
                    "cefr": r["cefr"],
                    "target": r["target"],
                    "hint": r["hint"],
                    "reps": r["reps"],
                    "lapses": r["lapses"],
                    "correct_count": r["correct_count"],
                    "retrievability": ret,
                    "stability": round(card.stability or 0.0, 1),
                    "is_due": is_due,
                }
            )
        cs = cat_stats.setdefault(r["category"], {"category": r["category"], "reps": 0, "correct": 0, "lapses": 0})
        cs["reps"] += r["reps"]
        cs["correct"] += r["correct_count"]
        cs["lapses"] += r["lapses"]

    error_counts: dict[str, int] = {}
    for rv in reviews:
        if not rv["is_correct"] or rv["error_type"] == "umlaut":
            et = rv["error_type"]
            error_counts[et] = error_counts.get(et, 0) + 1

    total_rev = len(reviews)
    acc = round(100.0 * sum(rv["is_correct"] for rv in reviews) / total_rev, 1) if total_rev else 0.0

    if total_rev < 5:
        est_level = "Calibrando..."
    elif acc >= 85 and mastered >= 12:
        est_level = "B2 → C1"
    elif acc >= 75 and mastered >= 6:
        est_level = "B1 → B2"
    elif acc >= 60:
        est_level = "A2 → B1"
    else:
        est_level = "A1 → A2"

    return {
        "total_concepts": len(concepts),
        "due_count": due_count,
        "mastered": mastered,
        "total_reviews": total_rev,
        "accuracy": acc,
        "estimated_level": est_level,
        "categories": list(cat_stats.values()),
        "errors": sorted(error_counts.items(), key=lambda x: -x[1]),
        "cards": cards_out,
    }


@app.post("/api/sync")
async def api_sync() -> dict[str, Any]:
    return await sync_now(DB_PATH)


@app.get("/api/sync/status")
def api_sync_status() -> dict[str, Any]:
    return get_sync_status()


@app.get("/", response_class=HTMLResponse)
def index() -> str:
    return (BASE_DIR / "index.html").read_text(encoding="utf-8")
