# Produkte per Agent

Verbindlich für jeden Agenten, der unter `site/content/produkte/` ein Produkt anlegt oder ändert. Die Regeln stammen aus `scripts/produkte-lib.mjs`, `scripts/generate-produkte.mjs`, `scripts/bilder.mjs`, `scripts/import-kk.mjs`, `.pages.yml` und den Dateien in `site/content/produkte/`. Was hier nicht steht, wird nicht geraten.

Ein Produkt ist eine Datei `site/content/produkte/<slug>.json`. `npm run produkte` (`scripts/generate-produkte.mjs`) schreibt daraus `produkt/<slug>/index.html`, die Kacheln in `kaufen/index.html`, `data/katalog.json` und `vorschau/neue-produkte/index.html`. Mieten, Kaufen und der Anfragekorb lesen dieselben Seiten.

Neuheit und Angebot bleiben in `site/content/aktuelles.json`. Die Produktdatei hat keinen Neuheit-Schalter.

## Ablauf

1. **Input sichten.** Fotos, Fließtext und Lieferanten-PDF auseinandernehmen. Nur übernehmen, was dort steht: Name, Artikelnummer, Maße, Gewicht, Kategorie, ob Miete, Kauf oder beides, ein öffentlich gemeinter Verkaufspreis, bei Anhängern die Eckdaten aus dem Fahrzeugschein. Einkaufspreise, Fahrgestellnummern und Kontaktdaten von Personen streichen, bevor etwas ins Repo kommt.
2. **Fehlendes erfragen.** Pflichtangaben, die der Input nicht hergibt, als Fragen an den Menschen zurückgeben. Nicht raten, nicht aus ähnlichen Artikeln kopieren, keine Zahl glätten. Offene Punkte bleiben offen, der Status bleibt `ausgeblendet`.
3. **JSON anlegen oder ändern.** Neue Datei `site/content/produkte/<slug>.json`. Beim Ändern den Slug nicht anfassen. Einen vorhandenen Block `katalog` stehen lassen und nicht von Hand umbauen. `settings.content.merge` in `.pages.yml` behält versteckte Felder beim Speichern im Editor.
4. **Bilder vorbereiten.** Neue Fotos nach `images/produkte/` als WebP ohne EXIF, siehe unten. Die Bildbeschreibung aus dem Foto formulieren, nicht aus einem Wunschnamen.
5. **Prüfskript.** `node scripts/pruefe-produkt.mjs site/content/produkte/<slug>.json`. Fehler beheben. Warnungen nur stehen lassen, wenn es eine dokumentierte Altlast ist. Danach `npm run produkte`, damit die HTML-Seite zum JSON passt. `npm run verify` muss grün sein, bevor der PR entsteht.
6. **PR mit Vorschau.** Ein PR, ein Produkt oder eine zusammengehörige Änderung. Die Seite `produkt/<slug>/index.html` liegt im PR und ist die Vorschau. Lokal im Browser öffnen: Bild, Name, Daten, Zubehörlinks. Die Kaufliste zeigt den Artikel erst bei `status` `verfuegbar` und `liste` `true`.
7. **Freigabe durch einen Menschen.** Der Agent setzt neue Produkte nicht auf `verfuegbar`. Ein Mensch prüft Text, Bild und Preis und stellt die Sichtbarkeit danach selbst um. Ein Merge auf `main` veröffentlicht die Testseite.

`vorschau/neue-produkte/` listet nur Dateien mit `herkunft` `kk-katalog`, die nicht `verfuegbar` sind. Dieses Feld nicht setzen, um dort zu erscheinen. Es gehört zum KK-Import. `data/freigabe-bloecke.json` teilt diese Neuimporte in Blöcke. Die Vorschau folgt der Datei und markiert offene Punkte. `npm run freigabe -- <nummer>` zeigt den Block und schreibt nichts. Erst `npm run freigabe -- <nummer> --schreiben` setzt `status` auf `verfuegbar` und erzeugt die Seiten neu. `liste` `false` bleibt, der Artikel fehlt dann weiter in der Kaufliste. Nicht-KK-Artikel und das Personenfoto zum Ständer 10077 fasst der Befehl nicht an. `scripts/kk-katalog.test.mjs` erwartet die Neuimporte ausgeblendet, bis ein freigegebener Block aus dieser Erwartung genommen wird.

## Felder

