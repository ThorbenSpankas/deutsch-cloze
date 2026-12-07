"""Original Spanisch -> Deutsch Grammar Curriculum (Track G, 12 DAG Nodes)."""

from __future__ import annotations


def _make(prefix: str, category: str, specs: list[tuple[str, str, str, str, str, str]]) -> list[dict]:
    return [
        {
            "slug": f"{prefix}_{idx:03d}",
            "category": category,
            "cefr": cefr,
            "target": target,
            "sentence": sentence,
            "hint": hint,
            "translation": translation,
            "prompt_goal": goal,
        }
        for idx, (cefr, target, sentence, hint, translation, goal) in enumerate(specs, start=1)
    ]


# 1. g_sein (18)
G_SEIN = _make(
    "g_sein",
    "Gramática · sein, haben y preguntas",
    [
        ("A1", "bin", "Hallo, ich ____ Carlos und komme aus Madrid.", "ser/estar (1.ª sg., presente)", "Hola, soy Carlos y vengo de Madrid.", "sein 1. Sg."),
        ("A1", "bist", "Woher kommst du und wie alt ____ du?", "ser/estar (2.ª sg., presente)", "¿De dónde eres y cuántos años tienes?", "sein 2. Sg."),
        ("A1", "ist", "Berlin ____ eine sehr lebendige Stadt mit viel Kultur.", "ser/estar (3.ª sg., presente)", "Berlín es una ciudad muy viva con mucha cultura.", "sein 3.ª sg."),
        ("A1", "sind", "Wir ____ heute leider etwas spät dran.", "ser/estar (1.ª pl., presente)", "Hoy lamentablemente llegamos un poco tarde.", "sein 1.ª pl."),
        ("A1", "Seid", "____ ihr morgen Abend auch bei der Feier dabei?", "ser/estar (2.ª pl., pregunta)", "¿Estáis vosotros también mañana por la noche en la fiesta?", "sein 2.ª pl."),
        ("A1", "sind", "Meine Eltern ____ im Sommer oft an der Ostsee.", "ser/estar (3.ª pl., presente)", "Mis padres están en verano a menudo en el mar Báltico.", "sein 3.ª pl."),
        ("A1", "habe", "Ich ____ heute Nachmittag um drei einen Arzttermin.", "tener (1.ª sg., presente)", "Esta tarde a las tres tengo cita con el médico.", "haben 1.ª sg."),
        ("A1", "hast", "Wie viel Zeit ____ du vor dem Abflug noch?", "tener (2.ª sg., presente)", "¿Cuánto tiempo tienes todavía antes del vuelo?", "haben 2.ª sg."),
        ("A1", "hat", "Meine Schwester ____ eine kleine Wohnung im Zentrum.", "tener (3.ª sg., presente)", "Mi hermana tiene un piso pequeño en el centro.", "haben 3.ª sg."),
        ("A1", "haben", "Wir ____ am Freitag endlich ein langes Wochenende.", "tener (1.ª pl., presente)", "El viernes tenemos por fin un fin de semana largo.", "haben 1.ª pl."),
        ("A1", "Wer", "____ organisiert eigentlich das Treffen am Donnerstag?", "pronombre interrogativo («¿Quién?»)", "¿Quién organiza realmente la reunión del jueves?", "W-Frage Wer"),
        ("A1", "Was", "____ möchtest du zum Frühstück trinken?", "pronombre interrogativo («¿Qué?»)", "¿Qué te gustaría beber para desayunar?", "W-Frage Was"),
        ("A1", "Wo", "____ liegt hier die nächste U-Bahn-Station?", "pronombre interrogativo («¿Dónde?»)", "¿Dónde está aquí la estación de metro más cercana?", "W-Frage Wo"),
        ("A1", "Wohin", "____ fährst du nächsten Monat in den Urlaub?", "dirección / destino («¿Adónde?»)", "¿Adónde vas de vacaciones el mes que viene?", "Wohin (dirección)"),
        ("A1", "Woher", "____ weißt du das alles schon so genau?", "origen («¿De dónde?»)", "¿De dónde sabes todo eso ya tan exactamente?", "Woher (origen)"),
        ("A1", "Wann", "____ beginnt genau der Deutschkurs am Montag?", "pronombre interrogativo («¿Cuándo?»)", "¿Cuándo empieza exactamente el curso de alemán el lunes?", "W-Frage Wann"),
        ("A1", "Warum", "____ bleibst du heute Abend nicht noch eine Stunde hier?", "pronombre interrogativo («¿Por qué?»)", "¿Por qué no te quedas esta noche una hora más aquí?", "W-Frage Warum"),
        ("A1", "Wie viel", "____ kostet eine Monatskarte für den Nahverkehr?", "cantidad singular («¿Cuánto?»)", "¿Cuánto cuesta un abono mensual para el transporte público?", "Wie viel"),
    ],
)

