# Redaktion

Die Anmeldung liegt unter `/admin/` und öffnet [Pages CMS](https://app.pagescms.org/github/pengelhard/amk-engelhardt/main) für den Branch `main`. In der Seitenleiste stehen **Produkte** und **Aktuelles**. Speichern macht einen Commit. Die Action `.github/workflows/site.yml` prüft den Stand und veröffentlicht die Testseite. Ein zweiter Build direkt aus dem Branch ist nicht vorgesehen.

Keine Einkaufspreise und keine Fahrgestellnummer. Beides hat kein Feld. Das Repository ist öffentlich.

## Produkt anlegen

1. Anmelden, Bereich Produkte, neuer Eintrag.
2. **Name**, **Seitenadresse** (hinterer Teil der Adresse, kleine Buchstaben, Ziffern, Bindestrich, zum Beispiel `bauzaun-10075`), **Hauptkategorie** und **Unterkategorie**. Die **Sichtbarkeit** steht bei einem neuen Produkt auf Ausgeblendet. Auf Verfügbar stellen, wenn der Artikel in der Liste erscheinen soll.
3. Bild hochladen, wie unten in drei Schritten.
4. Speichern. Die Seitenadresse wird die Datei `content/produkte/<adresse>.json` und die Seite `produkt/<adresse>/`. Nach dem ersten Speichern die Seitenadresse nicht mehr ändern.

**Satz unter der Überschrift** ist ein kurzer Satz auf der Produktseite. **Zeile auf der Kachel** ist das kurze Maß, zum Beispiel 3,5 × 2,0 m · 14 kg. **Ausführliche Beschreibung:** Absätze durch eine Leerzeile. Fett als `**so**`. Eine Liste ist eine Zeile je Punkt und beginnt mit `- `.

**Passendes Zubehör:** andere Produkte aus der Liste wählen. Auf der Produktseite werden das Links. Ältere Einträge dürfen noch Artikelnummern enthalten. **Andere Größen oder Varianten** sind Artikelnummern, nicht der Anzeigename.

**Zum Mieten anbieten** und **Zum Kaufen anbieten** sind zwei getrennte Schalter. Kaufen ist meist an.

## Bild hochladen

1. Produkt öffnen. Bei **Bilder** auf **Eintrag hinzufügen**. Ohne diesen Eintrag gibt es kein Feld zum Hineinziehen.
2. Die Datei (JPG, PNG oder WebP) ins Feld **Bild** ziehen oder über Auswählen aus der Mediathek **Produktbilder** wählen. Bei **Bildbeschreibung** kurz schreiben, was auf dem Bild zu sehen ist.
3. Speichern. Die Datei liegt in `images/produkte/`. Der Lauf danach schneidet auf WebP im Verhältnis 4:3 zu, entfernt EXIF und trägt Breite, Höhe und die kleine Datei ein. Das kann kurz dauern. Diese drei Angaben nicht selbst ausfüllen.

## Produkt kopieren

In der Liste oder im geöffneten Produkt **Duplizieren** wählen. Pages CMS legt einen Entwurf mit demselben Inhalt an. Vor dem Speichern die **Seitenadresse** neu vergeben, sonst kollidiert sie mit dem Original. Name und Artikelnummer anpassen. **Sichtbarkeit** auf Ausgeblendet lassen, bis Bild und Text stimmen. Dann speichern.

## Verkauft markieren

Produkt öffnen, **Sichtbarkeit** auf Verkauft, speichern. Der Artikel verschwindet aus der Kaufliste. Ausgeblendet nimmt ihn ebenfalls aus der Liste, ohne ihn als verkauft zu führen.

## Angebot anlegen

Bereich Aktuelles, neuer Eintrag.

- Typ `Angebot`
- **Auf der Kachel zeigen:** Nur Miete, Nur Kauf oder Miete und Kauf
- Angebotspreis, optional Streichpreis. Beides nur bei Angebot ausfüllen
- Badge-Text und Freitext
- optional das verknüpfte Produkt (Seitenadresse, zum Beispiel `bauzaun-10075`)
- Gültig von und gültig bis, nur bei Angebot ausfüllen. Der letzte Tag zählt noch. Danach blendet die Seite den Eintrag aus. Ein täglicher Lauf räumt das auch ohne neuen Commit auf.
- Bild und Bildbeschreibung
- Sichtbar anlassen

Der Preis steht nur auf Kacheln vom Typ Angebot.

## Anhänger

Ganz unten am Produkt, nur bei Anhängern ausfüllen, sonst leer lassen: **Gebraucht und einzeln**, **Zustand** (`neu` oder `gebraucht`), **zGG**, **Nutzlast**, **Ladefläche**, **Baujahr**, **TÜV bis**. Der Preis erscheint bei gebraucht, bei Gebraucht und einzeln, oder wenn **Preis auf der Seite zeigen** gesetzt ist. Sonst steht „Preis auf Anfrage“. Die Fahrgestellnummer wird nicht erfasst.

## Eigenes Login für AMK

Noch nicht eingerichtet und niemand eingeladen. Zwei Wege, später durch Peter:

1. GitHub-Konto von AMK als Person mit Schreibrecht auf `pengelhard/amk-engelhardt`. Anmeldung in Pages CMS mit diesem Konto, Branch `main`.
2. Oder in Pages CMS unter Collaborators die E-Mail einladen. Dann braucht es kein GitHub-Konto. Die Person sieht nur die Bereiche aus `.pages.yml` und ändert die Konfiguration nicht.

Die Einladung nicht versenden, bevor Peter es sagt.