Gespeichert wird JSON. `true` und `false` sind Booleans, nicht die Wörter `"true"` und `"false"`. `null` bleibt `null`.

| Feld | Pflicht | Werte | Bedeutung |
| --- | --- | --- | --- |
| `name` | ja | Text | Überschrift auf der Seite und auf der Kachel. |
| `slug` | ja | `^[a-z0-9]+(?:-[a-z0-9]+)*$`, eindeutig, Dateiname gleich `site/content/produkte/<slug>.json` | Seitenadresse `produkt/<slug>/`. Nach dem ersten Speichern nicht ändern. |
| `artikelnummer` | nein | Text, eindeutig sobald gefüllt, sonst `""` | Nummer vom Lieferanten. KK-Nummern `10002`–`10077` nie erfinden. |
| `kategorie` | ja | eine der drei Hauptkategorien unten | Muss zur Unterkategorie passen. |
| `unterkategorie` | ja | einer der gespeicherten Werte unten | Steuert Kataloggruppe, `shop`, `kat` und den Standard-`abschnitt`. |
| `mieten` | ja | `true` oder `false` | Kunden können den Artikel mieten. Editor-Standard `false`. |
| `kaufen` | ja | `true` oder `false` | Kunden können den Artikel kaufen. Editor-Standard `true`. |
| `status` | ja | `verfuegbar`, `verkauft`, `ausgeblendet` | Nur `verfuegbar` erscheint in Kaufliste und `data/katalog.json`. Editor-Standard und Standard für neue Produkte: `ausgeblendet`. |
| `einzelstueck` | ja | `true` oder `false` | Nur bei einem bestimmten gebrauchten Anhänger `true`. Sonst `false`. |
| `preis` | nein | `null` oder Text wie `129,00 €` | Verkaufspreis. Sichtbar nur mit `preisAnzeigen` `true` oder bei einem gebrauchten Anhänger. |
| `preisAnzeigen` | nein | `true` oder `false`, Standard `false` | Schalter, damit der Preis auf der Seite steht. |
| `kurzbeschreibung` | nein | ein Satz | Text unter der Überschrift. Leer lassen, wenn der Input keinen Satz hergibt. |
| `kurzmass` | nein | Text, zum Beispiel `3,5 × 2,0 m · 14 kg` | Zeile auf der Kachel (`kicker`). Nur Maße, die belegt sind. |
| `beschreibung` | nein | Absätze, getrennt durch eine Leerzeile | `**fett**` und Zeilen, die mit `- ` beginnen, werden gesetzt. HTML wird escaped und nicht ausgeführt. |
| `technische_daten` | nein | Liste aus `{ "schluessel", "wert" }` | Tabelle. Keine Fahrgestellnummer, kein Einkaufspreis. |
| `bilder` | ja, sobald `seite` nicht `false` ist | Liste | Mindestens ein Bild mit `pfad`, `alt`, `breite`, `hoehe`. |
| `bilder[].pfad` | ja | Pfad ab der Wurzel | Keine `http`-Adresse. |
| `bilder[].alt` | ja | Text | Was auf dem Bild zu sehen ist. |
| `bilder[].breite`, `bilder[].hoehe` | ja | positive ganze Zahlen | Pixel der Datei. Neue Fotos: `1200` und `900`, die kleine Datei `640` und `480`. |
| `bilder[].klein` | ja bei neuen Dateien unter `images/produkte/` | Pfad | Die Variante mit `-640`. |
| `zubehoer` | nein | Liste von Slugs, ältere Einträge auch Artikelnummern | Andere Produkte. Die Produktseite verlinkt sie. |
| `varianten` | nein | Liste von Artikelnummern | Verwandte Ausführungen, nicht der Anzeigename. |
| `sortierung` | empfohlen | Zahl, Editor-Standard `1000` | Kleinere Zahl steht in der Kaufliste weiter vorn. |
| `abschnitt` | empfohlen | eine Überschrift aus der Liste unten | Gruppiert die Kaufliste. |
| `pdf` | nein | `https`-Adresse oder leer | Link auf ein Datenblatt. |
| `quelle` | nein | öffentliche URL oder `""` | Herkunft, zum Beispiel eine Produktseite des Lieferanten. Keine Einkaufspreise. Im Editor versteckt. |
| `liste` | gesetzt halten | `true` oder `false`, Standard `true` | `false` nimmt den Artikel aus der Kaufliste, auch wenn er `verfuegbar` ist. |
| `seite` | gesetzt halten | `true` oder `false`, Standard `true` | `false` erzeugt keine Seite unter `produkt/`. |
| `layout` | gesetzt halten | `standard`, `sammel`, `schild` | `schild` für einzelne Verkehrszeichen, `sammel` für die Gruppenkachel Verkehrsschilder, sonst `standard`. |
| `bildzuschnitt` | gesetzt halten | `klein`, `einzeln`, `keins` | `klein`, wenn `bilder[0].klein` gesetzt ist. `keins` bei SVG-Schildern. `einzeln`, wenn nur eine Breite vorliegt. |
| `bestellslug` | nur Schilder | zum Beispiel `schild:z123` | Bestellkürzel der einzelnen Zeichen. Im Editor versteckt. |
| `zgg`, `nutzlast`, `ladeflaeche`, `baujahr`, `tuevBis`, `zustand` | nur Anhänger | siehe unten | Sonst weglassen oder leer. |
| `hinweis` | nein | kurzer interner Text | Erscheint auf der Kachel der KK-Vorschau, zum Beispiel `Nur Foto`. Keine Geheimnisse. |
| `katalog` | nicht anlegen | Objekt | Bestehende Dateien tragen den Block, den die bisherige Logik erwartet. Neue Dateien lassen ihn weg. Der Generator baut den Eintrag aus der Unterkategorie. |
| `skripte` | nicht anlegen | Liste | Nur vorhandene Sonderfälle. Der Generator setzt sonst die Standardskripte. |
| `herkunft` | nicht setzen | `kk-katalog` nur aus dem KK-Import | Steuert `vorschau/neue-produkte/`. |

