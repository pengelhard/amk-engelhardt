# Zwei Schichten

`engine/` ist das Gerüst: Tokens, Shell, Korb, Suche, Formular-Adapter und der Build nach `dist/`.
`site/` ist die konkrete Seite: `brand.json`, `texte.json`, `taxonomie.json`, Inhalte und das Farbschema.

Ein Merge auf `main` veröffentlicht `dist/`. Die Quellen unter `site/content/` bleiben im Repository.
Produktseiten erzeugt der Build. Die Vorschau `vorschau/neue-produkte/` bleibt die Arbeitsliste der Redaktion.

## Schalter

Alles, was eine andere Seite umbenennen oder abschalten will, steht in `site/brand.json` und `site/texte.json`.

- `modul` blendet Katalog, Mieten, Kaufen, Suche, Anfragekorb, Aktuelles und den Verwaltungslink aus.
- `formular.typ` ist `mailto`, `api` oder `webhook`. Der Adapter liegt in `engine/js/form-adapter.js`.
- `preiseAnzeigen` lässt Preise zu. Aus heißt: der Text aus `texte.json`.
- `indexieren` steuert `noindex`, `robots.txt` und die Sitemap.
- Beschriftungen kommen aus `texte.json`.

## Katalog

Mieten und Kaufen sind dieselbe Hülse. `engine/js/modules/catalog.js` liest `dist/data/catalog.json`. Gruppen, Texte und der Rechner kommen aus `site/taxonomie.json` und `site/texte.json`.
`engine/admin/` ist nur der reservierte Einstieg, ohne Anmeldung.
