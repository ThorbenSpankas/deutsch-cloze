#!/usr/bin/env python3
"""Import ~3,800 high-signal, CEFR-graded DE<->ES Cloze cards from OPUS Tatoeba (CC-BY 2.0 FR)
ranked by hermitdave/FrequencyWords de_50k.txt (MIT) into deutsch_fsrs.db and docs/cards.json.
"""

from __future__ import annotations

import json
import re
import sqlite3
import unicodedata
import zipfile
from collections import Counter
from datetime import datetime, timezone
from pathlib import Path

from fsrs import Card

from export_static import main as export_main

BASE_DIR = Path(__file__).resolve().parent
DB_PATH = BASE_DIR / "deutsch_fsrs.db"
ZIP_PATH = Path("/tmp/tatoeba_de_es.zip")
FREQ_PATH = Path("/tmp/de_50k.txt")

TARGET_COUNT = 3800
WAVE_SIZE = 50
MAX_PER_TARGET = 2

STOPWORDS = {
    "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen", "einem", "einer", "eines",
    "und", "oder", "aber", "doch", "nicht", "kein", "keine", "keinen", "ich", "du", "er", "sie",
    "es", "wir", "ihr", "mich", "dich", "sich", "mir", "dir", "uns", "euch", "ihm", "ihn",
    "mein", "meine", "meinen", "dein", "deine", "sein", "seine", "unser", "unsere",
    "bin", "bist", "ist", "sind", "seid", "war", "waren", "habe", "hast", "hat", "haben", "hatte",
    "wird", "werden", "kann", "will", "muss", "soll", "darf",
    "mit", "von", "auf", "für", "aus", "bei", "nach", "vor", "über", "unter", "durch", "ohne",
    "in", "an", "zu", "im", "am", "zum", "zur", "ins", "ans", "vom", "beim",
    "so", "ja", "nein", "da", "wo", "wie", "was", "wer", "wen", "wem", "man", "nur", "noch",
    "auch", "sehr", "mal", "hier", "dort", "jetzt", "dann", "schon", "immer", "alle", "alles",
    "dieser", "diese", "dieses", "diesen", "jeder", "jede", "jedes", "etwas", "nichts",
    "mehr", "viel", "viele", "gut", "sehr", "als", "wie", "wenn", "dass", "weil", "ob",
}

BANNED_NAMES = {
    "tom", "toms", "maria", "marias", "mary", "marys", "sami", "samis", "layla", "laylas",
    "john", "johns", "dan", "bob", "alice", "peter", "hans", "boston", "australien",
    "ken", "jane", "linda", "mark", "jack", "paul", "mike", "bill", "jim", "joe", "kate",
    "susan", "sarah", "david", "emily", "michael", "frank", "george", "henry", "chris",
    "japan", "china", "amerika", "kanada", "russland", "brasilien", "frankreich", "england",
    "italien", "tokio", "paris", "london", "new", "york", "esperanto", "tatoeba",
}

WORD_RE = re.compile(r"[A-Za-zÄÖÜäöüß]+")
BAD_CHARS_RE = re.compile(r'[\[\]\(\)<>\{\}"„“”»«/\\|@#\$%\^&\*_=+~`0-9]')


def norm_de(text: str) -> str:
    text = unicodedata.normalize("NFKD", text.lower())
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    text = text.replace("ß", "ss")
    return re.sub(r"[^a-z0-9]+", " ", text).strip()


def load_freq() -> dict[str, int]:
    freq: dict[str, int] = {}
    with FREQ_PATH.open(encoding="utf-8") as fh:
        for idx, line in enumerate(fh, start=1):
            parts = line.strip().split()
            if not parts:
                continue
            w = parts[0].lower()
            if w not in freq:
                freq[w] = idx
    return freq


def load_tatoeba_pairs() -> list[tuple[str, str]]:
    with zipfile.ZipFile(ZIP_PATH) as zf:
        names = zf.namelist()
        de_name = next(n for n in names if n.endswith(".de"))
        es_name = next(n for n in names if n.endswith(".es"))
        de_lines = zf.read(de_name).decode("utf-8").splitlines()
        es_lines = zf.read(es_name).decode("utf-8").splitlines()
    assert len(de_lines) == len(es_lines)
    return list(zip(de_lines, es_lines))


def pick_best_target(de: str, freq: dict[str, int], target_counts: Counter[str]) -> tuple[str, int] | None:
    tokens = WORD_RE.findall(de)
    if not (4 <= len(tokens) <= 14):
        return None
    low_tokens = [t.lower() for t in tokens]
    if any(t in BANNED_NAMES for t in low_tokens):
        return None

    best: tuple[int, str, int] | None = None
    for idx, tok in enumerate(tokens):
        low = tok.lower()
        if len(tok) < 4 or len(tok) > 26:
            continue
        if low in STOPWORDS or low in BANNED_NAMES:
            continue
        rank = freq.get(low)
        if rank is None or rank < 60 or rank > 10000:
            continue
        if target_counts[low] >= MAX_PER_TARGET:
            continue
        # Ensure unambiguous single occurrence at word boundary
        if len(re.findall(rf"(?<![A-Za-zÄÖÜäöüß]){re.escape(tok)}(?![A-Za-zÄÖÜäöüß])", de)) != 1:
            continue
        # Score: prefer unseen targets first, then higher frequency (lower rank)
        score = target_counts[low] * 100000 + rank
        if best is None or score < best[0]:
            best = (score, tok, rank)

    if best is None:
        return None
    return best[1], best[2]


