#!/usr/bin/env python3
"""Pack and unpack docs/cards.json for a smaller PWA payload.

The on-disk deck stores repeated keys and dictionary strings (category, CEFR,
topic, image path) once, then encodes each card as a compact row. Callers that
need the original object shape should use unpack_cards() / load_cards().
Legacy array-of-objects files still unpack cleanly.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

PACK_VERSION = 1
DICT_FIELDS = ("category", "cefr", "topic", "img")
ROW_FIELDS = (
    "id",
    "category",
    "cefr",
    "target",
    "hint",
    "sentence",
    "translation",
    "topic",
    "img",
)


def pack_cards(cards: list[dict[str, Any]]) -> dict[str, Any]:
    dicts: dict[str, list[str]] = {field: [] for field in DICT_FIELDS}
    index: dict[str, dict[str, int]] = {field: {} for field in DICT_FIELDS}
    rows: list[list[Any]] = []

    for card in cards:
        row: list[Any] = []
        for field in ROW_FIELDS:
            value = card[field]
            if field in DICT_FIELDS:
                mapping = index[field]
                if value not in mapping:
                    mapping[value] = len(dicts[field])
                    dicts[field].append(value)
                row.append(mapping[value])
            else:
                row.append(value)
        rows.append(row)

    return {"v": PACK_VERSION, "dicts": dicts, "rows": rows}


def unpack_cards(payload: Any) -> list[dict[str, Any]]:
    if isinstance(payload, list):
        return payload
    if not isinstance(payload, dict) or payload.get("v") != PACK_VERSION:
        raise ValueError("Unsupported cards payload")

    dicts = payload["dicts"]
    cards: list[dict[str, Any]] = []
    for row in payload["rows"]:
        cards.append(
            {
                "id": row[0],
                "category": dicts["category"][row[1]],
                "cefr": dicts["cefr"][row[2]],
                "target": row[3],
                "hint": row[4],
                "sentence": row[5],
                "translation": row[6],
                "topic": dicts["topic"][row[7]],
                "img": dicts["img"][row[8]],
            }
        )
    return cards


def load_cards(path: str | Path) -> list[dict[str, Any]]:
    payload = json.loads(Path(path).read_text(encoding="utf-8"))
    return unpack_cards(payload)


def dump_cards(cards: list[dict[str, Any]], path: str | Path) -> None:
    Path(path).write_text(
        json.dumps(pack_cards(cards), ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
