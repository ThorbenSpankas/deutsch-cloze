#!/usr/bin/env python3
"""Deterministic bilingual (DE-first + unambiguous ES) topic classifier for Deutsch Cloze.

Assigns every card a clean `topic` slug from 12 learner-friendly themes while
preserving the original `category` (for grammar subtopics / source transparency).
"""

from __future__ import annotations

import random
import re
import sys
from collections import Counter
from pathlib import Path

TOPICS: list[dict[str, str]] = [
    {
        "id": "grammatik",
        "title": "Gramática",
        "de": "Grammatik & Struktur",
        "desc": "Verbos, artículos, casos, tiempos y sintaxis alemana",
        "image": "img/topic_grammatik.webp",
    },
    {
        "id": "alltag",
        "title": "Vida diaria y hogar",
        "de": "Alltag & Zuhause",
        "desc": "Casa, rutinas, compras cotidianas y acciones del día a día",
        "image": "img/topic_alltag.webp",
    },
    {
        "id": "essen",
        "title": "Comida y bebida",
        "de": "Essen & Trinken",
        "desc": "Café, cocina, restaurantes, recetas y bebidas",
        "image": "img/topic_essen.webp",
    },
    {
        "id": "reisen",
        "title": "Viajes y transporte",
        "de": "Reisen & Verkehr",
        "desc": "Trenes, vuelos, ciudad, hoteles, direcciones y vacaciones",
        "image": "img/topic_reisen.webp",
    },
    {
        "id": "arbeit",
        "title": "Trabajo y estudio",
        "de": "Arbeit, Büro & Studium",
        "desc": "Oficina, e-mails, universidad, idiomas, dinero y proyectos",
        "image": "img/topic_arbeit.webp",
    },
    {
        "id": "menschen",
        "title": "Personas y familia",
        "de": "Menschen & Familie",
        "desc": "Familia, amigos, pareja, emociones y conversación",
        "image": "img/topic_menschen.webp",
    },
    {
        "id": "gesundheit",
        "title": "Salud y cuerpo",
        "de": "Gesundheit & Körper",
        "desc": "Médico, bienestar, sueño, deporte, cuerpo y ropa",
        "image": "img/topic_gesundheit.webp",
    },
    {
        "id": "freizeit",
        "title": "Ocio y cultura",
        "de": "Freizeit & Kultur",
        "desc": "Cine, libros, música, arte, aficiones y tecnología",
        "image": "img/topic_freizeit.webp",
    },
    {
        "id": "natur",
        "title": "Naturaleza y clima",
        "de": "Natur, Wetter & Tiere",
        "desc": "Tiempo atmosférico, estaciones, animales y paisajes",
        "image": "img/topic_natur.webp",
    },
    {
        "id": "deutschland",
        "title": "Alemania y trámites",
        "de": "Leben in Deutschland",
        "desc": "Bürgeramt, alquiler, Pfand, costumbres y burocracia",
        "image": "img/topic_deutschland.webp",
    },
    {
        "id": "ausdruecke",
        "title": "Expresiones y trampas",
        "de": "Ausdrücke & Falsche Freunde",
        "desc": "Diálogos reales, partículas modales y falsos amigos ES→DE",
        "image": "img/topic_ausdruecke.webp",
    },
    {
        "id": "gesellschaft",
        "title": "Ideas, tiempo y sociedad",
        "de": "Wissen, Zeit & Gesellschaft",
        "desc": "Opiniones, tiempo, decisiones, sociedad y pensamiento",
        "image": "img/topic_gesellschaft.webp",
    },
]

