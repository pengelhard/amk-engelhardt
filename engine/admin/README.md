# Verwaltung

Dieser Ordner ist der Platz für eine spätere Bearbeitung der Seitendaten.
Eine Anmeldung und ein Server gehören nicht dazu.

Die Daten liegen als JSON unter `site/` und folgen den Schemas in `engine/schema/`.
Die Route `/admin/` bleibt reserviert. Solange `indexieren` aus ist, sperrt `robots.txt` die ganze Seite.
Ist `indexieren` an, sperrt `robots.txt` nur `/admin/`.
