#!/usr/bin/env python3
"""Export deutsch_fsrs.db + custom_cards.json into public docs/cards.json and docs/topics.json."""

from __future__ import annotations

import json
import sqlite3
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent
if str(ROOT) not in sys.path:
    sys.path.insert(0, str(ROOT))

from tools.assign_card_images import assign_card_image
from tools.classify_topics import TOPICS, classify_card

DB_PATH = ROOT / "deutsch_fsrs.db"
CUSTOM_PATH = ROOT / "custom_cards.json"
OUT_PATH = ROOT / "docs" / "cards.json"
TOPICS_OUT_PATH = ROOT / "docs" / "topics.json"


def collect_cards() -> list[dict[str, str]]:
    cards: list[dict[str, str]] = []
    seen_slugs: set[str] = set()

    if DB_PATH.exists():
        conn = sqlite3.connect(DB_PATH)
        conn.row_factory = sqlite3.Row
        rows = conn.execute(
            "SELECT slug, category, cefr, target, hint, default_sentence, default_translation "
            "FROM concepts ORDER BY id"
        ).fetchall()
        conn.close()
        for r in rows:
            sent = (r["default_sentence"] or "").strip()
            if "____" not in sent:
                continue
            slug = r["slug"]
            seen_slugs.add(slug)
            card = {
                "id": slug,
                "category": r["category"],
                "cefr": r["cefr"],
                "target": r["target"],
                "hint": r["hint"],
                "sentence": sent,
                "translation": (r["default_translation"] or r["hint"]).strip(),
            }
            card["topic"] = classify_card(card)
            card["img"] = assign_card_image(card)
            cards.append(card)

    if CUSTOM_PATH.exists():
        custom = json.loads(CUSTOM_PATH.read_text(encoding="utf-8"))
        for idx, item in enumerate(custom):
            slug = item.get("id") or f"custom_{idx}_{item['target'].lower()}"
            if slug in seen_slugs or "____" not in item.get("sentence", ""):
                continue
            seen_slugs.add(slug)
            card = {
                "id": slug,
                "category": item.get("category", "Clases"),
                "cefr": item.get("cefr", "B1"),
                "target": item["target"].strip(),
                "hint": item.get("hint", "").strip(),
                "sentence": item["sentence"].strip(),
                "translation": item.get("translation", item.get("hint", "")).strip(),
            }
            card["topic"] = item.get("topic") or classify_card(card)
            card["img"] = item.get("img") or assign_card_image(card)
            cards.append(card)

    return cards


def main() -> None:
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    cards = collect_cards()
    OUT_PATH.write_text(
        json.dumps(cards, ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    TOPICS_OUT_PATH.write_text(
        json.dumps(TOPICS, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(f"Exported {len(cards)} cards -> {OUT_PATH} ({OUT_PATH.stat().st_size / 1024:.1f} KB)")
    print(f"Exported {len(TOPICS)} topics -> {TOPICS_OUT_PATH}")


if __name__ == "__main__":
    main()