# 2. g_pres (18)
G_PRES = _make(
    "g_pres",
    "Gramática · Verbos en presente",
    [
        ("A1", "wohne", "Ich ____ seit sechs Monaten in der Nähe vom Park.", "vivir / residir (1.ª sg.)", "Vivo desde hace seis meses cerca del parque.", "wohnen presente"),
        ("A1", "arbeitest", "Seit wann ____ du bei dieser internationalen Firma?", "trabajar (2.ª sg.)", "¿Desde cuándo trabajas en esta empresa internacional?", "regelmäßiges Verb + t-Stamm"),
        ("A1", "spricht", "Meine Kollegin ____ fließend Spanisch und Deutsch.", "hablar (3.ª sg., e→i)", "Mi compañera habla español y alemán con fluidez.", "Stammvokalwechsel e→i"),
        ("A1", "liest", "Abends ____ er meistens noch ein paar Seiten im Bett.", "leer (3.ª sg., e→ie)", "Por las noches suele leer un par de páginas en la cama.", "Stammvokalwechsel e→ie"),
        ("A1", "fährst", "Mit welchem Zug ____ du morgen früh nach Hamburg?", "ir en vehículo (2.ª sg., a→ä)", "¿En qué tren vas mañana por la mañana a Hamburgo?", "Stammvokalwechsel a→ä"),
        ("A1", "schläft", "Nach dem langen Flug ____ das Kind tief und fest.", "dormir (3.ª sg., a→ä)", "Después del vuelo largo el niño duerme profundamente.", "schlafen a→ä"),
        ("A1", "gibst", "Warum ____ du mir nicht einfach kurz Bescheid?", "dar (2.ª sg., e→i)", "¿Por qué no me avisas simplemente brevemente?", "geben e→i"),
        ("A1", "nimmt", "Bei Regen ____ fast jeder im Büro die Straßenbahn.", "tomar / coger (3.ª sg., irregular)", "Cuando llueve casi todo el mundo en la oficina coge el tranvía.", "nehmen → nimmt"),
        ("A1", "sieht", "Von unserem Balkon ____ man bei klarem Wetter die Berge.", "ver (3.ª sg., e→ie)", "Desde nuestro balcón se ven las montañas cuando hace buen tiempo.", "sehen e→ie"),
        ("A1", "weiß", "Ich ____ leider nicht, wann der letzte Bus abfährt.", "saber (1.ª sg., irregular)", "Lamentablemente no sé cuándo sale el último autobús.", "wissen 1. Sg."),
        ("A2", "kennt", "Mein Bruder ____ dieses kleine Café schon seit Jahren.", "conocer persona/lugar (3.ª sg.)", "Mi hermano conoce esta pequeña cafetería desde hace años.", "kennen vs wissen"),
        ("A1", "trifft", "Am Samstag ____ sie sich mit alten Freunden zum Essen.", "quedar / encontrarse (3.ª sg., e→i)", "El sábado queda con viejos amigos para comer.", "treffen e→i"),
        ("A1", "hilft", "Eine kurze Pause ____ mir oft, wieder klar zu denken.", "ayudar (3.ª sg., e→i)", "Una pausa breve me ayuda a menudo a volver a pensar con claridad.", "helfen e→i"),
        ("A1", "läuft", "Das neue Projekt ____ bisher besser als erwartet.", "funcionar / ir / correr (3.ª sg., au→äu)", "El nuevo proyecto va de momento mejor de lo esperado.", "laufen au→äu"),
        ("A2", "vergessen", "Wir ____ manchmal, die Haustür zweimal abzuschließen.", "olvidar (1.ª pl.)", "A veces olvidamos cerrar la puerta de casa con dos vueltas.", "verbos regulares 1. pl."),
        ("A2", "wird", "Im November ____ es hier schon um fünf Uhr dunkel.", "hacerse / volverse (3.ª sg., werden)", "En noviembre aquí ya oscurece a las cinco.", "werden 3. Sg."),
        ("A2", "heiße", "Entschuldigung, ich ____ Jonas und habe eine Frage zur Rechnung.", "llamarse (1.ª sg.)", "Disculpe, me llamo Jonas y tengo una pregunta sobre la factura.", "heißen con ß"),
        ("A2", "wartet", "Mein Freund ____ schon seit zehn Minuten vor dem Kino.", "esperar (3.ª sg., raíz en -t)", "Mi amigo lleva ya diez minutos esperando delante del cine.", "Endung -et bei t/d-Stamm"),
    ],
)

# 3. g_art (18)
G_ART = _make(
    "g_art",
    "Gramática · Artículos, género y negación",
    [
        ("A1", "der", "____ Bahnhof ist nur fünf Minuten zu Fuß von hier.", "artículo definido masc. nominativo", "La estación de tren está a solo cinco minutos a pie de aquí.", "der Bahnhof"),
        ("A1", "die", "____ Rechnung liegt schon seit gestern auf deinem Tisch.", "artículo definido fem. nominativo", "La factura está ya desde ayer encima de tu mesa.", "sustantivo -ung = die"),
        ("A1", "das", "____ Wetter soll am Wochenende endlich sonnig werden.", "artículo definido neutro nominativo", "El tiempo por fin va a estar soleado el fin de semana.", "das Wetter"),
        ("A1", "einen", "Ich brauche dringend ____ neuen Rucksack für meine Reisen.", "artículo indefinido masc. acusativo", "Necesito urgentemente una mochila nueva para mis viajes.", "brauchen + Akkusativ"),
        ("A1", "eine", "Hast du ____ gute Idee für unser Abendessen heute?", "artículo indefinido fem. acusativo", "¿Tienes una buena idea para nuestra cena de hoy?", "eine gute Idee"),
        ("A1", "ein", "Wir suchen ____ ruhiges Zimmer mit großem Schreibtisch.", "artículo indefinido neutro acusativo", "Buscamos una habitación tranquila con un escritorio grande.", "neutro Akkusativ = ein"),
        ("A1", "keine", "Tut mir leid, heute habe ich leider ____ Zeit für ein Gespräch.", "negación de sustantivo fem. («ninguna/no tengo»)", "Lo siento, hoy lamentablemente no tengo tiempo para hablar.", "kein vs nicht"),
        ("A1", "keinen", "Ich trinke abends ____ Kaffee mehr, sonst schlafe ich schlecht.", "negación masc. acusativo («ningún»)", "Por la noche ya no tomo café, si no duermo mal.", "keinen Kaffee"),
        ("A1", "nicht", "Das stimmt leider ____; der Zug fährt vom Gleis vier.", "negación de verbo/frase («no»)", "Eso lamentablemente no es cierto; el tren sale de la vía cuatro.", "posición de nicht"),
        ("A2", "den", "Kannst du bitte ____ Laptop heute Abend mitbringen?", "artículo definido masc. acusativo", "¿Puedes traer por favor el portátil esta tarde?", "mask. Akkusativ den"),
        ("A2", "dem", "Nach ____ Unterricht gehen wir oft noch zusammen essen.", "artículo definido masc./neutro dativo", "Después de la clase vamos a menudo juntos a comer.", "nach + Dativ"),
        ("A2", "der", "Mit ____ U-Bahn bist du doppelt so schnell in der Stadt.", "artículo definido fem. dativo (die → ...)", "Con el metro llegas el doble de rápido al centro.", "mit + die → der"),
        ("A2", "einer", "Wir treffen uns in ____ kleinen Bäckerei an der Ecke.", "artículo indefinido fem. dativo", "Quedamos en una pequeña panadería en la esquina.", "in + fem. Dativ einer"),
        ("A2", "einem", "Er wohnt mit ____ guten Freund in einer Altbauwohnung.", "artículo indefinido masc. dativo", "Él vive con un buen amigo en un piso antiguo.", "mit + masc. Dativ einem"),
        ("A2", "den", "Ich habe mit ____ Kollegen aus Berlin schon telefoniert.", "artículo definido dativo plural", "Ya he hablado por teléfono con los compañeros de Berlín.", "Dativ Plural den + -n"),
        ("A2", "meine", "Kannst du kurz auf ____ Tasche aufpassen?", "posesivo fem. acusativo («mi»)", "¿Puedes vigilar un momento mi bolso?", "Possessivartikel meine"),
        ("A2", "unserem", "In ____ Büro gibt es immer frisches Obst in der Küche.", "posesivo neutro dativo («nuestro»)", "En nuestra oficina siempre hay fruta fresca en la cocina.", "Possessiv dativ unserem"),
        ("B1", "welches", "____ Datum passt dir für das nächste Gespräch am besten?", "interrogativo neutro («¿Qué/Cuál...?»)", "¿Qué fecha te viene mejor para la próxima conversación?", "welches Datum"),
    ],
)

