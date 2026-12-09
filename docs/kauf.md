# Kaufsortiment

75 Kaufartikel. Die Seite `kaufen/` filtert sie im Browser, ohne Gerüst. Der Anfragekorb bleibt.

## Hauptgruppen

Oben auf `kaufen/` stehen drei Bildkacheln: Bauzaun & Absperrgitter, Verkehrsabsicherung & Schilder, Anhänger. Die Adresse trägt `gruppe`. `schilder` und `absperrung` öffnen Verkehrsabsicherung.

| `gruppe` | Anzeige | `shop` |
| --- | --- | --- |
| `zaun` | Bauzaun & Absperrgitter | `bauzaune`, `zubehoer`, `tore`, `sichtschutz`, `gitter` |
| `schilder` | Verkehrsschilder | `schilder` |
| `absperrung` | Verkehrsabsperreinrichtungen | `verkehr` |
| `anhaenger` | Anhänger | `anhaenger` |

Unter den drei Oberkategorien stehen nur Bildkacheln, keine Text-Pills. Mit der Maus klappt das Panel als weiße Fläche mit Rahmen und Schatten direkt unter der vollständigen Oberkachel auf, über der Liste und über „Deine Auswahl“, und schließt sich etwa eine viertel Sekunde nach dem Verlassen. Ein Klick auf eine Unterkategorie schließt es sofort und scrollt zur Überschrift dieser Kategorie. Verkehrsabsicherung, Anhänger sowie Absperrgitter, Bodenleitschwellen, Schleusen und Bühnen stehen jeweils untereinander auf einer Seite, mit einer Überschrift je Kategorie. Der Bauzaun-Katalog und die übrigen Kataloggruppen bleiben eigene Listen. Ab 980 px erscheint unter dem Kopf eine Leiste mit denselben drei Schriftzügen wie der untere Balken der Oberkacheln, gleiche Schrift, Größe, Farbe, grüner Aktiv-Hintergrund, Rahmen, Radius, Schatten und Spaltenbreite, ohne Bild, sobald die Oberkacheln aus dem Bild sind. Die aktive Gruppe ist grün. Hover und Fokus klappen dasselbe Panel auf, ein Klick auf den Schriftzug öffnet dieselbe Unterkategorie wie die Oberkachel. Die Button-Leiste mit den Mini-Bildern gibt es am Computer nicht. Auf dem Handy bleibt sie, bricht in gleiche Reihen um und scrollt nicht seitlich. Ein Klick auf die Oberkachel selbst öffnet die zuletzt gewählte Unterkategorie dieser Gruppe, sonst die erste, und springt dorthin. Escape schließt das Panel. Die Auswahl steht ab 980 px rechts neben der Liste und läuft beim Scrollen mit, auf dem Handy als Leiste am unteren Rand. Im Bauzaun-Katalog füllt dieselbe Box die Spalte. Jede Bauzaun-Kachel hat die Mengen Ständer und Einzelfelder und den Link „Details anpassen“. Fuß und Schelle bleiben der Standard, ein Tausch auf der Detailseite bleibt erhalten und die Kachel zeigt „angepasst“. Alle Produktkacheln behalten dieselbe Höhe, die übrigen Kacheln lassen denselben Platz frei. Die gewählte Oberkachel bleibt grün, die Unterkategorie steht im Brotkrumen und in der Zeile darunter. Bei Bauzaun & Absperrgitter: Bauzaun, Absperrgitter, Bodenleitschwellen, Schleusen, Bühnen, Zaunzubehör, Türen & Tore, Sichtschutz & Planen. Bei Verkehrsabsicherung: Absperrschranken, Leitbaken, Gefahrzeichen, Vorschriftzeichen, Richtzeichen, Verkehrseinrichtungen. Bei Anhängern: Hochlader, Planenanhänger, Kofferanhänger, Fahrzeugtransporter, Kühlanhänger. Dieselben Maße in jedem Raster. Absperrgitter, die drei Kategorien neben dem Bauzaun, Verkehrsgeräte und Anhänger nutzen dieselbe Auswahl wie die Miete (`js/auswahl.js`): Typ-Karten mit Bild und Anzahl. Auf der Kaufseite ohne die Text-Pills, `data-ohne-pills`. `#bauzaun`, `#verkehrssicherung` und `#anhaenger` öffnen die passende Hauptgruppe. `?kat=bauzaune` öffnet Bauzaun, `?kat=gitter` die Absperrgitter, `?kat=zubehoer`, `?kat=tore` und `?kat=sichtschutz` die drei Kataloggruppen, `?kat=schwellen`, `?kat=schleuse` und `?kat=buehne` die drei Kategorien. `?kat=leit` öffnet Bodenleitschwellen. `?teil=schranken`, `?teil=baken`, `?teil=gefahr`, `?teil=vorschrift`, `?teil=richt`, `?teil=einrichtung` und die Anhänger-`teil` öffnen die passende Kachel.