Es gibt auf dem Produkt kein Feld `art` für Miete oder Kauf. Dafür sind `mieten` und `kaufen` da. `art` in `scripts/produkte-lib.mjs` ist ein abgeleiteter Katalogwert (`katalog.attr.art`) bei manchen Unterkategorien, zum Beispiel `Schranken` oder `Hochlader`. Den setzt der Generator, wenn kein `katalog`-Block vorliegt. In Aktuelles bedeutet `art` etwas anderes (`miete`, `kauf`, `beides`) und gehört nicht in die Produktdatei.

## Haupt- und Unterkategorien

Gespeicherte Hauptkategorien, exakt so:

- `Bauzaun & Absperrgitter`
- `Verkehrsabsicherung & Schilder`
- `Anhänger`

Unterkategorie und die Felder, die `UNTERKATEGORIE` in `scripts/produkte-lib.mjs` daraus macht. `abschnitt` ist der Wert, den neue Dateien in `abschnitt` schreiben, außer eine andere Überschrift der Kaufliste ist fachlich richtiger (zum Beispiel Bauzaun `2,5 m` oder `Vorverzinkt` statt `2,0 m`).

| Unterkategorie | Hauptkategorie | abschnitt | kat | shop | abgeleitetes attr.art |
| --- | --- | --- | --- | --- | --- |
| `Bauzaun` | Bauzaun & Absperrgitter | `2,0 m` | `bauzaun` | `bauzaune` | |
| `Absperrgitter` | Bauzaun & Absperrgitter | `Gitter` | `verkehrssicherung` | `gitter` | |
| `Bodenleitschwellen` | Bauzaun & Absperrgitter | `Bodenleitschwellen` | `verkehrssicherung` | `verkehr` | `Betonschwellen` |
| `Schleusen` | Bauzaun & Absperrgitter | `Schleusen` | `verkehrssicherung` | `verkehr` | `Schleuse` |
| `Bühnen` | Bauzaun & Absperrgitter | `Bühnen` | `verkehrssicherung` | `verkehr` | `Bühne` |
| `Zaunzubehör` | Bauzaun & Absperrgitter | `Zubehör` | `bauzaun` | `zubehoer` | |
| `Türen & Tore` | Bauzaun & Absperrgitter | `Tore` | `bauzaun` | `tore` | |
| `Sichtschutz & Planen` | Bauzaun & Absperrgitter | `Sichtschutz` | `bauzaun` | `sichtschutz` | |
| `Verkehrsschilder` | Verkehrsabsicherung & Schilder | `Schilder` | `verkehrssicherung` | `schilder` | |
| `Absperrschranken` | Verkehrsabsicherung & Schilder | `Schranken` | `verkehrssicherung` | `verkehr` | `Schranken` |
| `Leitbaken` | Verkehrsabsicherung & Schilder | `Schranken` | `verkehrssicherung` | `verkehr` | `Baken` |
| `Schilder` | Verkehrsabsicherung & Schilder | `Schilder` | `verkehrssicherung` | `verkehr` | `Schilder` |
| `Gefahrzeichen` | Verkehrsabsicherung & Schilder | leer, `layout` `schild` | `verkehrssicherung` | `schilder` | Zeichen, nicht in der Kaufliste |
| `Vorschriftzeichen` | Verkehrsabsicherung & Schilder | leer, `layout` `schild` | `verkehrssicherung` | `schilder` | Zeichen, nicht in der Kaufliste |
| `Richtzeichen` | Verkehrsabsicherung & Schilder | leer, `layout` `schild` | `verkehrssicherung` | `schilder` | Zeichen, nicht in der Kaufliste |
| `Verkehrseinrichtungen` | Verkehrsabsicherung & Schilder | leer, `layout` `schild` | `verkehrssicherung` | `schilder` | Zeichen, nicht in der Kaufliste |
| `Zusatzzeichen` | Verkehrsabsicherung & Schilder | leer, `layout` `schild` | `verkehrssicherung` | `schilder` | Zeichen, nicht in der Kaufliste |
| `Hochlader` | Anhänger | `Anhänger` | `anhaenger` | `anhaenger` | `Hochlader` |
| `Planenanhänger` | Anhänger | `Anhänger` | `anhaenger` | `anhaenger` | `Planenanhänger` |
| `Kofferanhänger` | Anhänger | `Anhänger` | `anhaenger` | `anhaenger` | `Kofferanhänger` |
| `Fahrzeugtransporter` | Anhänger | `Anhänger` | `anhaenger` | `anhaenger` | `Fahrzeugtransporter` |
| `Kühlanhänger` | Anhänger | `Anhänger` | `anhaenger` | `anhaenger` | `Kühlanhänger` |

