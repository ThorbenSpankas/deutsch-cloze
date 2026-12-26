#!/usr/bin/env python3
"""Assign specific bespoke Nano Banana scene illustrations to every Deutsch Cloze card.

Uses 72 concrete visual scenes (img/scene_<key>.webp) prioritized by target-word match,
falling back cleanly to the card's 12 topic illustrations (img/topic_<topic>.webp).
"""

from __future__ import annotations

import re
import sys
from collections import Counter
from pathlib import Path

# 72 concrete visual scenes matched against German sentence + target word
SCENE_SPECS: list[tuple[str, str]] = [
    # Wave 1 — Food, Drink, Travel & City (24)
    ("wasser", r"\b(wasser|mineralwasser|flasche\w*|durst\w*|glas|gläser|trinken|trinkt|trank|getrunken)\b"),
    ("kaffee", r"\b(kaffee\w*|café\w*|espresso|cappuccino|tasse\w*|tee\w*)\b"),
    ("brot", r"\b(brot\w*|brötchen|bäckerei\w*|butter|käse|backen|bäckt|marmelade|honig)\b"),
    ("fruehstueck", r"\b(frühstück\w*|morgens|ei|eier|milch|joghurt|müsli)\b"),
    ("obst", r"\b(apfel|äpfel|obst|banane\w*|orangen\w*|erdbeer\w*|traube\w*|zitrone\w*|gemüse|salat\w*|tomate\w*|kartoffel\w*)\b"),
    ("kochen", r"\b(kochen|kocht|gekocht|küche|kühlschrank|herd|ofen|pfanne|topf|rezept\w*|suppe\w*|nudeln|pasta|reis|salz|pfeffer|zwiebel\w*|fleisch|fisch\w*|huhn|hähnchen)\b"),
    ("restaurant", r"\b(restaurant\w*|kellner\w*|ober|speisekarte|gericht\w*|bestellen|bestellt|abendessen|mittagessen|essen|isst|aß|gegessen|hunger|hungrig|lecker\w*|schmeck\w*)\b"),
    ("kuchen", r"\b(kuchen|torte\w*|schokolade\w*|zucker|süß\w*|speiseeis|eiscreme)\b"),
    ("wein_bier", r"\b(wein|weine|rotwein|weißwein|bier\w*|biergarten|alkohol\w*|prost)\b"),
    ("supermarkt", r"\b(supermarkt|einkauf\w*|kaufen|kauft|gekauft|laden|läden|markt|pfand|kassenbon|quittung)\b"),
    ("zug", r"\b(zug|züge|bahnhof|bahn\w*|gleis\w*|ice|anschlusszug|abfahrt|ankunft|verspät\w*|umsteig\w*|fahrkarte\w*|ticket\w*)\b"),
    ("flugzeug", r"\b(flughafen|flugzeug\w*|flug\w*|flieg\w*|flog\w*|geflogen|abflug|landen|landet|reisepass|koffer\w*|gepäck)\b"),
    ("auto", r"\b(auto\w*|wagen|autobahn|stau|parkplatz|parken|verkehr\w*|ampel|kreuzung|taxi\w*|fahren|fährt|fuhr|gefahren)\b"),
    ("bus_ubahn", r"\b(bus|busse|u-bahn|s-bahn|straßenbahn|haltestelle|nahverkehr|monatskarte)\b"),
    ("fahrrad", r"\b(fahrrad|räder|radweg|fahrradweg|radeln)\b"),
    ("hotel", r"\b(hotel\w*|pension|urlaub\w*|ferien|reise\w*|reisen|reist|rucksack|camping)\b"),
    ("strand", r"\b(strand|meer\w*|ozean|insel\w*|ostsee|nordsee|küste|schiff\w*|boot\w*|hafen|schwimm\w*)\b"),
    ("juist", r"\b(juist|töwerland|fähre\w*|kutsche\w*|pferdekutsche\w*|strandkorb|strandkörbe|düne\w*|deich\w*)\b"),
    ("heide", r"\b(heide\w*|heidehonig|heidschnucke\w*|schaf|schafe|birke\w*|blüht|blühen|sandweg\w*)\b"),
    ("almtal", r"\b(grünau|almtal|almsee|österreich\w*|alpen|bergluft|gipfel)\b"),
    ("almtal_ski", r"\b(ski\w*|piste\w*|skifahren|wintersonne)\b"),
    ("lutzhansa", r"\b(lutzhansa|propeller\w*|headset\w*|flugplatz|lutz)\b"),
    ("oldenburg_essen", r"\b(mettbrötchen|mett|grünkohl|krabbensalat|taco\w*|chili\w*)\b"),
    ("tretboot", r"\b(tretboot\w*|schlossgarten|ruderboot|kanu)\b"),
    ("fidelio_pferde", r"\b(fidelio|famiro|rosi|weide\w*)\b"),
    ("stadt", r"\b(stadt|städte|großstadt|zentrum|straße\w*|brücke\w*|sehenswürdigkeit\w*|tourist\w*|oldenburg\w*|lappan|schlossgarten|berlin\w*|hamburg\w*|münchen\w*|köln\w*|frankfurt\w*)\b"),
    ("karte_weg", r"\b(landkarte|richtung|links|rechts|geradeaus|norden|süden|osten|westen|weg|entfernung|kilometer|verirr\w*)\b"),
    ("ausflug", r"\b(ausflug|wandern|wanderung|berg\w*|alpen|tal|aussicht|gipfel)\b"),
    ("wohnung", r"\b(wohnung\w*|haus|häuser|zuhause|heim|altbau\w*|balkon|miete\w*|mietvertrag|kaution|nebenkosten|umzieh\w*|umzug)\b"),
    ("schluessel", r"\b(schlüssel\w*|tür\w*|haustür|schloss|abschließ\w*|öffne\w*|schließ\w*)\b"),
    ("schlafen", r"\b(bett\w*|schlaf\w*|schläft|schlief|geschlafen|müde|erschöpft|aufwach\w*|aufsteh\w*|traum|träum\w*|nachts|ausruhen)\b"),
    ("moebel", r"\b(tisch\w*|stuhl|stühle|sofa|schrank|regal|lampe\w*|licht\w*|spiegel|fenster\w*|wand|boden|treppe\w*|zimmer\w*|gemütlich)\b"),

    # Wave 2 — Daily Life, People, Work & Study (24)
    ("putzen", r"\b(putz\w*|aufräum\w*|sauber\w*|schmutz\w*|müll\w*|wasch\w*|reparier\w*|kaputt|heizung|strom)\b"),
    ("handy", r"\b(handy\w*|smartphone|telefon\w*|anruf\w*|rief|nachricht\w*|akku|ladegerät|steckdose)\b"),
    ("geschenk", r"\b(geschenk\w*|schenk\w*|paket\w*|post|überrasch\w*|geburtstag\w*|blume\w*)\b"),
    ("uhr_zeit", r"\b(uhr\w*|zeit\w*|stunde\w*|minute\w*|pünktlich|spät|früh|heute|morgen|gestern|woche\w*|monat\w*|jahr\w*|kalender|termin\w*)\b"),
    ("kleidung", r"\b(kleidung|kleid\w*|jacke\w*|mantel|hose\w*|hemd\w*|pullover|schuh\w*|stiefel|hut|hüte|mütze\w*|tasche\w*|anzug|rock|socke\w*|krawatte\w*|brille|anziehen|tragen|trägt)\b"),
    ("garten", r"\b(garten|gärten|pflanze\w*|baum|bäume|blatt|blätter|gras|wiese|gieß\w*)\b"),
    ("familie", r"\b(familie\w*|eltern|mutter|mama|vater|papa|kind\w*|sohn|söhne|tochter|töchter|bruder|brüder|schwester\w*|großeltern|oma|opa|onkel|tante\w*|baby\w*)\b"),
    ("freunde", r"\b(freund\w*|freundin\w*|nachbar\w*|gast|gäste|besuch\w*|einlad\w*|treffen|trifft|traf|zusammen|leute)\b"),
    ("liebe", r"\b(liebe\w*|lieben|liebt|verliebt\w*|verlobt\w*|kuss|küss\w*|herz\w*|partner\w*|ehe\w*|heirat\w*|hochzeit\w*|frau|mann)\b"),
    ("gespraech", r"\b(gespräch\w*|red\w*|sprech\w*|spricht|sprach|erzähl\w*|frag\w*|antwort\w*|erklär\w*|wiederhol\w*|diskutier\w*|meinung\w*)\b"),
    ("freude", r"\b(glück\w*|froh|freu\w*|lach\w*|lächel\w*|stolz|zufrieden|danke\w*|hoff\w*|super|toll|wunderbar)\b"),
    ("trauer_stress", r"\b(traurig\w*|weinen|weint|weinte|angst|fürcht\w*|wut|wütend|ärger\w*|sorg\w*|stress\w*|problem\w*|fehler\w*|streit\w*|vermiss\w*|einsam\w*|entschuldig\w*)\b"),
    ("party", r"\b(party\w*|feier\w*|fest\w*|tanz\w*|wochenende|weihnachten|ostern|oktoberfest|karneval)\b"),
    ("helfen", r"\b(helfen|hilft|half|hilfe|unterstütz\w*|vertrau\w*|zusammenarbeit\w*|team\w*)\b"),
    ("buero", r"\b(büro\w*|arbeit\w*|beruf\w*|job\w*|firma|unternehmen|chef\w*|kolleg\w*|mitarbeiter\w*|besprechung\w*|meeting\w*|projekt\w*|vertrag|frist)\b"),
    ("email_brief", r"\b(e-mail\w*|mail\w*|brief\w*|schreib\w*|schrieb|geschrieben|bericht\w*|dokument\w*|protokoll|unterschrift\w*|anhang|betreff|papier|stift)\b"),
    ("laptop", r"\b(laptop|computer\w*|bildschirm|internet|software|programm\w*|app\w*|druck\w*|daten|technik|digital\w*)\b"),
    ("geld", r"\b(geld|euro|cent|preis\w*|kosten|bezahl\w*|zahl\w*|bargeld|karte|bank\w*|konto|gehalt|lohn|verdien\w*|sparen|ausgeben|teuer|billig|rechnung\w*)\b"),
    ("schule", r"\b(schule\w*|schüler\w*|lehrer\w*|klasse\w*|unterricht\w*|kurs\w*|prüfung\w*|test\w*|note\w*|hausaufgab\w*)\b"),
    ("uni_lernen", r"\b(universität\w*|uni|studium|studier\w*|student\w*|professor\w*|lernen|lernt|gelernt|sprache\w*|deutsch\w*|spanisch\w*|englisch\w*|wort|wörter|satz|sätze|grammatik|vokabel\w*|übersetz\w*)\b"),
    ("buecher", r"\b(buch|bücher\w*|roman\w*|lesen|liest|las|gelesen|bibliothek\w*|buchladen|buchläden|zeitung\w*|zeitschrift\w*|artikel|geschichte\w*|gedicht\w*)\b"),
    ("buergeramt", r"\b(rathaus|bürgeramt|anmeldung|behörde\w*|amt|ämter|formular\w*|antrag|ausweis\w*|steuer\w*|versicherung\w*)\b"),
    ("arzt", r"\b(arzt|ärztin|ärzte|krank\w*|krankenhaus|klinik\w*|schmerz\w*|kopfschmerz\w*|fieber|erkält\w*|husten|grippe|krebs\w*|ansteck\w*|abnehm\w*|abgenommen|unfall|verletz\w*|gesund\w*)\b"),
    ("apotheke", r"\b(apotheke\w*|medizin\w*|medikament\w*|tablette\w*|krankenkasse|impf\w*|allergi\w*)\b"),

    # Wave 3 — Health, Culture, Nature, Animals & Core Everyday Actions (24)
    ("sport", r"\b(sport\w*|trainier\w*|training|joggen|fitness\w*|yoga|fußball|tennis|ball|bälle|laufen|läuft|rennen|muskel\w*)\b"),
    ("koerper", r"\b(körper\w*|kopf|gesicht\w*|auge\w*|ohr\w*|nase|mund|zahn|zähne|hals|rücken|bauch|blut|haut|hand|hände|finger|arm|arme|bein\w*|fuß|füße|haar\w*|puls|atmen)\b"),
    ("bad", r"\b(bad|badezimmer|duschen|duscht|baden|badet|waschen|wäscht|seife|handtuch)\b"),
    ("spaziergang", r"\b(spazier\w*|park|draußen|frische\w*|luft|ruhe|entspann\w*)\b"),
    ("kino", r"\b(kino\w*|film\w*|theater\w*|bühne|fernseh\w*|fernsehen|video\w*|serie\w*)\b"),
    ("musik", r"\b(musik\w*|konzert\w*|lied\w*|song\w*|sing\w*|sang\w*|gesungen|gitarre\w*|klavier\w*|instrument\w*|radio|podcast\w*)\b"),
    ("kunst_foto", r"\b(kunst\w*|künstler\w*|bild\w*|gemälde|malen|malt|zeichn\w*|foto\w*|kamera\w*|museum|museen|ausstellung\w*)\b"),
    ("spiel", r"\b(spiel\w*|schach|hobby\w*|freizeit|gewinn\w*|verlier\w*)\b"),
    ("cafe_dialog", r"\b(wie bitte|tut mir leid|kein problem|vielen dank|gern geschehen|alles klar|bis bald|bis gleich|schönes wochenende|guten appetit)\b"),
    ("ideen", r"\b(idee\w*|gedanke\w*|denken|denkt|dachte|wissen|weiß|glaub\w*|versteh\w*|entscheid\w*|plan|pläne|lösung\w*|möglichkeit\w*|unterschied\w*|wahrheit)\b"),
    ("regen", r"\b(regen\w*|regne\w*|regenschirm|gewitter|blitz|donner|wolke\w*|wolkig|nebel\w*|sturm|stürm\w*|wind\w*|nass)\b"),
    ("schnee", r"\b(schnee\w*|schnei\w*|winter|kalt|kälte|eis|frier\w*|frost)\b"),
    ("sonne", r"\b(sonne\w*|sonnig\w*|sommer|warm|wärme|heiß|hitze|frühling|herbst|wetter\w*|klima\w*|himmel)\b"),
    ("wald", r"\b(wald|wälder|natur\w*|fluss|flüsse|see|seen|wasserfall|umwelt\w*|nachhaltig\w*|welt|erde)\b"),
    ("hund", r"\b(hund\w*|bellen|gassi)\b"),
    ("katze", r"\b(katze\w*|kater)\b"),
    ("tiere", r"\b(tier\w*|vogel|vögel|pferd\w*|kuh|kühe|schwein\w*|schaf\w*|maus|mäuse|löwe\w*|bär\w*|wolf|wölfe|fuchs|schlange\w*|biene\w*|schmetterling\w*|zoo)\b"),
    ("nacht_sterne", r"\b(nacht|nächte|stern\w*|mond|dunkel\w*|feuer|kerze\w*|abend\w*)\b"),
    ("politik_recht", r"\b(politik\w*|staat\w*|regierung\w*|gesetz\w*|recht\w*|polizei\w*|verhaft\w*|gefängnis|gericht|krieg\w*|frieden|freiheit|gefahr\w*|wahl\w*|gesellschaft\w*|kirche|gott)\b"),
    ("zahlen_logik", r"\b(eins|zwei|drei|vier|fünf|sechs|sieben|acht|neun|zehn|zwölf|hundert|tausend|prozent|zahl\w*|nummer\w*|rechnen|hälfte|doppelt)\b"),
    ("suchen_weg", r"\b(suchen|sucht|finden|findet|fand|gefunden|vergessen|vergisst|vergaß|verloren|erinner\w*|geheimnis\w*|spuren)\b"),
    ("warten_bank", r"\b(warten|wartet|wartete|bleiben|bleibe|bleibt|blieb|kommen|komme|kommt|kam|gehen|gehe|gehst|geht|ging|langsam\w*|schnell\w*|sofort|später|bald)\b"),
    ("hoeren_sehen", r"\b(\w*hören|\w*hört|\w*hörte|\w*sehen|\w*sieht|sah|gesehen|\w*schauen|blick\w*|stimme\w*|geräusch\w*|laut|leise|still\w*|farb\w*|rot|blau|grün|gelb|schwarz|weiß)\b"),
    ("erfolg_ziel", r"\b(erfolg\w*|ziel\w*|schaffen|schafft|versuch\w*|zukunft|ändern|änder\w*|verbesser\w*|wachs\w*|stark|mut|kraft|neu\w*|alt\w*|älter\w*|groß\w*|größ\w*|klein\w*|wichtig\w*)\b"),
]