## Kategorien

Die Kategorie steht in `data/katalog.json` unter `shop`. Sie folgt der bisherigen Gruppe, nichts davon ist neu erfunden.

| `shop` | Anzeige | Woraus |
| --- | --- | --- |
| `bauzaune` | Bauzäune | Gruppen 2,0 m, 2,5 m, 1,2 m, Vorverzinkt |
| `zubehoer` | Zaunzubehör | Füße und Zubehör |
| `tore` | Türen & Tore | Tore |
| `sichtschutz` | Sichtschutz & Planen | Sichtschutz |
| `gitter` | Absperrgitter | Verkehrssicherung, Gruppe Gitter |
| `schilder` | Verkehrsschilder | bisheriger Sammelposten, jetzt die Auswahlliste |
| `verkehr` | Verkehrsabsperreinrichtungen | Schranken, Baken. Bodenleitschwellen, Schleusen und Bühnen sind eigene Kategorien neben Bauzaun und Absperrgitter |
| `anhaenger` | Anhänger | Anhänger |

Leitkegel und Leuchten kommen im Bestand nicht vor und sind keine Kategorie. Farbe und Einsatzzweck stehen auf den Produktseiten nicht und sind keine Filter.

## Verkehrsschilder

KK Service führt keine einzelnen Verkehrszeichen. Die Liste folgt den von Peter genannten StVO-Zeichen, mit der amtlichen Bezeichnung. Keine Artikelnummer, kein Preis, kein Bestand. Die Symbole sind eigene, schlichte SVG, keine Fremdbilder.

Z 123, Z 120, Z 121-10, Z 121-20, Z 208, Z 308, Z 222, Z 250, Z 260, Z 267, Z 274 mit 30, 50 und 70, Z 276, Z 283, Z 286, Z 259, Z 454, Z 455, Z 457.

Z 208 heißt amtlich „Vorrang vor dem Gegenverkehr“, Z 308 „Vorrang des Gegenverkehrs“. Z 259 heißt amtlich „Verbot für Fußgänger“. Z 625 und Leitkegel fehlen, weil sie im Sortiment nicht vorkommen.

Die Zeichen stehen in vier Gruppen, gebildet aus der bestehenden Liste, ohne neue Zeichen. Auf Kaufen sind das Bildkacheln, auf Mieten Text-Pills: Gefahrzeichen (Z 123, Z 120, Z 121-10, Z 121-20), Vorschriftzeichen (Z 208, Z 308, Z 222, Z 250, Z 260, Z 267, Z 274 mit 30, 50 und 70, Z 276, Z 283, Z 286, Z 259), Richtzeichen (Z 454, Z 455, Z 457, alles Umleitungen). Zusatzzeichen und Aufstellvorrichtungen kommen in der Liste nicht vor und sind keine Pills.

Typ-Karten sind Mehrfachauswahl und kommen aus einer Komponente (`js/typwahl.js`), auf der Miet- und auf der Kaufseite. Auf der Mietseite ist das Mengenfeld erst sichtbar, wenn der Typ angehakt ist, und der Fokus springt dann in dieses Feld. Abwählen blendet es aus und nimmt die Zeile aus dem Anfragekorb. Auf der Kaufseite sind Kreis und Plus/Minus immer sichtbar. Beim Bauzaun enthält das Feld Meter oder Felder, sonst die Stückzahl. Standardzubehör hängt an jeder Bauzaun-Position.

Jedes angehakte Zeichen geht mit Anzahl als eigene Zeile in den Anfragekorb (`kauf:schild:…` oder `miete:schild:…`). Das Feld „Größe, Folie, Ständer“ liegt darunter und wird, wenn es gefüllt ist, als Hinweiszeile mitgenommen. Es steht nur in dieser Gruppe und auf `produkt/verkehrsschilder/`, nicht in der Übersicht.