Die vier Zeichen-Unterkategorien haben in `UNTERKATEGORIE` das Kennzeichen `zeichen`. `produktAusImport` setzt dann `layout` `schild` und `liste` `false`. Neue einzelne Zeichen folgen demselben Muster, dazu `bestellslug` wie `schild:z123` und ein SVG unter `images/schilder/`.

Überschriften, die `ABSCHNITTE` in der Kaufliste kennt: `Bauzaun` (nur Titel), `2,0 m`, `2,5 m`, `Vorverzinkt`, `Sichtschutz`, `Tore`, `Füße`, `Zubehör`, `1,2 m`, `Verkehrssicherung` (nur Titel), `Schilder`, `Schranken`, `Gitter`, `Bodenleitschwellen`, `Schleusen`, `Bühnen`, `Anhänger`. Eine andere Überschrift erzeugt der Generator als eigenen Block. Dafür braucht es einen fachlichen Grund aus dem Input, keine freie Sortieridee.

## Seitenadresse und Artikelnummer

Slug: Kurzname, Bindestrich, normalisierte Artikelnummer. Kleinbuchstaben, Ziffern, Bindestrich. Eindeutig. Die Datei heißt genau so.

Normalisierung, dieselbe wie `nummerToken` in `scripts/pruefe-produkt.mjs`: trimmen, klein, Leerzeichen entfernen, Punkt zu Bindestrich. `10075` bleibt `10075`. `10002.1` wird `10002-1`. `Z 120` wird `z120`. `Z 121-10` wird `z121-10`.

Übliche Kurznamen aus `PREFIX` in `scripts/import-kk.mjs` und aus den bestehenden Dateien: `bauzaun`, `zubehoer`, `absperrung` (Gitter, Schleusen, Bühnen), `schwelle`, `tor`, `sichtschutz`, `schranke`, `schilderstand`, `schild`, bei Anhängern ohne Nummer der Typ selbst (`hochlader`, `planenanhaenger`, `kofferanhaenger`, `fahrzeugtransporter`, `kuehlanhaenger`). Ein zweites Produkt mit demselben Stamm bekommt `-2`, dann `-3`, so wie `freierSlug`.

Beispiele aus dem Bestand: `bauzaun-10075`, `zubehoer-10002-1`, `schild-z120`. Anhänger-Typen ohne Lieferantennummer bleiben bei `hochlader` und den Geschwistern. `artikelnummer` ist dort `""`.