# 4. g_modal (16)
G_MODAL = _make(
    "g_modal",
    "Gramática · Verbos modales y Satzklammer",
    [
        ("A1", "kann", "Heute ____ ich dir beim Umzug leider nicht helfen.", "poder (1.ª sg., modal)", "Hoy lamentablemente no puedo ayudarte con la mudanza.", "können 1. Sg."),
        ("A1", "muss", "Ich ____ bis morgen früh diesen Bericht fertig schreiben.", "tener que / deber (1.ª sg., modal)", "Tengo que terminar de escribir este informe para mañana por la mañana.", "müssen 1. Sg."),
        ("A1", "will", "Nächstes Jahr ____ meine Freundin einen Sprachkurs machen.", "querer (3.ª sg., modal)", "El año que viene mi novia quiere hacer un curso de idiomas.", "wollen 3. Sg."),
        ("A1", "möchte", "Ich ____ bitte ein Glas stilles Wasser ohne Eis.", "quisiera / me gustaría (1.ª sg., cortés)", "Quisiera por favor un vaso de agua sin gas y sin hielo.", "möchten para pedir"),
        ("A1", "darf", "Hier in der Bibliothek ____ man nicht laut telefonieren.", "tener permiso / poder (3.ª sg., modal)", "Aquí en la biblioteca no se puede hablar alto por teléfono.", "dürfen = permiso"),
        ("A2", "soll", "Der Arzt sagt, ich ____ jeden Tag zwei Liter Wasser trinken.", "deber por recomendación (1.ª sg., modal)", "El médico dice que debo beber dos litros de agua cada día.", "sollen = consejo"),
        ("A2", "müssen", "Am Flughafen ____ alle Reisenden früh durch die Kontrolle.", "tener que (3.ª pl.)", "En el aeropuerto todos los viajeros tienen que pasar temprano por el control.", "müssen plural"),
        ("A2", "könnt", "Ihr ____ die Jacken einfach hier im Flur aufhängen.", "poder (2.ª pl.)", "Podéis colgar las chaquetas simplemente aquí en el pasillo.", "können 2. Pl."),
        ("A2", "gehen", "Wollen wir nach der Arbeit noch kurz spazieren ____?", "infinitivo al final del Satzklammer («ir»)", "¿Queremos dar todavía un paseo corto después del trabajo?", "Satzklammer infinitivo al final"),
        ("A2", "mitbringen", "Darf ich zur Party am Samstag noch einen Freund ____?", "infinitivo al final («traer consigo»)", "¿Puedo llevar todavía a un amigo a la fiesta del sábado?", "Satzklammer modal"),
        ("A2", "nicht", "Du musst das Dokument heute Abend ____ mehr drucken.", "negación antes de mehr / cierre", "Esta noche ya no tienes que imprimir el documento.", "nicht mehr"),
        ("A2", "kannst", "Du ____ mir ruhig Bescheid sagen, wenn es zu schnell ist.", "poder (2.ª sg.)", "Puedes avisarme tranquilamente si va demasiado rápido.", "können 2. Sg."),
        ("B1", "solltest", "Bei diesem Regen ____ du unbedingt einen Schirm mitnehmen.", "deberías (consejo, Konj. II de sollen)", "Con esta lluvia deberías llevarte sin falta un paraguas.", "solltest consejo"),
        ("B1", "konnte", "Wegen der Verspätung ____ ich den Anschlusszug nicht erreichen.", "pude (Präteritum de können, 1.ª sg.)", "Por el retraso no pude coger el tren de enlace.", "Präteritum von Modalverben"),
        ("B1", "musste", "Gestern ____ mein Kollege plötzlich länger im Büro bleiben.", "tuvo que (Präteritum de müssen, 3.ª sg.)", "Ayer mi compañero tuvo que quedarse de repente más tiempo en la oficina.", "musste Präteritum"),
        ("B1", "wollte", "Eigentlich ____ ich heute joggen, aber es regnet zu stark.", "quería (Präteritum de wollen, 1.ª sg.)", "En realidad quería salir a correr hoy, pero llueve demasiado.", "wollte Präteritum"),
    ],
)

# 5. g_trenn (16)
G_TRENN = _make(
    "g_trenn",
    "Gramática · Verbos separables",
    [
        ("A1", "auf", "Ich stehe unter der Woche meistens um sieben Uhr ____.", "prefijo separable de aufstehen («levantarse»)", "Entre semana suelo levantarme a las siete.", "aufstehen trennbar"),
        ("A1", "ein", "Samstags kaufen wir immer auf dem Wochenmarkt ____.", "prefijo separable de einkaufen («hacer la compra»)", "Los sábados hacemos siempre la compra en el mercadillo semanal.", "einkaufen trennbar"),
        ("A1", "an", "Wann fängt das Konzert heute Abend genau ____?", "prefijo separable de anfangen («empezar»)", "¿Cuándo empieza exactamente el concierto esta noche?", "anfangen trennbar"),
        ("A2", "zurück", "Ich rufe dich gleich in zehn Minuten ____.", "prefijo separable de zurückrufen («devolver la llamada»)", "Te devuelvo la llamada enseguida en diez minutos.", "zurückrufen trennbar"),
        ("A2", "ab", "Unser Zug fährt um neun Uhr zwanzig vom Bahnsteig zwei ____.", "prefijo separable de abfahren («salir/partir»)", "Nuestro tren sale a las nueve y veinte del andén dos.", "abfahren trennbar"),
        ("A2", "aus", "Wir steigen an der nächsten Haltestelle ____.", "prefijo separable de aussteigen («bajarse del transporte»)", "Nos bajamos en la próxima parada.", "aussteigen trennbar"),
        ("A2", "um", "Am Hauptbahnhof steigt man einmal in die S-Bahn ____.", "prefijo separable de umsteigen («hacer transbordo»)", "En la estación central se hace transbordo una vez al tren de cercanías.", "umsteigen trennbar"),
        ("A2", "mit", "Kommst du nach dem Kurs noch ins Café ____?", "prefijo separable de mitkommen («venir con alguien»)", "¿Vienes también al café después de la clase?", "mitkommen trennbar"),
        ("A2", "vor", "Ich bereite heute Nachmittag die Präsentation für morgen ____.", "prefijo separable de vorbereiten («preparar»)", "Esta tarde preparo la presentación para mañana.", "vorbereiten trennbar"),
        ("A2", "auf", "Mach bitte das Fenster ____, hier drinnen ist die Luft stickig.", "prefijo separable de aufmachen («abrir»)", "Abre la ventana por favor, aquí dentro el aire está cargado.", "aufmachen trennbar"),
        ("A2", "an", "Bei kaltem Wind ziehe ich mir lieber einen warmen Mantel ____.", "prefijo separable de anziehen («ponerse ropa»)", "Cuando hace viento frío prefiero ponerme un abrigo abrigado.", "sich anziehen"),
        ("B1", "statt", "Das Meeting findet wegen der Messe erst am Freitag ____.", "prefijo separable de stattfinden («tener lugar»)", "La reunión tiene lugar por la feria recién el viernes.", "stattfinden trennbar"),
        ("B1", "auf", "Es tut mir wirklich leid, ich passe beim nächsten Mal besser ____.", "prefijo separable de aufpassen («prestar atención»)", "Lo siento de verdad, la próxima vez prestaré más atención.", "aufpassen trennbar"),
        ("A2", "ein", "Zum Geburtstag lädt Anna alle ihre engen Freunde zum Essen ____.", "prefijo separable de einladen («invitar»)", "Para su cumpleaños Anna invita a todos sus amigos cercanos a comer.", "einladen trennbar"),
        ("B1", "nach", "Ich schaue sofort in meinen Notizen ____, was wir vereinbart haben.", "prefijo separable de nachschauen («comprobar/mirar»)", "Miro enseguida en mis notas qué habíamos acordado.", "nachschauen trennbar"),
        ("B1", "fest", "Bei diesem Experiment stellen wir einen klaren Unterschied ____.", "prefijo separable de feststellen («constatar/notar»)", "En este experimento constatamos una diferencia clara.", "feststellen trennbar"),
    ],
)