# Rules matched strictly against GERMAN sentence+target (no Spanish homograph collisions like vino/sal/cara!)
DE_RULES: dict[str, list[tuple[re.Pattern[str], float]]] = {
    "essen": [
        (re.compile(
            r"\b(essen|isst|aß|aßen|gegessen|trinken|trinkt|trank|getrunken|kochen|kocht|gekocht|"
            r"backen|bäckt|gebacken|frühstück\w*|mittagessen|abendessen|restaurant\w*|café\w*|kaffee\w*|"
            r"tee\w*|bier\w*|wein|weine|weins|rotwein|weißwein|wasser|mineralwasser|milch|saft|"
            r"brot\w*|brötchen|butter|käse|fleisch|fisch\w*|huhn|hähnchen|gemüse|obst|"
            r"apfel|äpfel|banane\w*|orangen\w*|tomate\w*|kartoffel\w*|salat\w*|suppe\w*|kuchen|torte\w*|"
            r"schokolade\w*|zucker|salz|pfeffer|öl|reis|nudeln|pasta|pizza|ei|eier|eiern|hunger|hungrig|"
            r"durst|durstig|satt|lecker\w*|schmeck\w*|gericht\w*|speisekarte|kellner\w*|küche|herd|"
            r"teller\w*|tasse\w*|glas|gläser|flasche\w*|messer|gabel\w*|löffel\w*|bäckerei\w*|"
            r"supermarkt|rezept\w*|diät|vegetar\w*|alkohol\w*|prost|appetit|honig|marmelade|joghurt|"
            r"wurst|schinken|zwiebel\w*|knoblauch|zitrone\w*|erdbeer\w*|traube\w*|nuss|nüsse)\b",
            re.IGNORECASE,
        ), 3.4),
    ],
    "reisen": [
        (re.compile(
            r"\b(reise\w*|reisen|reist|gereist|urlaub\w*|ferien|flug\w*|flieg\w*|flog\w*|geflogen|"
            r"flughafen|flugzeug\w*|zug|züge|zügen|bahn\w*|bahnhof|gleis\w*|u-bahn|s-bahn|straßenbahn|"
            r"bus|busse|bussen|taxi\w*|auto\w*|wagen|fahrrad|räder|motorrad|schiff\w*|boot\w*|hafen|"
            r"stadt|städte|städten|dorf|dörfer|straße\w*|brücke\w*|kreuzung|ampel|verkehr\w*|stau|"
            r"parkplatz|parken|abfahrt|ankunft|verspät\w*|umsteig\w*|fahrkarte\w*|ticket\w*|reisepass|"
            r"visum|koffer\w*|gepäck|rucksack|hotel\w*|pension|camping|strand|insel\w*|grenze\w*|"
            r"landkarte|richtung|links|rechts|geradeaus|norden|süden|osten|westen|ausland|"
            r"entfernung|kilometer|ausflug|sehenswürdigkeit\w*|tourist\w*|fahren|fährt|fuhr|gefahren|"
            r"unterwegs|anschlusszug|abflug|landen|landet|gelandet|wegbeschreibung)\b",
            re.IGNORECASE,
        ), 3.0),
    ],
    "gesundheit": [
        (re.compile(
            r"\b(arzt|ärztin|ärzte|krank\w*|krankenhaus|klinik\w*|apotheke\w*|medizin\w*|medikament\w*|"
            r"tablette\w*|schmerz\w*|kopfschmerz\w*|fieber|erkält\w*|husten|schnupfen|grippe|"
            r"gesund\w*|körper\w*|kopf|gesicht\w*|auge\w*|ohr\w*|nase\w*|mund|zahn|zähne|zähnen|hals|"
            r"rücken|bauch|herz\w*|blut\w*|haut|hand|hände|händen|finger\w*|arm|arme|armen|bein\w*|"
            r"fuß|füße|füßen|knie|schulter\w*|muskel\w*|haar\w*|bart|puls|atmen|atem|schlaf\w*|schläft|"
            r"schlief|geschlafen|müde|erschöpft|wach|aufwach\w*|traum|träum\w*|stress\w*|entspann\w*|"
            r"ausruhen|sport\w*|trainier\w*|training|joggen|schwimm\w*|fitness\w*|yoga|wandern|"
            r"wanderung|unfall|verletz\w*|operation|impf\w*|allergi\w*|brille\w*|kleidung|kleid\w*|"
            r"jacke\w*|mantel|hose\w*|hemd\w*|pullover\w*|schuh\w*|stiefel\w*|hut|hüte|mütze\w*|"
            r"tasche\w*|anzug|rock|socke\w*|krawatte\w*|anziehen|ausziehen|duschen|duscht|baden|badet|waschen|"
            r"wäscht|gewicht|abnehmen|rauchen|raucht|zigarette\w*)\b",
            re.IGNORECASE,
        ), 3.0),
    ],
    "natur": [
        (re.compile(
            r"\b(wetter\w*|sonne\w*|sonnig\w*|regen\w*|regne\w*|regenschirm|schnee\w*|schnei\w*|"
            r"wind\w*|sturm|stürm\w*|gewitter|blitz|donner|wolke\w*|wolkig|nebel\w*|eis|kalt|kälte|"
            r"warm|wärme|heiß|hitze|temperatur\w*|klima\w*|frühling|sommer|herbst|winter|jahreszeit\w*|"
            r"natur\w*|wald|wälder|baum|bäume|bäumen|blatt|blätter|blume\w*|pflanze\w*|garten|gärten|"
            r"gras|berg\w*|tal|fluss|flüsse|see|seen|meer\w*|ozean|wasserfall|himmel|stern\w*|mond|"
            r"erde|luft|feuer|stein\w*|sand|tier\w*|hund\w*|katze\w*|vogel|vögel|pferd\w*|kuh|kühe|"
            r"schwein\w*|schaf\w*|maus|mäuse|löwe\w*|bär\w*|wolf|wölfe|fuchs|schlange\w*|insekt\w*|"
            r"biene\w*|schmetterling\w*|zoo|umwelt\w*|ökolog\w*|nachhaltig\w*|energie\w*|wald|"
            r"wiese|küste|ostsee|nordsee|alpen)\b",
            re.IGNORECASE,
        ), 3.2),
    ],
    "arbeit": [
        (re.compile(
            r"\b(arbeit\w*|beruf\w*|job\w*|büro\w*|firma|firmen|unternehmen|chef\w*|kolleg\w*|"
            r"mitarbeiter\w*|kunde\w*|kundin\w*|projekt\w*|team\w*|termin\w*|besprechung\w*|meeting\w*|"
            r"bericht\w*|dokument\w*|e-mail\w*|mail\w*|brief\w*|unterschrift\w*|vertrag|verträge|"
            r"gehalt|lohn|geld|euro|cent|preis\w*|kosten|bezahl\w*|zahl\w*|bank\w*|konto|kredit\w*|"
            r"steuer\w*|rechnung\w*|wirtschaft\w*|geschäft\w*|handel|karriere|bewerb\w*|lebenslauf|"
            r"erfahrung\w*|erfolg\w*|leistung\w*|aufgabe\w*|pflicht\w*|verantwort\w*|schule\w*|"
            r"schüler\w*|lehrer\w*|klasse\w*|unterricht\w*|kurs\w*|prüfung\w*|test\w*|note\w*|"
            r"universität\w*|uni|studium|studier\w*|student\w*|professor\w*|bibliothek\w*|lernen|"
            r"lernt|gelernt|sprache\w*|deutsch\w*|spanisch\w*|englisch\w*|französisch\w*|wort|wörter|"
            r"satz|sätze|grammatik|vokabel\w*|übersetz\w*|aussprache|diplom|forschung|wissenschaft\w*|"
            r"ingenieur\w*|verdien\w*|sparen|spart|teuer|billig|günstig|kostenlos|angebot\w*)\b",
            re.IGNORECASE,
        ), 2.7),
    ],
    "freizeit": [
        (re.compile(
            r"\b(kino\w*|film\w*|theater\w*|konzert\w*|musik\w*|lied\w*|song\w*|sing\w*|sang\w*|"
            r"gesungen|gitarre\w*|klavier\w*|instrument\w*|tanz\w*|party\w*|feier\w*|fest\w*|buch|"
            r"bücher\w*|roman\w*|lesen|liest|las|gelesen|zeitung\w*|zeitschrift\w*|artikel|gedicht\w*|"
            r"kunst\w*|künstler\w*|bild\w*|gemälde|malen|malt|zeichn\w*|foto\w*|kamera\w*|spiel\w*|"
            r"fußball|tennis|schach|ball|bälle|hobby\w*|freizeit|wochenende|fernseh\w*|fernsehen|radio|"
            r"internet|computer\w*|laptop\w*|handy\w*|smartphone\w*|bildschirm\w*|software|programm\w*|"
            r"telefon\w*|anruf\w*|nachricht\w*|video\w*|medien|podcast\w*|spazier\w*|museum|museen|"
            r"buchladen|buchläden|ausstellung\w*|bühne)\b",
            re.IGNORECASE,
        ), 2.9),
    ],
    "menschen": [
        (re.compile(
            r"\b(familie\w*|eltern|mutter|mama|vater|papa|kind\w*|sohn|söhne|tochter|töchter|"
            r"bruder|brüder|schwester\w*|geschwister|großeltern|oma|opa|onkel|tante\w*|cousin\w*|"
            r"baby\w*|mann|männer|frau\w*|mädchen|junge\w*|mensch\w*|leute|person\w*|freund\w*|"
            r"freundin\w*|nachbar\w*|gast|gäste|partner\w*|ehe\w*|heirat\w*|hochzeit\w*|liebe\w*|"
            r"lieben|liebt|verliebt\w*|kuss|küss\w*|gefüh\w*|fühl\w*|glück\w*|froh|freu\w*|traurig\w*|"
            r"wein\w*|weinen|weint|lach\w*|lächel\w*|angst|fürcht\w*|wut|wütend|ärger\w*|sorg\w*|"
            r"stolz|hoff\w*|vertrau\w*|respekt\w*|entschuldig\w*|gespräch\w*|streit\w*|lüg\w*|"
            r"versprech\w*|besuch\w*|einlad\w*|treffen|trifft|traf|getroffen|vorname\w*|nachname\w*|"
            r"geburtstag\w*|jung|vermiss\w*|einsam\w*|sympathisch|nett|freundlich|höflich)\b",
            re.IGNORECASE,
        ), 2.4),
    ],
    "alltag": [
        (re.compile(
            r"\b(wohnung\w*|haus|häuser|heim|zuhause|zimmer\w*|schlafzimmer|wohnzimmer|badezimmer|"
            r"flur|balkon|keller|dach|wand|wände|boden|decke|tür\w*|fenster\w*|treppe\w*|stock|"
            r"möbel|tisch\w*|stuhl|stühle|bett\w*|sofa\w*|schrank|regal\w*|lampe\w*|licht\w*|spiegel|"
            r"uhr\w*|schlüssel\w*|schloss|kauf\w*|einkauf\w*|laden|läden|markt|verkauf\w*|schenk\w*|"
            r"geschenk\w*|paket\w*|post|putz\w*|aufräum\w*|sauber\w*|schmutz\w*|müll|reparier\w*|"
            r"kaputt|funktionier\w*|öffne\w*|schließ\w*|abschließ\w*|umzieh\w*|umzug|miete\w*|strom|"
            r"heizung|aufsteh\w*|früh|morgens|abends|nachts|alltag\w*|gewohnheit\w*|ding\w*|sache\w*|"
            r"kiste\w*|papier\w*|stift\w*|ordentlich|gemütlich|bequem|pünktlich|warten|wartet|"
            r"suchen|sucht|finden|findet|fand|gefunden|vergessen|vergisst|vergaß|mitbringen|mitnehmen)\b",
            re.IGNORECASE,
        ), 2.5),
    ],
    "deutschland": [
        (re.compile(
            r"\b(deutschland\w*|oldenburg\w*|schlossgarten|lappan|pferdemarkt|hunte|ammerland|juist|heide|grünau|almtal|almsee|berlin\w*|münchen\w*|hamburg\w*|köln\w*|frankfurt\w*|stuttgart\w*|"
            r"österreich\w*|schweiz\w*|bundesland|rathaus|bürgeramt|anmeldung|behörde\w*|amt|ämter|"
            r"formular\w*|antrag|anträge|ausweis\w*|krankenkasse\w*|versicherung\w*|pfand|kassenbon|"
            r"quittung\w*|bargeld|mietvertrag|kaution|nebenkosten|hausordnung|ruhezeit|rundfunk\w*|"
            r"wohngeld|steuer-id|feiertag\w*|weihnachten|ostern|oktoberfest|karneval|flohmarkt|"
            r"biergarten|späti|einwohner\w*|nachbarschaft|mülltrennung|fahrradweg)\b",
            re.IGNORECASE,
        ), 3.8),
    ],
    "gesellschaft": [
        (re.compile(
            r"\b(politik\w*|staat\w*|regierung\w*|gesetz\w*|recht\w*|gericht\w*|polizei\w*|krieg\w*|"
            r"frieden|freiheit|demokratie|wahl\w*|gesellschaft\w*|kultur\w*|religion\w*|gott|"
            r"kirche\w*|geschichte|zukunft|vergangenheit|gegenwart|zeit\w*|jahr\w*|monat\w*|woche\w*|"
            r"tag|tage|tagen|stunde\w*|minute\w*|sekunde\w*|heute|morgen|gestern|immer|nie|oft|"
            r"manchmal|zahl\w*|nummer\w*|prozent|hundert|tausend|million\w*|idee\w*|gedanke\w*|"
            r"meinung\w*|wahrheit|frage\w*|antwort\w*|problem\w*|lösung\w*|grund|gründe|ursache\w*|"
            r"folge\w*|ziel\w*|plan|pläne|entscheid\w*|möglichkeit\w*|unterschied\w*|beispiel\w*|"
            r"regel\w*|wissen|weiß|wusste|denk\w*|dacht\w*|glaub\w*|versteh\w*|erklär\w*|bedeut\w*|"
            r"wichtig\w*|richtig|falsch|schwierig\w*|einfach|notwendig|sicher|gefahr\w*|schutz|"
            r"system\w*|welt\w*|menschheit|nachricht|veränder\w*|entwickl\w*)\b",
            re.IGNORECASE,
        ), 1.7),
    ],
}