KK-Lieferantennummern: die ganze Zahl vor dem Punkt von `10002` bis `10077` einschließlich, auch mit Nachpunkt wie `10069.13`. Diese Nummern stehen nur in der Datei, wenn sie auf dem Lieferantenbeleg stehen. Sonst `artikelnummer` leer lassen. Keine freie Nummer aus diesem Block vergeben, auch keine „nächste freie“. Nummern außerhalb des Blocks ebenfalls nur abschreiben, nie ausdenken. Doppelte Nummern weist das Prüfskript ab.

## Miete, Kauf, Sichtbarkeit, Einzelstück

`mieten` und `kaufen` sind unabhängig. Beides `true` kommt im Bestand oft vor. Nur Kauf ist `kaufen` `true` und `mieten` `false`. Der Generator bildet daraus `modi`: `kauf`, wenn `kaufen` nicht `false` ist, und `miete`, wenn `mieten` `true` ist.

`status` `ausgeblendet` und `verkauft` fehlen in der Kaufliste und in `data/katalog.json`. Die Adresse `produkt/<slug>/` bleibt, solange `seite` nicht `false` ist. Neue Produkte starten mit `ausgeblendet`, bis Text und Bild stimmen und ein Mensch freigibt. Dasselbe gilt für Artikel, die der KK-Import nicht im Katalog führt.

`einzelstueck` ist ein Boolean und bei normalen Kaufartikeln `false`. `true` meint einen bestimmten gebrauchten Anhänger, nicht „wir haben nur noch eins“. `preisSichtbar` in `scripts/produkte-lib.mjs` zeigt einen gesetzten Preis nur, wenn `preisAnzeigen` `true` ist, oder wenn die Kategorie `Anhänger` ist und `einzelstueck` `true` oder `zustand` `gebraucht` ist. Auf einem Bauzaun bleibt der Preis sonst „Preis auf Anfrage“, auch wenn `einzelstueck` gesetzt wäre. Das Prüfskript lässt `einzelstueck` `true` nur bei Anhängern zu.

## Abschnitt und Sortierung

`abschnitt` ist die Überschrift in `kaufen/index.html`. `sortierung` ordnet innerhalb des Bestands: kleinere Zahl weiter vorn. Neue Artikel mit unklarer Reihenfolge auf `1000` setzen und die Nachbarn nicht umnummerieren. Die Reihenfolge über den ganzen Katalog verschiebt nur ein Mensch.

`inDerListe` ist `liste === true` und `status === "verfuegbar"`. Ein ausgeblendetes Produkt kann `liste` `true` tragen und erscheint trotzdem nicht, bis es freigegeben wird.

## Zubehör, Varianten, Datenblatt

`zubehoer` speichert Slugs anderer Produkte. Ältere Einträge nennen die Artikelnummer, zum Beispiel `bauzaun-10045` verweist auf `10077`. Beides löst `verweisZiel` auf: zuerst Slug, dann Artikelnummer. Die Produktseite verlinkt den Namen. Ein Verweis auf eine unbekannte Nummer, ein leerer Eintrag oder ein Verweis auf das eigene Produkt ist ein Fehler. `seite` `false` am Ziel unterdrückt den Link im Generator, der Verweis muss trotzdem auf eine vorhandene Datei zeigen.

`varianten` sind Artikelnummern verwandter Ausführungen, dieselbe Auflösung.

`pdf` ist die `https`-Adresse eines Datenblatts oder leer. Der Generator zeigt sie unter Technische Daten als „Datenblatt (PDF)“. Kein lokales PDF mit Briefkopf, auf dem Personen stehen, ins Repo legen.

## Anhänger

Nur bei `kategorie` `Anhänger`. Sonst dürfen die Felder nicht gefüllt sein.

| Feld | Wert |
| --- | --- |
| `zustand` | `neu` oder `gebraucht`, sonst leer |
| `zgg` | zulässiges Gesamtgewicht als Text aus dem Schein, zum Beispiel so, wie er dort steht |
| `nutzlast` | Text aus dem Schein |
| `ladeflaeche` | Text, zum Beispiel `3,00 × 1,80 m` |
| `baujahr` | Text |
| `tuevBis` | Datum `JJJJ-MM-TT` |
| `einzelstueck` | `true` nur für dieses eine gebrauchte Fahrzeug |

`anhaengerZeilen` hängt gesetzte Werte an die technische Tabelle an, wenn dieselbe Bezeichnung dort noch nicht steht. Eine Fahrgestellnummer ist kein Feld und darf auch nicht in `technische_daten` oder im Fließtext stehen.

