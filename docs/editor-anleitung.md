# Redaktion

Die Anmeldung liegt unter `/admin/` und öffnet [Pages CMS](https://app.pagescms.org/github/pengelhard/amk-engelhardt/main) für den Branch `main`. In der Seitenleiste stehen **Produkte** und **Aktuelles**. Speichern macht einen Commit. Die Action `.github/workflows/site.yml` prüft den Stand und veröffentlicht die Testseite. Ein zweiter Build direkt aus dem Branch ist nicht vorgesehen.

Bilder lassen sich ins Bildfeld ziehen. JPG und PNG schneidet die Action auf WebP im Verhältnis 4:3 zu und entfernt EXIF. Bis der Lauf durch ist, kann das kurz dauern.

Keine Einkaufspreise und keine Fahrgestellnummer. Beides hat kein Feld. Das Repository ist öffentlich.

## Produkt anlegen

1. Anmelden, Bereich Produkte, neuer Eintrag.
2. Name, Adresse (kleine Buchstaben, Ziffern, Bindestrich), Kategorie, Unterkategorie, Status `verfuegbar`.
3. Bild hineinziehen, Bildbeschreibung ausfüllen.
4. Speichern. Die Adresse wird die Datei `content/produkte/<adresse>.json` und die Seite `produkt/<adresse>/`.

Beschreibung: Absätze durch eine Leerzeile. Fett als `**so**`. Eine Liste ist eine Zeile je Punkt und beginnt mit `- `.

Zubehör: im Feld Zubehör die anderen Produkte aus der Liste wählen. Auf der Produktseite werden das Links. Ältere Einträge dürfen noch Artikelnummern enthalten.

## Produkt kopieren

In der Liste oder im geöffneten Produkt **Duplizieren** wählen. Pages CMS legt einen Entwurf mit demselben Inhalt an. Vor dem Speichern die Adresse ändern, sonst kollidiert sie mit dem Original. Name und Artikelnummer anpassen. Status zuerst `ausgeblendet` lassen, bis Bild und Text stimmen. Dann speichern.

## Verkauft markieren

Produkt öffnen, Status `verkauft`, speichern. Der Artikel verschwindet aus der Kaufliste. `ausgeblendet` nimmt ihn ebenfalls aus der Liste, ohne ihn als verkauft zu führen.

## Angebot anlegen

Bereich Aktuelles, neuer Eintrag.

- Typ `Angebot`
- Angebotspreis, optional Streichpreis
- Badge-Text und Freitext
- optional das verknüpfte Produkt (Adresse, zum Beispiel `bauzaun-10075`)
- Gültig von und gültig bis. Der letzte Tag zählt noch. Danach blendet die Seite den Eintrag aus. Ein täglicher Lauf räumt das auch ohne neuen Commit auf.
- Bild und Bildbeschreibung
- Sichtbar anlassen

Der Preis steht nur auf Kacheln vom Typ Angebot. Bei anderen Typen das Preisfeld leer lassen.

## Anhänger

Am Produkt, Kategorie Anhänger: zGG, Nutzlast, Ladefläche, Baujahr, TÜV bis, Zustand (`neu` oder `gebraucht`) und Preis. Der Preis erscheint bei `gebraucht` oder wenn „Preis anzeigen“ gesetzt ist. Sonst steht „Preis auf Anfrage“. Die Fahrgestellnummer wird nicht erfasst.

## Eigenes Login für AMK

Noch nicht eingerichtet und niemand eingeladen. Zwei Wege, später durch Peter:

1. GitHub-Konto von AMK als Person mit Schreibrecht auf `pengelhard/amk-engelhardt`. Anmeldung in Pages CMS mit diesem Konto, Branch `main`.
2. Oder in Pages CMS unter Collaborators die E-Mail einladen. Dann braucht es kein GitHub-Konto. Die Person sieht nur die Bereiche aus `.pages.yml` und ändert die Konfiguration nicht.

Die Einladung nicht versenden, bevor Peter es sagt.