TIE_ORDER = [
    "deutschland",
    "essen",
    "reisen",
    "gesundheit",
    "natur",
    "freizeit",
    "arbeit",
    "alltag",
    "menschen",
    "gesellschaft",
]


def classify_card(card: dict[str, str]) -> str:
    cid = card.get("id", "")
    cat = card.get("category", "")

    # 1. Explicit curated tracks keep their intentional didactic home
    if cid.startswith("g_") or cat.startswith("Gramática"):
        return "grammatik"
    if cid.startswith("a_buro_") or cat.startswith("Trabajo"):
        return "arbeit"
    if cid.startswith("a_alltag_") or "trámites" in cat.lower():
        return "deutschland"
    if cid.startswith(("a_trampas_", "c_")) or cat.startswith("Expresiones") or "Falsos amigos" in cat:
        return "ausdruecke"

    # 2. Match against reconstructed German sentence + target (avoids ES homographs like vino/sal)
    de_full = (card.get("sentence", "") or "").replace("____", card.get("target", "") or "")
    de_blob = f"{de_full} {card.get('target', '')}"

    scores: dict[str, float] = {}
    for topic_id, patterns in DE_RULES.items():
        score = 0.0
        for pat, weight in patterns:
            hits = pat.findall(de_blob)
            if hits:
                # Special disambiguation: German "wein*" verb (weinen/weint) vs noun "Wein"
                if topic_id == "menschen":
                    hits = [h for h in hits if h.lower() != "wein"]
                if not hits:
                    continue
                distinct = len({h.lower() for h in hits})
                score += weight * (1.0 + 0.55 * (distinct - 1))
        if score > 0:
            scores[topic_id] = score

    if not scores:
        # Clean fallback: everyday concrete A1/A2 -> alltag, higher abstract -> gesellschaft
        return "alltag" if card.get("cefr") in ("A1", "A2") else "gesellschaft"

    best_score = max(scores.values())
    winners = [t for t, s in scores.items() if abs(s - best_score) < 1e-6]
    for pref in TIE_ORDER:
        if pref in winners:
            return pref
    return winners[0]


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    from tools.pack_cards import load_cards

    cards = load_cards(root / "docs" / "cards.json")

    counts: Counter[str] = Counter()
    by_topic_cefr: dict[str, Counter[str]] = {}
    by_topic_cards: dict[str, list[dict[str, str]]] = {}

    for c in cards:
        t = classify_card(c)
        counts[t] += 1
        by_topic_cefr.setdefault(t, Counter())[c.get("cefr", "?")] += 1
        by_topic_cards.setdefault(t, []).append(c)

    print(f"Classified {len(cards)} cards across {len(TOPICS)} topics:\n")
    for meta in TOPICS:
        tid = meta["id"]
        cefrs = dict(sorted(by_topic_cefr.get(tid, {}).items()))
        print(f"  {tid:14s} | {meta['title']:24s} | {counts[tid]:4d} | {cefrs}")

    rng = random.Random(42)
    print("\nRandom samples per topic:")
    for meta in TOPICS:
        tid = meta["id"]
        pool = by_topic_cards.get(tid, [])
        picks = rng.sample(pool, min(5, len(pool)))
        print(f"\n[{tid}] {meta['title']} (n={len(pool)}):")
        for c in picks:
            print(f"  ({c['cefr']}) {c['sentence'].replace('____', '[' + c['target'] + ']')}  —  {c['translation']}")


if __name__ == "__main__":
    main()