`data/anhaenger-eckdaten.js` enthält Platzhalter für die Mietkarten, keine gemessenen AMK-Angaben. Diese Zahlen nicht in die Produktdatei kopieren.

Die sechs Typdateien `hochlader`, `planenanhaenger`, `kofferanhaenger`, `fahrzeugtransporter`, `kuehlanhaenger` und `kuehlanhaenger-events` haben keine Artikelnummer, `status` `ausgeblendet`, `mieten` und `kaufen` beide `true`. Eckdaten bleiben leer, bis ein Schein vorliegt.

## Bilder

Neue Fotos:

- Ablage `images/produkte/<slug>.webp` und `images/produkte/<slug>-640.webp`
- Groß `1200×900`, klein `640×480`, Seitenverhältnis 4:3, Zuschnitt `cover` zentriert
- WebP, Qualität `82`, ohne EXIF und ohne GPS
- `alt` Pflicht, `breite` und `hoehe` die echten Pixel, `klein` der Pfad der kleinen Datei, `bildzuschnitt` `klein`

Befehl, wenn `sharp` installiert ist:

```
node scripts/bilder.mjs --wandeln --slug=bauzaun-10075 --datei=roh/foto.jpg
```

Das setzt das erste Bild der bestehenden Datei. Für ein neues Produkt die Datei vorher anlegen, sonst bricht der Befehl mit „Slug fehlt“ ab. JPG und PNG, die in `images/produkte/` liegen, schneidet `scripts/bilder-eingang.mjs` in der Action auf dieselben WebP-Maße und löscht die Rohdatei. Rohdateien nicht committen.

Obergrenze im Prüfskript: **500 KiB** (512000 Bytes) je Datei. Darüber ist es ein Fehler. Bestehende Produktbilder liegen darunter.

Altlasten, kein Fehler: Katalogfotos unter `images/kk/` bleiben in ihrem Ordner und werden nicht auf 4:3 beschnitten. Schilder bleiben SVG unter `images/schilder/`. Einzelne ältere Motive liegen direkt in `images/` oder unter `images/beispiel/`. Neue Fotos kommen dort nicht mehr hin. Die 4:3-Prüfung gilt für `images/produkte/*.webp`, nicht für diese Altpfade.

## Texte

Sachlich, Deutsch, kurz. `kurzbeschreibung` ist ein Satz. `beschreibung` übernimmt nur Absätze, die der Input hergibt, üblich wenige Absätze. Nichts ausschmücken, keine Superlative, die nicht in der Quelle stehen, keine technischen Daten und keine Preise erfinden. Fehlt der Text, bleiben `kurzbeschreibung` und `beschreibung` leer.

Maße in `kurzmass` mit Mittelpunkt trennen, wenn mehrere belegte Werte da sind: `3,5 × 2,0 m · 14 kg`.

## Verboten

Das Repo ist öffentlich. In keine Datei, keinen Dateinamen, keinen Commit und keinen PR-Text:

- Einkaufspreise, das Wort Einkaufspreis, die Abkürzung EK
- Fahrgestellnummern und VIN-ähnliche 17-stellige Codes
- Zugangsdaten, Passwörter, API-Keys, Tokens
- Personenbezogene Daten aus PDF oder Mail: Namen von Ansprechpartnern, private Telefonnummern, E-Mail-Adressen, Kundenadressen

Die öffentliche Adresse von AMK auf den bestehenden Seiten bleibt, wo sie schon steht. Sie wird nicht in Produktdateien kopiert.

## Prüfskript

```
node scripts/pruefe-produkt.mjs
node scripts/pruefe-produkt.mjs site/content/produkte/bauzaun-10075.json
```

Ohne Argumente alle Dateien unter `site/content/produkte/`. Mit Argumenten nur diese Dateien, Eindeutigkeit und Zubehör gegen den ganzen Bestand. Fehler auf stderr, Warnungen auf stdout, letzte Zeile `Produktprüfung: N Dateien, F Fehler, W Warnungen`. Exit-Code ungleich 0, sobald ein Fehler vorliegt. Warnungen allein lassen den Lauf grün. `scripts/build.mjs` hängt den Aufruf in `npm run verify` ein.