Die vier Gruppen und die Zeichenliste sind die gemeinsame Quelle für Miete und Kauf (`js/gruppen.js`, `js/schilder.js`, `js/auswahl.js`). Auf `mieten/` liegt der Bauzaun-Konfigurator in Bauzaun & Absperrgitter, Standardzubehör inklusive, Sonderzubehör optional. Absperrgitter, Bodenleitschwellen, Schleusen, Bühnen, Verkehrsabsperreinrichtungen und Anhänger kommen aus `data/katalog.json`. Absperrschranken und Leitbaken folgen `attr.art`. Auf Kaufen sind das Bildkacheln, auf Mieten Text-Pills. Bodenleitschwellen, Schleusen und Bühnen sind eigene Kategorien, Zuordnung weiter über `attr.art` Betonschwellen, Schleuse und Bühne. Bei den Anhängern: Hochlader, Planenanhänger, Kofferanhänger, Fahrzeugtransporter, Kühlanhänger. Bei der Miete kommt der Zeitraum dazu. Beides landet im selben Anfragekorb, Miete mit `miete:`, Kauf mit `kauf:`.

## Attribute

`attr` übernimmt nur Werte, die der Name, die Gruppe oder die Tabelle hergeben. Millimeter aus einer Maßzeile werden in Meter umgerechnet, wenn die Zahl glatt aufgeht. Die Tabelle auf der Seite behält den Wortlaut. Die Leiste aus diesen Werten ist entfernt. Alte Adressen mit `hoehe`, `breite`, `laenge`, `oberflaeche`, `masche`, `draht`, `standrohr`, `material`, `fussart` oder `art` werden ignoriert.

Absperrgitter, Verkehrsabsperreinrichtungen und Anhänger laufen über die Typ-Karten. Die Unterkategorie ist auf Kaufen eine Bildkachel und auf Mieten eine Text-Pill. Im Kauf führen Bild und Name der Typkarte und jedes Schild auf die Produktseite. Die Checkbox bleibt die Auswahl. In der Miete gibt es diese Links nicht. Die langen Datenblöcke der Katalogkacheln bleiben im HTML und sind im Kaufbrett ausgeblendet.

Suche, Sortierung, Artikelzahl und Zurücksetzen gibt es auf den Kaufseiten nicht. Die Reihenfolge bleibt das Sortiment. Gruppe und Unterkategorie stehen in der Adresse (`?gruppe=zaun&kat=bauzaune`). Die gewählte Kategorie steht als `teil` in der Adresse. Zurück im Browser stellt den Stand wieder her. `q` und `sort` in einer alten Adresse werden nicht mehr angewendet.

## Technische Daten

Auf der Kachel liegen die Tabellenzeilen unter „Technische Daten“, ein Absatz unter „Beschreibung“. Auf der Produktseite stehen dieselben Blöcke offen, ohne Extra-Klick (`js/produkt.js`). Fehlt die Angabe, fehlt die Zeile. „Das Paket“ bleibt eine Tabellenzeile mit einer Stückzahl.

„Lieferumfang“ erscheint nur, wenn `lieferung` im Katalog eine Liste von Sätzen ist. „Passt dazu“ verlinkt die Slugs in `zubehoer` auf ihre Produktseiten. Fehlt die Liste, fehlt der Block. Kein Produkt trägt diese Listen bisher, deshalb bleibt der Block weg. Anhänger ohne Tabelle im Katalog zeigen die Eckdaten aus `data/anhaenger-eckdaten.js`, dieselbe Tabelle wie an der Typkarte.

Ein PDF wird als „Datenblatt (PDF)“ verlinkt, wenn die Produktseite eines zu diesem Artikel anbietet. Die Datei wird nicht kopiert. Die Liste steht in `docs/bildquellen.md`.

## Artikel ergänzen

Neue Produkte kommen aus `site/content/produkte/<slug>.json`. Der Generator schreibt daraus die Kacheln, die Produktseiten und `data/katalog.json`. Die Schritte stehen in `docs/produkt-anlegen.md`.