COMPILED_SCENES: list[tuple[str, re.Pattern[str]]] = [
    (key, re.compile(pat, re.IGNORECASE)) for key, pat in SCENE_SPECS
]


def assign_card_image(card: dict[str, str]) -> str:
    """Return relative WebP path (`img/scene_<k>.webp` or fallback `img/topic_<t>.webp`)."""
    target = card.get("target", "") or ""
    sentence = card.get("sentence", "") or ""
    de_full = sentence.replace("____", target)

    best_key: str | None = None
    best_score = 0.0

    for idx, (key, pat) in enumerate(COMPILED_SCENES):
        hits = pat.findall(de_full)
        if not hits:
            continue
        distinct = len({h.lower() for h in hits})
        # Strong bonus when the missing target word itself directly triggers the visual motif!
        target_bonus = 4.0 if pat.search(target) else 0.0
        # Slight preference for concrete earlier buckets over generic action buckets (last 6)
        specificity = 0.0 if idx >= 66 else 1.2
        score = target_bonus + specificity + distinct
        if score > best_score:
            best_score = score
            best_key = key

    if best_key:
        return f"img/scene_{best_key}.webp"
    topic = card.get("topic") or "alltag"
    return f"img/topic_{topic}.webp"


def main() -> None:
    root = Path(__file__).resolve().parent.parent
    if str(root) not in sys.path:
        sys.path.insert(0, str(root))
    from tools.pack_cards import load_cards

    cards = load_cards(root / "docs" / "cards.json")
    counts: Counter[str] = Counter()
    scene_hits = 0
    core_hits = 0
    core_total = 0

    for c in cards:
        img = assign_card_image(c)
        counts[img] += 1
        is_scene = img.startswith("img/scene_")
        if is_scene:
            scene_hits += 1
        if not c["id"].startswith("t_"):
            core_total += 1
            if is_scene:
                core_hits += 1

    print(f"Total images in pool: {len(SCENE_SPECS)} scenes + 12 topics = {len(SCENE_SPECS) + 12}")
    print(f"Direct scene hits: {scene_hits}/{len(cards)} ({scene_hits / len(cards) * 100:.1f}%)")
    print(f"Core 667 direct scene hits: {core_hits}/{core_total} ({core_hits / core_total * 100:.1f}%)")
    print(f"Distinct images actually used: {len(counts)}")
    unused = [f"img/scene_{k}.webp" for k, _ in SCENE_SPECS if counts[f"img/scene_{k}.webp"] == 0]
    print(f"Unused scenes: {unused}")
    print("Top 15:", counts.most_common(15))
    print("Bottom 15:", counts.most_common()[-15:])


if __name__ == "__main__":
    main()