Fehler sind: fehlende Pflichtfelder, ungültige oder widersprüchliche Kategorie, Slug-Zeichen oder Dateiname, doppelter Slug, doppelte Artikelnummer, Zubehör oder Variante ohne Ziel, fehlende Bilddatei, fehlende Bildbeschreibung, Datei über 500 KiB, kein WebP (SVG ausgenommen), EXIF, neue Produktbilder nicht 4:3, fehlende kleine Datei unter `images/produkte/`, Preis weder leer noch im Format `129,00 €` oder `1.200,00 €`, Anhängerfelder oder `einzelstueck` `true` außerhalb von Anhängern, `zustand` außer `neu` und `gebraucht`, `tuevBis` kein Datum `JJJJ-MM-TT`, `pdf` keine `https`-Adresse, verbotene Feldnamen und die Muster von oben.

Warnung statt Fehler, dokumentierte Altlast: Die Seitenadresse enthält die normalisierte Artikelnummer nicht. Im Bestand sind das genau fünf Schilder, deren Slug die Zusatznummer kürzt. Neue Schilder übernehmen die volle Nummer.

| Datei | Artikelnummer | Slug heute | Token, der fehlt |
| --- | --- | --- | --- |
| `schild-z454` | `Z 454-20` | `schild-z454` | `z454-20` |
| `schild-z455` | `Z 455.1` | `schild-z455` | `z455-1` |
| `schild-z457` | `Z 457.1` | `schild-z457` | `z457-1` |
| `schild-z600` | `Z 600-30` | `schild-z600` | `z600-30` |
| `schild-z605` | `Z 605-10` | `schild-z605` | `z605-10` |

Diese fünf Warnungen bleiben, bis ein Mensch die Adressen bewusst ändert. Ein Agent ändert sie nicht nebenbei, weil sich `produkt/<slug>/` damit verschiebt.

## Checkliste

- Input gelesen, nichts ergänzt, was nicht darin steht
- Offene Pflichtangaben gefragt, nicht geraten
- Slug kleingeschrieben, eindeutig, Dateiname gleich Slug, Artikelnummer darin enthalten, sofern es eine gibt
- KK-Nummer `10002`–`10077` nur vom Beleg, sonst leer
- Haupt- und Unterkategorie ein Paar aus der Tabelle
- `mieten` und `kaufen` Booleans, `status` bei Neuem `ausgeblendet`
- `einzelstueck` `false`, außer es ist dieser eine gebrauchte Anhänger
- `abschnitt` und `sortierung` gesetzt, Nachbarn nicht umnummeriert
- Zubehör und Varianten zeigen auf vorhandene Produkte
- Datenblatt nur als `https`-Link
- Anhängerfelder nur am Anhänger, keine Fahrgestellnummer, keine Platzhalter aus `data/anhaenger-eckdaten.js`
- Bilder WebP 4:3, 1200×900 und 640×480, Qualität 82, ohne EXIF, unter 500 KiB, `alt` gesetzt
- Kein Einkaufspreis, kein Token, keine personenbezogenen Daten
- `node scripts/pruefe-produkt.mjs` ohne Fehler
- `npm run produkte` und `npm run verify`
- PR enthält die JSON-Datei, die Bilder und `produkt/<slug>/index.html`
- Sichtbarkeit bleibt `ausgeblendet`, bis ein Mensch freigibt

## Beispiel Kaufprodukt

Quelle `site/content/produkte/bauzaun-10075.json`. Kauf und Miete, Status im Bestand bereits `verfuegbar`, weil der Artikel freigegeben ist. Ein neu angelegtes Produkt startet mit `ausgeblendet`. Die Datei im Repo enthält zusätzlich `skripte` und `katalog`. Beides nicht abschreiben. `katalog` wiederholt Name, Text und Bild für die ältere Kauflogik. `quelle` darin ist die Bildherkunft, `rechte` die Freigabe des Lieferantenfotos.

