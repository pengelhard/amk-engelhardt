# Engine

`engine/` ist das Gerüst. Es kennt die konkrete Firma nicht: Name, Adresse, Telefon, Texte, Farben und Produkte kommen aus `site/`.

Eine neue Seite entsteht, indem `site/` ersetzt wird. `engine/` bleibt liegen.

## Schichten

- `site/brand.json` schaltet Module, Formular, Preise und Indexierung.
- `site/texte.json` liefert die Beschriftungen.
- `site/theme/tokens.css` ist die einzige Datei mit Farbwerten.
- `site/taxonomie.json` beschreibt Welten, Gruppen und den Rechner.
- `site/content/` enthält die Inhalte.
- `engine/build/build.mjs` schreibt `dist/`.
- `engine/admin/` ist der reservierte Einstieg `/admin/`, noch ohne Anmeldung.

## Fünf Haken

1. **Module.** `brand.json` → `modul` blendet Katalog, Mieten, Kaufen, Suche, Anfragekorb, Aktuelles und den Verwaltungslink aus. Die Shell liest nur diese Schalter.
2. **Formular.** `brand.json` → `formular.typ` ist `mailto`, `api` oder `webhook`. Der Versand läuft über `engine/js/form-adapter.js`.
3. **Preise.** `preiseAnzeigen` lässt Preise zu. Aus heißt: der Wortlaut aus `texte.json` (`preis`).
4. **Indexierung.** `indexieren` steuert `noindex`, `robots.txt` und die Sitemap. Solange es aus ist, sperrt `robots.txt` die ganze Seite. Ist es an, sperrt `robots.txt` nur `/admin/`.
5. **Texte.** Jede sichtbare Beschriftung, die das Gerüst braucht, steht in `texte.json`.

## Korb und Produktaktion

`engine/js/core/cart.js` ist der einzige Schreibweg (`window.CART`). Karte, Panel und Produktseite nutzen dieselbe Aktion in `engine/js/modules/product-actions.js`. Das Panel (`engine/js/modules/panel.js`) ist auf dem Handy ein Blatt von unten, ab 800 px ein Seitenblatt. Die Adresse wird per `pushState` zur Produktseite; Zurück, Esc und × schließen es.

Standardmengen kommen aus `bestellarten` am Produkt (`standard`), nicht aus verstreutem Skript.