# 6. g_akk_dat (20)
G_AKK_DAT = _make(
    "g_akk_dat",
    "Gramática · Acusativo, dativo y pronombres",
    [
        ("A2", "mich", "Kannst du ____ morgen früh kurz am Bahnhof abholen?", "pronombre personal acusativo («me / a mí»)", "¿Puedes recogerme brevemente mañana por la mañana en la estación?", "Akkusativ mich"),
        ("A2", "mir", "Kannst du ____ bitte die Datei noch einmal schicken?", "pronombre personal dativo («me / a mí»)", "¿Puedes enviarme por favor el archivo otra vez?", "Dativ mir"),
        ("A2", "ihm", "Ich habe ____ gestern schon zum Geburtstag gratuliert.", "pronombre dativo masc. («a él»)", "Ya le felicité ayer por su cumpleaños.", "gratulieren + Dativ"),
        ("A2", "ihr", "Die Tasche gehört meiner Chefin, ich gebe sie ____ sofort.", "pronombre dativo fem. («a ella»)", "El bolso pertenece a mi jefa, se lo doy enseguida.", "Dativ fem. ihr"),
        ("A2", "Ihnen", "Guten Tag, Herr Weber, wie kann ich ____ heute helfen?", "pronombre dativo formal («a usted»)", "Buenos días, señor Weber, ¿en qué puedo ayudarle hoy?", "helfen + Dativ formal"),
        ("A2", "mir", "Der neue Pullover gefällt ____ wirklich sehr gut.", "pronombre dativo («me gusta» con gefallen)", "El jersey nuevo me gusta muchísimo.", "gefallen + Dativ"),
        ("A2", "mir", "Seit gestern tut ____ leider der linke Fuß beim Gehen weh.", "dativo en construcción corporal («me duele»)", "Desde ayer lamentablemente me duele el pie izquierdo al caminar.", "weh tun + Dativ"),
        ("A2", "dir", "Wie geht es ____ nach der langen Reise aus Spanien?", "dativo en saludo («te / a ti»)", "¿Cómo te va después del largo viaje desde España?", "wie geht es + Dativ"),
        ("A2", "uns", "Der Kellner bringt ____ gleich die Speisekarte.", "pronombre dativo plural («nos»)", "El camarero nos trae enseguida la carta.", "bringen + Dativ uns"),
        ("B1", "sie", "Wo ist meine Brille? Ich finde ____ gerade nirgendwo.", "pronombre acusativo fem. («la»)", "¿Dónde están mis gafas? Ahora mismo no las encuentro por ninguna parte.", "die Brille (Sg.) → sie"),
        ("B1", "ihn", "Den Schlüssel habe ich gesehen, ich lege ____ auf die Kommode.", "pronombre acusativo masc. («lo»)", "He visto la llave, la dejo encima de la cómoda.", "der Schlüssel → ihn"),
        ("B1", "es", "Das Buch ist spannend; ich lese ____ jeden Abend im Zug.", "pronombre acusativo neutro («lo»)", "El libro es emocionante; lo leo todas las tardes en el tren.", "das Buch → es"),
        ("B1", "es mir", "Erklären Sie ____ bitte noch einmal in einfachen Worten.", "doble pronombre: objeto directo + indirecto («me lo»)", "Explíquemelo por favor una vez más con palabras sencillas.", "Orden Akk + Dat mit Pronomen"),
        ("B1", "sie dir", "Ich brauche die Notizen selbst, aber später leihe ich ____.", "doble pronombre plural («te las»)", "Necesito las notas yo mismo, pero luego te las presto.", "Pronomen-Stellung sie dir"),
        ("B1", "sich", "Vor dem Gespräch bereitet er ____ mit ein paar Notizen vor.", "pronombre reflexivo 3.ª pers.", "Antes de la entrevista se prepara con unas cuantas notas.", "Reflexivpronomen sich"),
        ("B1", "mir", "Ich merke ____ neue Ausdrücke am besten in ganzen Sätzen.", "pronombre reflexivo dativo (sich merken)", "Las expresiones nuevas las recuerdo mejor en frases completas.", "sich etwas (Dat.) merken"),
        ("B1", "dich", "Beeil ____ bitte, sonst verpassen wir die S-Bahn!", "imperativo reflexivo 2.ª sg.", "¡Date prisa por favor, si no perdemos el tren de cercanías!", "sich beeilen (Akkusativ)"),
        ("B1", "euch", "Ihr könnt ____ hier auf die Bank setzen und kurz warten.", "pronombre reflexivo 2.ª pl.", "Podéis sentaros aquí en el banco y esperar un momento.", "sich setzen (2. Pl.)"),
        ("B1", "einen", "Haben Sie heute vielleicht ____ kleinen Moment Zeit für mich?", "masculino acusativo («un»)", "¿Tiene hoy quizá un pequeño momento para mí?", "Zeit haben / für + Akkusativ"),
        ("B1", "seinem", "Der Schüler dankt ____ Lehrer für die geduldige Erklärung.", "masculino dativo con danken («a su»)", "El alumno da las gracias a su profesor por la explicación paciente.", "danken + Dativ"),
    ],
)