def classify_cefr(rank: int, sent_len: int) -> tuple[int, str, str]:
    if rank <= 900 and sent_len <= 55:
        return 0, "A2", "Frases · Tatoeba A2"
    if rank <= 2600:
        return 1, "B1", "Frases · Tatoeba B1"
    if rank <= 6000:
        return 2, "B2", "Frases · Tatoeba B2"
    return 3, "C1", "Frases · Tatoeba C1"


def main() -> None:
    freq = load_freq()
    pairs = load_tatoeba_pairs()
    print(f"Loaded {len(freq)} freq words and {len(pairs)} Tatoeba DE-ES pairs")

    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    before_total = conn.execute("SELECT COUNT(*) FROM concepts").fetchone()[0]
    existing_sents = {
        norm_de(r[0].replace("____", r[1], 1))
        for r in conn.execute("SELECT default_sentence, target FROM concepts").fetchall()
        if r[0] and r[1]
    }
    existing_slugs = {r[0] for r in conn.execute("SELECT slug FROM concepts").fetchall()}

    # Pre-filter & score candidates
    # First pass: collect clean unique DE-ES pairs
    clean_pairs: list[tuple[str, str, str]] = []
    seen_norm: set[str] = set(existing_sents)
    for de_raw, es_raw in pairs:
        de = " ".join(de_raw.strip().split())
        es = " ".join(es_raw.strip().split())
        if not (22 <= len(de) <= 95 and 20 <= len(es) <= 120):
            continue
        if BAD_CHARS_RE.search(de) or BAD_CHARS_RE.search(es):
            continue
        if de.lower() == es.lower():
            continue
        nd = norm_de(de)
        if nd in seen_norm:
            continue
        seen_norm.add(nd)
        clean_pairs.append((de, es, nd))

    print(f"Clean deduplicated candidate pairs: {len(clean_pairs)}")

    # Sort shorter/simpler sentences slightly earlier so frequent words get crisp sentences
    clean_pairs.sort(key=lambda x: (len(x[0]), x[2]))

    selected: list[tuple[int, int, int, str, str, str, str, str]] = []
    target_counts: Counter[str] = Counter()

    for de, es, nd in clean_pairs:
        picked = pick_best_target(de, freq, target_counts)
        if picked is None:
            continue
        target, rank = picked
        cloze = re.sub(
            rf"(?<![A-Za-zÄÖÜäöüß]){re.escape(target)}(?![A-Za-zÄÖÜäöüß])",
            "____",
            de,
            count=1,
        )
        if cloze.count("____") != 1:
            continue
        tier, cefr, category = classify_cefr(rank, len(de))
        target_counts[target.lower()] += 1
        selected.append((tier, rank, len(de), nd, target, cloze, es, cefr + "|" + category))
        if len(selected) >= TARGET_COUNT:
            break

    # Sort selected cards strictly by difficulty: A2 -> B1 -> B2 -> C1
    selected.sort(key=lambda x: (x[0], x[1], x[2], x[3]))

    now_ts = datetime.now(timezone.utc).timestamp()
    fresh_fsrs = json.dumps(Card().to_dict())
    cefr_counts: Counter[str] = Counter()
    inserted = 0

    for idx, (_, rank, _, _, target, cloze, es, meta) in enumerate(selected):
        cefr, category = meta.split("|", 1)
        wave = idx // WAVE_SIZE
        pos = (idx % WAVE_SIZE) + 1
        slug = f"t_{wave:02d}_{pos:03d}"
        if slug in existing_slugs:
            continue
        hint = f"{es} ({target[0]}…, {len(target)} letras)"
        assert cloze.count("____") == 1 and 0 < len(target) <= 40
        conn.execute(
            """
            INSERT INTO concepts (
                slug, category, cefr, target, hint, prompt_goal,
                fsrs_json, due_ts, reps, lapses, correct_count,
                default_sentence, default_translation
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, 0, 0, ?, ?)
            """,
            (
                slug,
                category,
                cefr,
                target,
                hint,
                f"Tatoeba {cefr} (rank {rank})",
                fresh_fsrs,
                now_ts,
                cloze,
                es,
            ),
        )
        existing_slugs.add(slug)
        cefr_counts[cefr] += 1
        inserted += 1

    conn.commit()
    after_total = conn.execute("SELECT COUNT(*) FROM concepts").fetchone()[0]
    conn.close()

    print(
        f"Inserted {inserted} Tatoeba cards ({len(target_counts)} unique targets, "
        f"waves={math.ceil(inserted / WAVE_SIZE) if inserted else 0}) | "
        f"CEFR: {dict(sorted(cefr_counts.items()))} | DB: {before_total} -> {after_total}"
    )
    export_main()


import math

if __name__ == "__main__":
    main()
