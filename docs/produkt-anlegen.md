# Wie lege ich ein Produkt an?

Ein Produkt ist eine Datei `site/content/produkte/<slug>.json`. Der Generator schreibt daraus die Kachel in `kaufen/index.html`, die Seite `produkt/<slug>/index.html` und den Eintrag in `data/katalog.json`. Mieten, Kaufen, Anfragekorb und „Deine Auswahl“ lesen danach dieselben Seiten wie bisher.

Neuheit und Angebot bleiben in Aktuelles (`site/content/aktuelles.json`). Die Produktdatei trägt keinen eigenen Neuheit-Schalter.

## Datei

Pflicht sind `name`, `slug`, `kategorie`, `unterkategorie`, `mieten`, `kaufen`, `status`, `einzelstueck` und mindestens ein Bild, sobald eine Seite erzeugt wird.

| Feld | Bedeutung |
| --- | --- |
| `artikelnummer` | Lieferantennummer. Eindeutig, sobald sie gefüllt ist. Leer nur bei Sammelposten und Anhänger-Typen ohne Nummer. |
| `name` | Überschrift und Kachel. |
| `slug` | Ordner unter `produkt/`. Kleine Buchstaben, Ziffern, Bindestrich. Bestehende Adressen bleiben. |
| `kategorie` | Eine der drei: Bauzaun & Absperrgitter, Verkehrsabsicherung & Schilder, Anhänger. |
| `unterkategorie` | Zum Beispiel Bauzaun, Zaunzubehör, Absperrschranken, Hochlader. Die Liste steht in `.pages.yml`. |
| `mieten`, `kaufen` | `true` oder `false`. |
| `status` | `verfuegbar`, `verkauft` oder `ausgeblendet`. Die beiden letzten fehlen in der Liste und in `data/katalog.json`. Die Adresse der Seite bleibt, solange `seite` wahr ist. |
| `einzelstueck` | `true` für einen gebrauchten Hänger. |
| `preis` | Optional. Die Seite zeigt „Preis auf Anfrage“, außer es ist ein Angebot (`preisAnzeigen`) oder ein gebrauchter Anhänger und ein Preis steht da. |
| `zgg`, `nutzlast`, `ladeflaeche`, `baujahr`, `tuevBis`, `zustand` | Nur Anhänger. Keine Fahrgestellnummer. |
| `kurzbeschreibung` | Satz unter der Überschrift. |
| `kurzmass` | Zeile auf der Kachel, zum Beispiel `3,5 × 2,0 m · 14 kg`. |
| `beschreibung` | Absätze, getrennt durch eine Leerzeile. `**fett**` und Zeilen mit `- ` werden gesetzt. HTML wird nicht ausgeführt. |
| `technische_daten` | Liste aus `schluessel` und `wert`. Keine Fahrgestellnummer. |
| `bilder` | Liste aus `pfad`, `alt`, `breite`, `hoehe`, optional `klein`. Pfad ab der Wurzel. |
| `zubehoer` | Slugs anderer Produkte, ältere Einträge auch Artikelnummern. Die Produktseite verlinkt sie. |
| `varianten` | Artikelnummern anderer Produkte. |
| `sortierung` | Kleine Zahl steht weiter vorn. |
| `quelle` | Öffentliche Herkunft, zum Beispiel eine Seite auf kkservice.de. |
| `abschnitt` | Überschrift in der Kaufliste, zum Beispiel `2,0 m`, `Zubehör`, `Anhänger`. |
| `pdf` | Adresse eines Datenblatts, oder leer. |

Keine Einkaufspreise, keine Fahrgestellnummern, keine Zugangsdaten. Das Repo ist öffentlich.

`katalog` in bestehenden Dateien ist der Block, den die bisherige Logik erwartet. Bei neuen Produkten setzt der Generator ihn aus der Unterkategorie. Nicht von Hand umbauen, wenn der Import oder der Generator das übernimmt.

## Bild

Neue Fotos nach `images/produkte/` als WebP, Seitenverhältnis 4:3, ohne EXIF und ohne GPS. Die Action erwartet die große Datei und kann eine kleine mit `-640` daneben prüfen.

Lokal, wenn `sharp` installiert ist:

```
node scripts/bilder.mjs --wandeln --slug=mein-slug --datei=roh/foto.jpg
```

Das schreibt `images/produkte/mein-slug.webp` (1200×900) und `images/produkte/mein-slug-640.webp` (640×480) und trägt beide in die Produktdatei ein. Bestehende Katalogbilder bleiben in ihren Ordnern. Sie werden nicht beschnitten, sonst sähe die Seite anders aus.

Schilder bleiben SVG unter `images/schilder/`.

## Bauen

```
npm run produkte
npm run verify
```

`npm run verify` bricht ab, wenn die HTML-Ausgabe nicht mehr zu den Produktdateien passt oder der festgehaltene Inhalt der Kacheln und Seiten abweicht.

## Mehrere auf einmal

Eine JSON-Liste, ein Objekt oder `{ "produkte": [ ... ] }` mit denselben Feldern:

```
node tools/import-produkte.mjs liste.json
node tools/import-produkte.mjs liste.json --schreiben
```

Ohne `--schreiben` ist es ein Probelauf. Vorhandene Slugs bleiben, außer mit `--ersetzen`. Einkaufspreis und Fahrgestellnummer werden verworfen. Danach `npm run produkte`.

Der KK-Katalog läuft über `scripts/import-kk.mjs`. Bestehende Artikel behalten Name, Text und Hauptbild. Neue Artikel starten mit `ausgeblendet`. Was keine Artikelnummer im KK-Katalog hat, wird ebenfalls `ausgeblendet`. Dateien und Adressen bleiben. Eine leere Gruppe zeigt „Demnächst“. Die Vorschau der neuen Artikel liegt unter `vorschau/neue-produkte/` und ist nicht im Menü verlinkt.

## Pages CMS

Die Anmeldung steht in `docs/editor-anleitung.md`. `.pages.yml` enthält die Bereiche Produkte und Aktuelles. Aktuelles behält zusätzlich `bildKlein`, `breite` und `hoehe`. Speichern führt die Dateien zusammen (`settings.content.merge`), damit der Katalogblock nicht verloren geht. Eine Fahrgestellnummer ist kein Feld.