# 7. g_perf (20)
G_PERF = _make(
    "g_perf",
    "Gramática · Perfekt (haben vs. sein)",
    [
        ("A2", "gemacht", "Was hast du am Wochenende Schönes ____?", "participio II de machen", "¿Qué hiciste de bueno el fin de semana?", "regelmäßiges Partizip II ge-...-t"),
        ("A2", "gesprochen", "Wir haben heute Morgen schon lange mit der Kundin ____.", "participio II de sprechen (irregular)", "Esta mañana ya hemos hablado largo rato con la clienta.", "starkes Partizip II"),
        ("A2", "geschrieben", "Hast du mir gestern noch eine kurze Nachricht ____?", "participio II de schreiben (irregular)", "¿Me escribiste ayer todavía un mensaje breve?", "schreiben → geschrieben"),
        ("A2", "gelesen", "Diesen Artikel über KI habe ich schon zweimal ____.", "participio II de lesen (irregular)", "Este artículo sobre IA ya lo he leído dos veces.", "lesen → gelesen"),
        ("A2", "geholfen", "Meine Nachbarin hat mir beim Pakettragen sehr ____.", "participio II de helfen (irregular)", "Mi vecina me ayudó mucho a llevar el paquete.", "helfen → geholfen"),
        ("A2", "getroffen", "Am Dienstag haben wir zufällig unseren alten Chef ____.", "participio II de treffen (irregular)", "El martes nos encontramos por casualidad con nuestro antiguo jefe.", "treffen → getroffen"),
        ("A2", "bin", "Gestern ____ ich mit dem Fahrrad durch den ganzen Park gefahren.", "auxiliar de Perfekt para movimiento (1.ª sg.)", "Ayer fui en bicicleta por todo el parque.", "sein bei Bewegung"),
        ("A2", "sind", "Wann ____ ihr gestern Abend endlich zu Hause angekommen?", "auxiliar de Perfekt para cambio de lugar (2.ª pl.)", "¿Cuándo llegasteis finalmente a casa anoche?", "ankommen con sein"),
        ("A2", "ist", "Der Preis für Strom ____ in diesem Jahr leicht gesunken.", "auxiliar de cambio de estado (3.ª sg.)", "El precio de la electricidad ha bajado ligeramente este año.", "sinken con sein"),
        ("A2", "geblieben", "Wegen des starken Schnees sind wir am Sonntag daheim ____.", "participio II de bleiben (con sein!)", "Por la fuerte nieve nos quedamos en casa el domingo.", "bleiben + sein"),
        ("A2", "passiert", "Was ist denn hier auf der Kreuzung ____?", "participio II sin ge- (-ieren)", "¿Qué ha pasado aquí en el cruce?", "Verben auf -ieren ohne ge-"),
        ("A2", "verstanden", "Leider habe ich den letzten Satz akustisch nicht ____.", "participio II de verstehen (prefijo inseparable)", "Lamentablemente no he entendido acústicamente la última frase.", "untrennbare Verben ohne ge-"),
        ("A2", "bezahlt", "Hast du das Abendessen schon mit Karte ____?", "participio II de bezahlen (sin ge-)", "¿Has pagado ya la cena con tarjeta?", "bezahlen → bezahlt"),
        ("A2", "eingekauft", "Ich habe vor der Arbeit schon alles fürs Kochen ____.", "participio II de einkaufen (ge- en medio)", "Antes del trabajo ya he comprado todo para cocinar.", "trennbare Verben: ein-ge-kauft"),
        ("A2", "aufgestanden", "Heute bin ich eine Stunde früher als sonst ____.", "participio II de aufstehen", "Hoy me he levantado una hora antes de lo habitual.", "aufstehen con sein"),
        ("B1", "angerufen", "Warum hast du mich gestern Abend nicht kurz ____?", "participio II de anrufen", "¿Por qué no me llamaste brevemente anoche?", "anrufen trennbar"),
        ("B1", "gegessen", "Wir haben in diesem Lokal schon oft hervorragend ____.", "participio II de essen", "En este local ya hemos comido muchas veces estupendamente.", "essen → gegessen"),
        ("B1", "genommen", "Bei dem Regen habe ich ausnahmsweise ein Taxi ____.", "participio II de nehmen", "Con esa lluvia cogí excepcionalmente un taxi.", "nehmen → genommen"),
        ("B1", "geflogen", "Letzten Sommer sind wir zum ersten Mal nach Mallorca ____.", "participio II de fliegen", "El verano pasado volamos por primera vez a Mallorca.", "fliegen → geflogen"),
        ("B1", "geworden", "Das Wetter ist am Nachmittag plötzlich viel wärmer ____.", "participio II de werden (con sein)", "Por la tarde el tiempo se ha vuelto de repente mucho más cálido.", "werden → geworden"),
    ],
)

# 8. g_praep (18)
G_PRAEP = _make(
    "g_praep",
    "Gramática · Preposiciones de lugar y tiempo",
    [
        ("A2", "auf den", "Ich stelle die leere Tasse jetzt ____ Küchentisch.", "movimiento hacia superficie (auf + acusativo masc.)", "Pongo ahora la taza vacía encima de la mesa de la cocina.", "Wo? Dativ vs Wohin? Akkusativ"),
        ("A2", "auf dem", "Deine Sonnenbrille liegt schon den ganzen Tag ____ Tisch.", "posición en superficie (auf + dativo masc.)", "Tus gafas de sol llevan todo el día encima de la mesa.", "auf + Dativ (posición)"),
        ("A2", "in die", "Wir gehen heute Abend zusammen ____ neue Ausstellung.", "movimiento hacia dentro (in + acusativo fem.)", "Esta noche vamos juntos a la nueva exposición.", "in + Akkusativ (Wohin)"),
        ("A2", "in der", "Mein Kollege sitzt gerade ____ Kantine und isst.", "posición dentro (in + dativo fem.)", "Mi compañero está sentado ahora mismo en la cafetería comiendo.", "in + Dativ (Wo)"),
        ("A2", "an der", "Das große Bild hängt ____ weißen Wand im Wohnzimmer.", "contacto vertical / posición (an + dativo fem.)", "El cuadro grande está colgado en la pared blanca del salón.", "hängen an + Dativ"),
        ("A2", "ins", "Ich fahre nachher schnell ____ Büro, um Unterlagen zu holen.", "contracción in + das (dirección)", "Luego voy rápido a la oficina a recoger documentos.", "in + das = ins"),
        ("A2", "beim", "Ich habe meine Handschuhe leider ____ Arzt liegen lassen.", "en casa/consulta de (bei + dem)", "Lamentablemente me dejé los guantes en el médico.", "bei + dem = beim"),
        ("A2", "zum", "Wie komme ich am schnellsten ____ Hauptbahnhof?", "hacia un lugar/edificio (zu + dem)", "¿Cómo llego lo más rápido posible a la estación central?", "zu + dem = zum"),
        ("A2", "zur", "Jeden Morgen radelt er um acht Uhr ____ Arbeit.", "hacia (zu + der, femenino)", "Cada mañana va en bici a las ocho al trabajo.", "zu + der = zur"),
        ("A1", "am", "Unser Deutschkurs findet immer ____ Dienstagabend statt.", "días / partes del día (an + dem)", "Nuestra clase de alemán tiene lugar siempre los martes por la tarde.", "am para días"),
        ("A1", "um", "Der Film im Programmkino beginnt genau ____ zwanzig Uhr.", "hora exacta («a las»)", "La película en el cine de autor empieza exactamente a las ocho.", "um para horas"),
        ("A1", "im", "____ August machen viele Restaurants hier zwei Wochen Pause.", "meses / estaciones (in + dem)", "En agosto muchos restaurantes aquí cierran dos semanas.", "im para meses"),
        ("A2", "seit", "Ich lerne jetzt ____ acht Monaten fast jeden Tag ein bisschen.", "duración desde el pasado hasta ahora", "Llevo ya ocho meses estudiando un poco casi todos los días.", "seit + Präsens"),
        ("A2", "vor", "____ zwei Jahren war ich zum ersten Mal in München.", "hace (tiempo pasado atrás)", "Hace dos años estuve por primera vez en Múnich.", "vor + Dativ (pasado)"),
        ("B1", "während", "____ der langen Besprechung hat niemand auf sein Handy geschaut.", "durante (preposición de tiempo + genitivo)", "Durante la larga reunión nadie miró su móvil.", "während + Genitiv"),
        ("B1", "zwischen", "Der kleine Park liegt ____ dem Fluss und dem alten Rathaus.", "entre dos puntos (posición + dativo)", "El pequeño parque está entre el río y el antiguo ayuntamiento.", "zwischen + Dativ"),
        ("B1", "durch", "Auf dem Heimweg gehe ich immer gern ____ die Altstadt.", "a través de (+ acusativo siempre)", "De camino a casa siempre me gusta pasar por el casco antiguo.", "durch + Akkusativ"),
        ("B1", "gegen", "Ohne Schirm hast du ____ diesen Wolkenbruch keine Chance.", "contra (+ acusativo siempre)", "Sin paraguas no tienes oportunidad contra este chaparrón.", "gegen + Akkusativ"),
    ],
)