1. Eintrag in `data/katalog.json`: `slug`, `name`, `code`, `shop`, `attr`, `specs`, `text`, `pdf`. `specs` ist die Tabelle als Paare, `text` sind die Absätze, `pdf` ist die Adresse oder `null`.
2. Kachel in `kaufen/index.html` mit demselben `data-slug`, dazu die `<details>` aus `specs`, `text` und `pdf`.
3. Seite `produkt/<slug>/index.html` im selben Aufbau. Formular `data-order` und `data-slug` unverändert lassen. Preis bleibt „Preis auf Anfrage“.
4. Steht ein neues PDF auf der Produktseite, die Adresse in `docs/bildquellen.md` eintragen und auf der Seite verlinken. Die Datei nicht herunterladen.

`attr` nur setzen, wenn der Wert im Namen, in `specs` oder in der genannten Seitenüberschrift steht.

## Bilder und Zeichnungen

Die Galerie liest `data/katalog.json`. Ohne `bilder` nimmt sie `bild` und `bildSmall`. Ein zweites Bild oder eine Zeichnung ist eine Datei plus ein Eintrag, sonst nichts.

```json
"bilder": [
  {"src": "images/kk/bauzaun-10075.webp", "small": "images/kk/bauzaun-10075-640.webp", "w": 1200, "h": 675, "alt": "Bauzaun Profi 3,5 × 2,0 m"}
],
"zeichnungen": [
  {"src": "images/kk/bauzaun-10075-zeichnung.webp", "w": 1200, "h": 800, "alt": "Zeichnung Bauzaun Profi"}
]
```

`src` ist der Pfad ab der Wurzel. `small` ist die kleinere Datei, optional. Steht `bilder`, ersetzt die Liste das einzelne `bild`, das erste Bild also mit aufnehmen. `zeichnungen` kommen dahinter und tragen in der Galerie die Kennzeichnung Zeichnung. Fehlt beides außer `bild`, zeigt die Seite nur das eine Bild, ohne Hinweistext, ohne Pfeile und ohne Vorschaureihe. Pfeile und Vorschaureihe erscheinen erst, wenn die Galerie mindestens zwei Bilder oder Zeichnungen hat.

## Produktkacheln

Jede Gruppe nutzt dieselbe Katalogkachel: großes Bild im Verhältnis 4:3, Name, Kurzmaß, runder Auswahlkreis. Die Produktliste hat auf jeder Kaufseite dieselbe Breite: ab 980 px bleibt die Spalte der Auswahl frei, auch im Bauzaun-Katalog. Piktogramme in der Verkehrs-Leiste stehen vollständig auf weißem Grund, Fotos füllen das Feld. Das Kurzmaß ist `kicker` in `data/katalog.json`. Fehlt es, fehlt die Zeile. Die Kacheln haben dieselbe Höhe. Ab 1100 px stehen drei nebeneinander, ab 720 px zwei, darunter eine. Bild und Name öffnen `produkt/<slug>/`. Die Checkbox und das Plus/Minus-Feld sind dieselbe Auswahl. Das Mengenfeld ist immer sichtbar. Eine Menge über 0 hakt den Kreis an, der Kreis setzt die Menge auf 1, Menge 0 nimmt die Zeile heraus. Die Detailseite schreibt denselben Korb, Zurück zeigt Kreis, Menge und „Deine Auswahl“. Das Mengenformular der Katalogkachel bleibt im HTML und ist im Kaufbrett ausgeblendet. Die Anfrage steht auf der Produktseite. Absperrgitter, Schilder, Verkehrsabsicherung und Anhänger nutzen dieselbe Kachel. Bei Schildern stehen Nummer und Name in der Bezeichnung.

Der Pflegebereich unter `.pages.yml` schreibt nur Aktuelles (`site/content/aktuelles.json` und `images/aktuelles/`). Produktbilder legt er nicht an. Dafür bleiben Datei und Eintrag in `data/katalog.json`.

Oberkachel, Unterkachel und Produktkachel sind dieselbe Kachel mit den Varianten `kachel--ober`, `kachel--unter` und `kachel--produkt`. Kreis, Stückzahl und Schrittsteuerung stehen in `js/kauf-bausteine.js`. Abstände, Radius, Schatten, Bildverhältnis und Kreisgröße sind die Variablen `--kachel-*`, `--bild-quer`, `--bild-produkt` und `--kreis-groesse`. Die Auswahlspalte nutzt `--korb-breite` und `--korb-luecke`. Die Bestandsaufnahme steht in `docs/kauf-bestand.md`.
