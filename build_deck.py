#!/usr/bin/env python3
"""Initialize deutsch_fsrs.db from curriculum_g.py + curriculum_wca.py and export docs/cards.json."""

from __future__ import annotations

import json
import re
import sqlite3
import unicodedata
from datetime import datetime, timezone
from pathlib import Path

from fsrs import Card

from curriculum_g import ALL_G_CARDS
from curriculum_wca import ALL_WCA_CARDS
from export_static import main as export_main

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "deutsch_fsrs.db"


def norm_de(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def validate_card(card: dict) -> None:
    slug = card["slug"]
    assert card["target"].strip(), f"{slug}: empty target"
    assert len(card["target"]) <= 40, f"{slug}: target > 40 chars: {card['target']}"
    assert card["sentence"].count("____") == 1, f"{slug}: expected 1 blank in {card['sentence']}"
    assert card["hint"].strip(), f"{slug}: empty hint"
    assert card["translation"].strip(), f"{slug}: empty translation"


def init_schema(conn: sqlite3.Connection) -> None:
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


def main() -> None:
    all_cards = ALL_G_CARDS + ALL_WCA_CARDS
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    init_schema(conn)

    existing_slugs = {r[0] for r in conn.execute("SELECT slug FROM concepts").fetchall()}
    existing_sents = {
        norm_de(r[0].replace("____", r[1], 1))
        for r in conn.execute("SELECT default_sentence, target FROM concepts").fetchall()
        if r[0] and r[1]
    }

    now_ts = datetime.now(timezone.utc).timestamp()
    fresh_fsrs = json.dumps(Card().to_dict())
    inserted = 0
    dups: list[str] = []

    for card in all_cards:
        validate_card(card)
        full_norm = norm_de(card["sentence"].replace("____", card["target"], 1))
        if card["slug"] in existing_slugs:
            continue
        if full_norm in existing_sents:
            dups.append(card["slug"])
            continue
        conn.execute(
            """
            INSERT INTO concepts (
                slug, category, cefr, target, hint, prompt_goal,
                fsrs_json, due_ts, reps, lapses, correct_count,
                default_sentence, default_translation
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?)
            """,
            (
                card["slug"],
                card["category"],
                card["cefr"],
                card["target"],
                card["hint"],
                card["prompt_goal"],
                fresh_fsrs,
                now_ts,
                card["sentence"],
                card["translation"],
            ),
        )
        existing_slugs.add(card["slug"])
        existing_sents.add(full_norm)
        inserted += 1

    conn.commit()
    by_prefix: dict[str, int] = {}
    for (slug,) in conn.execute("SELECT slug FROM concepts").fetchall():
        node = "_".join(slug.split("_")[:2])
        if node.startswith("g_akk"):
            node = "g_akk_dat"
        by_prefix[node] = by_prefix.get(node, 0) + 1
    total = conn.execute("SELECT COUNT(*) FROM concepts").fetchone()[0]
    conn.close()

    print(f"Inserted {inserted}, skipped_dups={len(dups)} {dups}, total={total}")
    print("Node counts:", dict(sorted(by_prefix.items())))
    export_main()


if __name__ == "__main__":
    main()