# 9. g_praet (16)
G_PRAET = _make(
    "g_praet",
    "Gramática · Präteritum y Plusquamperfekt",
    [
        ("A2", "war", "Der Urlaub in den Bergen ____ letztes Jahr einfach traumhaft.", "Präteritum de sein (3.ª sg.)", "Las vacaciones en las montañas fueron el año pasado simplemente de ensueño.", "war en narrativa"),
        ("A2", "hatte", "Als Student ____ ich deutlich weniger Geld, aber mehr Zeit.", "Präteritum de haben (1.ª sg.)", "De estudiante tenía bastante menos dinero, pero más tiempo.", "hatte en narrativa"),
        ("A2", "waren", "Wir ____ gestern den ganzen Nachmittag im Museum.", "Präteritum de sein (1.ª pl.)", "Ayer estuvimos toda la tarde en el museo.", "waren 1. pl."),
        ("A2", "hatten", "Am Montag ____ alle Züge wegen des Sturms Verspätung.", "Präteritum de haben (3.ª pl.)", "El lunes todos los trenes tuvieron retraso por la tormenta.", "hatten 3. pl."),
        ("B1", "gab", "Früher ____ es in diesem Viertel nur zwei kleine Bäckereien.", "Präteritum de es gibt («había»)", "Antes en este barrio solo había dos panaderías pequeñas.", "es gab"),
        ("B1", "kam", "Als der Regen plötzlich einsetzte, ____ niemand mehr pünktlich an.", "Präteritum de ankommen (3.ª sg.)", "Cuando empezó a llover de repente, ya nadie llegó puntual.", "kam Präteritum"),
        ("B1", "ging", "Nach dem Essen ____ die ganze Gruppe noch an die Spree.", "Präteritum de gehen (3.ª sg.)", "Después de comer todo el grupo fue todavía al río Spree.", "ging Präteritum"),
        ("B1", "sah", "Vom Turm aus ____ man das ganze Lichtermeer der Stadt.", "Präteritum de sehen (3.ª sg.)", "Desde la torre se veía todo el mar de luces de la ciudad.", "sah Präteritum"),
        ("B1", "fand", "Die Jury ____ unsere Präsentation überraschend überzeugend.", "Präteritum de finden (3.ª sg.)", "Al jurado le pareció sorprendentemente convincente nuestra presentación.", "fand Präteritum"),
        ("B1", "sagte", "Der Zugbegleiter ____ freundlich, dass wir umsteigen müssten.", "Präteritum de sagen (3.ª sg.)", "El revisor dijo amablemente que tendríamos que hacer transbordo.", "schwaches Präteritum"),
        ("B1", "machte", "Die kühle Luft ____ mir nach dem langen Sitzen richtig gut.", "Präteritum de machen (3.ª sg.)", "El aire fresco me sentó muy bien después de estar tanto rato sentado.", "machte Präteritum"),
        ("B1", "blieb", "Trotz der langen Diskussion ____ am Ende alles beim Alten.", "Präteritum de bleiben (3.ª sg.)", "Pese a la larga discusión al final todo siguió igual.", "blieb Präteritum"),
        ("B1", "hatte", "Als ich ankam, ____ mein Kollege den Raum schon verlassen.", "Plusquamperfekt auxiliar (3.ª sg. había salido)", "Cuando llegué, mi compañero ya había salido de la sala.", "Plusquamperfekt con hatte"),
        ("B1", "waren", "Nachdem die Gäste gegangen ____, räumten wir die Küche auf.", "Plusquamperfekt con sein (3.ª pl. se habían ido)", "Después de que se hubieran ido los invitados, recogimos la cocina.", "Plusquamperfekt con waren"),
        ("B2", "vergessen", "Erst an der Kasse fiel mir auf, dass ich mein Portemonnaie ____ hatte.", "Plusquamperfekt participio («había olvidado»)", "Recién en la caja me di cuenta de que había olvidado mi cartera.", "Plusquamperfekt im Nebensatz"),
        ("B2", "erschien", "Der Artikel ____ zuerst nur in der gedruckten Sonntagsausgabe.", "Präteritum de erscheinen (3.ª sg. «apareció»)", "El artículo apareció primero solo en la edición dominical impresa.", "erschien Präteritum"),
    ],
)

