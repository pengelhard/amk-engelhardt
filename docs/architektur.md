# Zwei Schichten

`engine/` ist das Gerüst: Tokens, Shell, Korb, Katalog, Panel, Produktaktion, Suche, Formular-Adapter und der Build nach `dist/`.
`site/` ist die konkrete Seite: `brand.json`, `texte.json`, `taxonomie.json`, Inhalte und das Farbschema.

Ein Merge auf `main` veröffentlicht `dist/`. Die Quellen unter `site/content/` bleiben im Repository.
Produktseiten erzeugt der Build. Die Vorschau `vorschau/neue-produkte/` bleibt die Arbeitsliste der Redaktion.

Eine weitere Website nutzt dieselbe `engine/` und eine eigene `site/`. `engine/README.md` beschreibt den Ablauf.

## Schalter

Alles, was eine andere Seite umbenennen oder abschalten will, steht in `site/brand.json` und `site/texte.json`.

- `modul` blendet Katalog, Mieten, Kaufen, Suche, Anfragekorb, Aktuelles und den Verwaltungslink aus.
- `formular.typ` ist `mailto`, `api` oder `webhook`. Der Adapter liegt in `engine/js/form-adapter.js`.
- `preiseAnzeigen` lässt Preise zu. Aus heißt: der Text aus `texte.json`.
- `indexieren` steuert `noindex`, `robots.txt` und die Sitemap. Ist der Schalter an, bleibt `/admin/` gesperrt.
- Beschriftungen kommen aus `texte.json`.

## Katalog, Panel, Produkt, Korb

Mieten und Kaufen sind dieselbe Hülse. `engine/js/modules/catalog.js` liest `dist/data/catalog.json`.
Ein Klick auf Bild oder Name öffnet das Panel. Dieselbe Aktion liegt auf der Karte, im Panel und auf der Produktseite und schreibt nur über `engine/js/core/cart.js`.
Die Produktseite bleibt der direkte Aufruf. Zurück aus dem Panel kehrt zur Liste zurück.
`bestellarten` am Produkt setzen die Startmenge. Beim Bauzaun ist das ein Einzelfeld; der Komplett-Ständer startet bei 0.
`engine/admin/` ist nur der reservierte Einstieg, ohne Anmeldung.

## Prüfung

`npm run verify` baut `dist/` und prüft unter anderem Kontrast der Token-Paare, dass `engine/` keine Markenwörter enthält, und die Parität von Mieten und Kaufen im Browser.