```json
{
  "artikelnummer": "10075",
  "name": "Bauzaun Profi 3,5 × 2,0 m",
  "slug": "bauzaun-10075",
  "kategorie": "Bauzaun & Absperrgitter",
  "unterkategorie": "Bauzaun",
  "mieten": true,
  "kaufen": true,
  "status": "verfuegbar",
  "einzelstueck": false,
  "preis": null,
  "kurzbeschreibung": "Offenes Gitterfeld. Vollfeuerverzinkt.",
  "kurzmass": "3,5 × 2,0 m · 14 kg",
  "beschreibung": "10075 ist das Spitzenmodell der Bauzäune in 2000 mm Höhe und 3500 mm Länge. Die relativ leichte Konstruktion bietet eine hervorragende Mobilität, ohne dass die Stabilität und Robustheit darunter leidet.\n\nDie Version 10075 verfügt über Haken-Ösen-Befestigungen und ist vollfeuerverzinkt.",
  "technische_daten": [
    { "schluessel": "Querrohr", "wert": "28 x 1.1 mm" },
    { "schluessel": "Standrohr", "wert": "40 x 1.1 mm" },
    { "schluessel": "horizontaler Draht", "wert": "3 mm" },
    { "schluessel": "vertikaler Draht", "wert": "3 mm" },
    { "schluessel": "Maschenweite", "wert": "100 x 300" },
    { "schluessel": "Gewicht", "wert": "14 kg" }
  ],
  "bilder": [
    {
      "pfad": "images/kk/bauzaun-10075.webp",
      "alt": "Bauzaun Profi 3,5 × 2,0 m",
      "breite": 1200,
      "hoehe": 675,
      "klein": "images/kk/bauzaun-10075-640.webp"
    },
    {
      "pfad": "images/produkte/bauzaun-10075-kk-1.webp",
      "alt": "Mobilzaun Profi Business 3.5 x 2.0 vollfeuerverzinkt",
      "breite": 1200,
      "hoehe": 900,
      "klein": "images/produkte/bauzaun-10075-kk-1-640.webp"
    }
  ],
  "zubehoer": [],
  "varianten": [],
  "sortierung": 0,
  "quelle": "https://kkservice.de/2m-zaune/",
  "abschnitt": "2,0 m",
  "liste": true,
  "seite": true,
  "layout": "standard",
  "bildzuschnitt": "klein"
}
```

Das erste Bild liegt unter `images/kk/` und ist 1200×675. Das ist die Altlast des Katalogimports. Das zweite Bild liegt unter `images/produkte/` und ist 4:3. Ein neues Foto folgt dem zweiten Muster und ersetzt den KK-Pfad nicht nachträglich.

Zubehör als Artikelnummer steht zum Beispiel in `bauzaun-10045`: der Eintrag `10077` zeigt auf das Produkt mit dieser Nummer.

## Beispiel Mietanhänger

Quelle `site/content/produkte/hochlader.json`. Typkarte ohne Artikelnummer, Miete und Kauf beide an, noch `ausgeblendet`, `einzelstueck` `false`. Die Anhängerfelder fehlen in der Datei, weil kein Schein hinterlegt ist. Sie bleiben leer. Die Datei im Repo enthält zusätzlich `katalog` mit `attr.art` `Hochlader`. Diesen Block nicht neu schreiben.

```json
{
  "artikelnummer": "",
  "name": "Hochlader",
  "slug": "hochlader",
  "kategorie": "Anhänger",
  "unterkategorie": "Hochlader",
  "mieten": true,
  "kaufen": true,
  "status": "ausgeblendet",
  "einzelstueck": false,
  "preis": null,
  "kurzbeschreibung": "Offener Anhänger mit Bordwänden.",
  "kurzmass": "",
  "beschreibung": "",
  "technische_daten": [],
  "bilder": [
    {
      "pfad": "images/anhaenger-offen.webp",
      "alt": "Offener Hochlader mit Bordwänden",
      "breite": 720,
      "hoehe": 481
    }
  ],
  "zubehoer": [],
  "varianten": [],
  "sortierung": 69,
  "quelle": "",
  "abschnitt": "Anhänger",
  "liste": true,
  "seite": true,
  "layout": "standard",
  "bildzuschnitt": "einzeln"
}
```

Ein einzelner gebrauchter Hänger, den ein Mensch neu aufnimmt, bekommt eine eigene Datei, sobald Name und Scheindaten vorliegen. `slug` zum Beispiel `hochlader-amk-01`, nur wenn keine Lieferantennummer existiert und der Slug frei ist. `zustand` `gebraucht`, `einzelstueck` `true`, `status` `ausgeblendet`, `preis` nur wenn der Verkaufspreis genannt wurde und im Format `129,00 €` vorliegt. `zgg`, `nutzlast`, `ladeflaeche`, `baujahr` und `tuevBis` nur als Abschrift. Das Bild dann unter `images/produkte/`, nicht als weitere Kopie von `images/anhaenger-offen.webp`.