# 10. g_neb (18)
G_NEB = _make(
    "g_neb",
    "Gramática · Subordinadas y conectores",
    [
        ("A2", "weil", "Ich bleibe heute daheim, ____ ich morgen früh eine Prüfung habe.", "causa (subordinada, verbo al final)", "Hoy me quedo en casa porque mañana temprano tengo un examen.", "weil + Verbletztstellung"),
        ("A2", "dass", "Es freut mich sehr, ____ du es doch noch einrichten konntest.", "conjunción completiva («que»)", "Me alegra mucho que al final hayas podido arreglártelo.", "dass + Nebensatz"),
        ("A2", "wenn", "Ruf mich bitte kurz an, ____ du am Ausgang stehst.", "condición / tiempo presente-futuro («cuando / si»)", "Llámame brevemente cuando estés en la salida.", "wenn (Gegenwart/Wiederholung)"),
        ("B1", "als", "____ ich vor drei Jahren nach Berlin zog, kannte ich niemanden.", "un evento único en el pasado («cuando»)", "Cuando me mudé a Berlín hace tres años, no conocía a nadie.", "als für Vergangenheit einmalig"),
        ("B1", "ob", "Weißt du schon, ____ das Treffen online oder im Büro stattfindet?", "pregunta indirecta sí/no («si»)", "¿Sabes ya si la reunión es online o en la oficina?", "ob en indirectas"),
        ("B1", "obwohl", "Wir sind spazieren gegangen, ____ es ziemlich windig war.", "concesiva («aunque» + verbo al final)", "Fuimos a dar un paseo aunque hacía bastante viento.", "obwohl + Verbletztstellung"),
        ("B1", "damit", "Ich schicke dir den Link, ____ du den Plan selbst prüfen kannst.", "finalidad («para que» + sujeto distinto)", "Te envío el enlace para que puedas comprobar el plan tú mismo.", "damit vs um...zu"),
        ("B1", "um", "Er lernt jeden Tag zwanzig Minuten, ____ im Job sicher zu sprechen.", "finalidad con mismo sujeto («para» + zu)", "Estudia cada día veinte minutos para hablar con seguridad en el trabajo.", "um ... zu"),
        ("B1", "deshalb", "Die S-Bahn fuhr nicht; ____ musste ich heute ein Taxi nehmen.", "conector posición 1 («por eso» + inversión!)", "El cercanías no circulaba; por eso hoy tuve que coger un taxi.", "Konjunktionaladverb Pos. 1 → Verb Pos. 2"),
        ("B1", "trotzdem", "Es hat den ganzen Morgen geregnet; ____ war die Stimmung super.", "conector «sin embargo / aun así» (+ inversión)", "Llovió toda la mañana; aun así el ambiente fue estupendo.", "trotzdem + Verb"),
        ("B1", "sondern", "Das Paket kommt nicht heute, ____ erst am Donnerstagvormittag.", "corrección tras negación («sino»)", "El paquete no llega hoy, sino recién el jueves por la mañana.", "nicht ... sondern"),
        ("B1", "während", "____ ich noch am Laptop tippte, kochte das Wasser schon über.", "simultaneidad («mientras» + verbo al final)", "Mientras yo aún tecleaba en el portátil, el agua ya hervía rebosando.", "während temporal"),
        ("B1", "bevor", "Lies die Zahlen noch einmal, ____ du die E-Mail abschickst.", "temporal («antes de que» + verbo al final)", "Lee los números otra vez antes de enviar el correo.", "bevor + Nebensatz"),
        ("B1", "nachdem", "____ wir alles geklärt hatten, ging jeder wieder an seinen Platz.", "anterioridad («después de que»)", "Después de que hubiéramos aclarado todo, cada uno volvió a su sitio.", "nachdem + Zeitwechsel"),
        ("B2", "seitdem", "____ ich mehr Sport treibe, schlafe ich nachts viel ruhiger.", "desde que (verbo al final)", "Desde que hago más deporte, duermo por la noche mucho más tranquilo.", "seitdem"),
        ("B2", "jedoch", "Das Hotel war schlicht; der Service war ____ ausgesprochen freundlich.", "matiz («sin embargo / no obstante»)", "El hotel era sencillo; sin embargo el servicio fue sumamente amable.", "jedoch en frase"),
        ("B2", "zwar", "Die Wohnung ist ____ etwas klein, aber dafür extrem hell.", "concesión en pareja («es cierto que ... pero»)", "El piso es cierto que es algo pequeño, pero a cambio extremadamente luminoso.", "zwar ... aber"),
        ("B2", "sobald", "Melde dich einfach, ____ du eine konkrete Rückmeldung hast.", "en cuanto (verbo al final)", "Avísame simplemente en cuanto tengas una respuesta concreta.", "sobald"),
    ],
)

# 11. g_konj (18)
G_KONJ = _make(
    "g_konj",
    "Gramática · Konjunktiv II, pasiva y relativas",
    [
        ("B1", "hätte", "Wenn ich mehr Urlaubstage ____, würde ich länger durch Europa reisen.", "Konjunktiv II de haben (1.ª sg. «tuviera»)", "Si tuviera más días de vacaciones, viajaría más tiempo por Europa.", "Konj. II hätten"),
        ("B1", "wäre", "Wenn ich an deiner Stelle ____, würde ich direkt nachfragen.", "Konjunktiv II de sein (1.ª sg. «fuera»)", "Si yo estuviera en tu lugar, preguntaría directamente.", "Konj. II wären"),
        ("B1", "könnte", "Entschuldigung, ____ Sie diesen Punkt bitte noch kurz erklären?", "petición cortés («¿Podría...?»)", "Disculpe, ¿podría explicar brevemente este punto todavía?", "höfliche Bitte könnte"),
        ("B1", "würde", "Ich ____ an diesem verregneten Sonntag am liebsten zu Hause bleiben.", "auxiliar Konjunktiv II («me quedaría»)", "En este domingo lluvioso lo que más me apetecería sería quedarme en casa.", "würde + Infinitiv"),
        ("B1", "müsste", "Ohne Auto ____ wir morgens zwanzig Minuten früher aufstehen.", "Konjunktiv II de müssen («tendríamos que»)", "Sin coche tendríamos que levantarnos por la mañana veinte minutos antes.", "müsste"),
        ("B1", "dürfte", "Man ____ den Text eigentlich noch etwas knapper formulieren.", "sugerencia cortés («se podría / debería»)", "El texto en realidad se podría formular todavía algo más conciso.", "dürfte Vermutung/Rat"),
        ("B2", "hätte", "Wenn ich das früher gewusst ____, wäre ich gar nicht losgefahren.", "Konjunktiv II pasado («hubiera sabido»)", "Si hubiera sabido eso antes, ni siquiera habría salido.", "Konj. II Vergangenheit"),
        ("B2", "wäre", "Bei besserem Wetter ____ das ganze Konzert draußen gewesen.", "Konjunktiv II pasado con sein («habría sido»)", "Con mejor tiempo todo el concierto habría sido fuera.", "wäre gewesen"),
        ("B1", "wird", "Die Straße vor unserem Haus ____ seit Montag komplett neu asphaltiert.", "pasiva presente (3.ª sg. «está siendo asfaltada»)", "La calle delante de nuestra casa está siendo reasfaltada por completo desde el lunes.", "Vorgangspassiv Präsens"),
        ("B1", "wurde", "Das Paket ____ gestern Nachmittag beim Nachbarn abgegeben.", "pasiva pasado («fue entregado»)", "El paquete fue entregado ayer por la tarde al vecino.", "Vorgangspassiv Präteritum"),
        ("B2", "worden", "Alle Teilnehmer sind rechtzeitig per E-Mail informiert ____.", "cierre de pasiva en Perfekt (sin ge-!)", "Todos los participantes han sido informados a tiempo por correo.", "Passiv Perfekt → worden"),
        ("B2", "ist", "Das Dokument ____ inzwischen vollständig unterschrieben.", "pasiva de estado («ya está firmado»)", "El documento entretanto ya está completamente firmado.", "Zustandspassiv sein + Partizip II"),
        ("B1", "der", "Das ist der Kollege, ____ gestern den spannenden Vortrag gehalten hat.", "pronombre relativo masc. nominativo («que»)", "Ese es el compañero que ayer dio la charla interesante.", "Relativsatz mask. Nom."),
        ("B1", "die", "Wie heißt die App, ____ du zum Vokabellernen benutzt?", "pronombre relativo fem. acusativo («que»)", "¿Cómo se llama la app que usas para aprender vocabulario?", "Relativsatz fem. Akk."),
        ("B1", "dem", "Das Restaurant, in ____ wir am Freitag waren, hat montags zu.", "pronombre relativo neutro dativo («en el que»)", "El restaurante en el que estuvimos el viernes cierra los lunes.", "in dem Relativsatz"),
        ("B1", "denen", "Die Freunde, mit ____ wir in München waren, besuchen uns bald.", "pronombre relativo dativo plural («con quienes»)", "Los amigos con los que estuvimos en Múnich nos visitan pronto.", "Relativpronomen Dativ Plural denen"),
        ("B2", "dessen", "Der Autor, ____ neues Buch gerade erschien, hält heute eine Lesung.", "pronombre relativo posesivo masc. («cuyo»)", "El autor cuyo nuevo libro acaba de publicarse da hoy una lectura.", "Genitiv Relativpronomen dessen"),
        ("B2", "was", "Alles, ____ du dazu brauchst, steht in der kurzen Anleitung.", "relativo tras alles/nichts/das", "Todo lo que necesitas para ello está en las breves instrucciones.", "alles, was"),
    ],
)

# 12. g_c1 (16)
G_C1 = _make(
    "g_c1",
    "Gramática · Genitivo, verbos con preposición y C1",
    [
        ("B2", "trotz", "____ des starken Gegenwinds kamen die Radfahrer gut voran.", "preposición + genitivo («a pesar de»)", "Pese al fuerte viento en contra, los ciclistas avanzaron bien.", "trotz + Genitiv"),
        ("B2", "wegen", "____ eines technischen Defekts fällt der letzte Zug heute aus.", "preposición + genitivo («a causa de»)", "A causa de un fallo técnico el último tren de hoy se cancela.", "wegen + Genitiv"),
        ("B2", "innerhalb", "Bitte bestätigen Sie den Termin ____ einer Woche.", "preposición + genitivo («en el plazo de / dentro de»)", "Por favor confirme la cita en el plazo de una semana.", "innerhalb + Genitiv"),
        ("B2", "auf", "Wir freuen uns schon sehr ____ das lange Wochenende am Meer.", "alegrarse por algo futuro (freuen + prep.)", "Nos alegramos ya mucho por el fin de semana largo junto al mar.", "sich freuen auf + Akk."),
        ("B2", "über", "Ich habe mich wirklich ____ deine spontane Nachricht gefreut.", "alegrarse por algo presente/pasado (freuen + prep.)", "Me alegré de verdad por tu mensaje espontáneo.", "sich freuen über + Akk."),
        ("B2", "für", "Wer interessiert sich eigentlich ____ diese zusätzliche Aufgabe?", "interesarse por (+ prep.)", "¿Quién se interesa realmente por esta tarea adicional?", "sich interessieren für"),
        ("B2", "darauf", "Ich verlasse mich fest ____, dass alle Zahlen geprüft wurden.", "pronombre preposicional (sich verlassen auf → ...)", "Confío firmemente en que todos los números hayan sido revisados.", "da(r)+Präposition"),
        ("B2", "darüber", "Wir müssen morgen noch ____ sprechen, wie wir weitermachen.", "pronombre preposicional (sprechen über → ...)", "Mañana tenemos que hablar todavía sobre cómo seguimos.", "darüber antes de wie-Satz"),
        ("B2", "worum", "Könntest du kurz erklären, ____ es in diesem Vertrag genau geht?", "pregunta con preposición sobre cosa (um was → ...)", "¿Podrías explicar brevemente de qué trata exactamente este contrato?", "wo(r)+Präposition"),
        ("B2", "zu", "Es ist wichtig, neue Wörter immer laut auszusprechen, statt sie nur leise ____ lesen.", "infinitivo con zu", "Es importante pronunciar siempre en voz alta las palabras nuevas en lugar de solo leerlas en silencio.", "Infinitiv + zu"),
        ("B2", "einzureichen", "Vergessen Sie bitte nicht, die Quittung bis Montag ____.", "infinitivo con zu en verbo separable (einreichen)", "Por favor no olvide presentar el recibo hasta el lunes.", "trennbar + zu en medio"),
        ("C1", "Je", "____ mehr man im Alltag spricht, desto schneller schwindet die Unsicherheit.", "estructura correlativa («Cuanto más..., más...»)", "Cuanto más se habla en el día a día, más rápido desaparece la inseguridad.", "je ... desto"),
        ("C1", "desto", "Je klarer die Frage formuliert ist, ____ präziser fällt die Antwort aus.", "segunda parte de «cuanto..., tanto más...»", "Cuanto más clara está formulada la pregunta, más precisa resulta la respuesta.", "je ... desto"),
        ("C1", "Sollte", "____ das Wetter am Samstag umschlagen, verlegen wir die Feier einfach nach drinnen.", "condicional formal sin wenn («En caso de que...»)", "En caso de que cambie el tiempo el sábado, simplemente trasladamos la fiesta adentro.", "uneingeleiteter Bedingungssatz con Sollte"),
        ("C1", "lassen", "Wir ____ den Vertrag vorsichtshalber noch von einem Anwalt prüfen.", "hacer hacer algo por otro («mandar revisar»)", "Hacemos revisar el contrato por precaución todavía por un abogado.", "lassen + Infinitiv"),
        ("C1", "zufolge", "Einem aktuellen Bericht ____ steigen die Mieten in Großstädten weiter.", "según (+ dativo pospuesto)", "Según un informe actual los alquileres en las grandes ciudades siguen subiendo.", "zufolge nachgestellt + Dativ"),
    ],
)

ALL_G_CARDS = (
    G_SEIN
    + G_PRES
    + G_ART
    + G_MODAL
    + G_TRENN
    + G_AKK_DAT
    + G_PERF
    + G_PRAEP
    + G_PRAET
    + G_NEB
    + G_KONJ
    + G_C1
)
