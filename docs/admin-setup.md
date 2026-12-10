# Admin-Schaltzentrale

Stufe 1: unter `/admin/` schaltet man Produkte (sichtbar, Mieten, Kaufen, Kategorie) und veröffentlicht alle offenen Änderungen in **einem** Commit auf `main`. Die öffentliche Website lädt dafür kein zusätzliches Skript. Pages CMS bleibt der Notausgang unter `/admin/cms/` und unter https://app.pagescms.org/github/pengelhard/amk-engelhardt/main.

Die API liegt in `functions/api/admin/` und läuft als Cloudflare Pages Functions. GitHub Pages liefert nur die statische Oberfläche aus. Login, Verlauf und Veröffentlichen antworten, sobald das Projekt bei Cloudflare Pages hängt.

## Cloudflare Pages

- Build-Befehl: `node scripts/build.mjs && node scripts/angebote.mjs dist`
- Ausgabeverzeichnis: `dist`
- Der Ordner `functions/` bleibt im Projektroot. Cloudflare baut ihn neben `dist`, er wird nicht in das Seitenpaket kopiert.
- `/admin/` und `/api/admin/` senden `X-Robots-Tag: noindex, nofollow` (`_headers` und `functions/_middleware.js`). Die Seite selbst trägt `<meta name="robots" content="noindex, nofollow">`.

## Secrets

Im Cloudflare-Projekt als verschlüsselte Variablen setzen, nicht ins Repo schreiben:

| Name | Inhalt |
| --- | --- |
| `ADMIN_SESSION_SECRET` | Langer Zufallswert, mindestens 16 Zeichen. HMAC-Schlüssel für das Session-Cookie. |
| `ADMIN_USERS_JSON` | JSON-Array der Benutzer. |
| `GITHUB_TOKEN` | Fine-grained PAT mit `contents: write` nur für `pengelhard/amk-engelhardt`. |

Optional, sonst gelten die Defaults: `GITHUB_REPO` = `pengelhard/amk-engelhardt`, `GITHUB_BRANCH` = `main`.

Beispiel für `ADMIN_USERS_JSON` (die Hashes ersetzt das Skript unten, Rollen `redaktion` für Michael und `admin` für Peter):

```json
[
  {"id":"michael","name":"Michael Engelhardt","role":"redaktion","passwordHash":"pbkdf2$100000$<saltHex>$<hashHex>"},
  {"id":"peter","name":"Peter Engelhard","role":"admin","passwordHash":"pbkdf2$100000$<saltHex>$<hashHex>"}
]
```

Die Anmeldung bietet diese beiden Namen an. „Anderer Benutzername“ schickt die `id` aus diesem JSON.

Secret anlegen, falls die Wrangler-CLI genutzt wird:

```bash
npx wrangler pages secret put ADMIN_SESSION_SECRET
npx wrangler pages secret put ADMIN_USERS_JSON
npx wrangler pages secret put GITHUB_TOKEN
```

Einen Session-Schlüssel erzeugen:

```bash
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

## Passwort-Hash

```bash
node scripts/admin-hash-password.mjs 'hier-das-passwort'
```

Die Ausgabe hat die Form `pbkdf2$100000$<saltHex>$<hashHex>` (SHA-256, 100.000 Iterationen, 16 Byte Salt). Sie kommt nur auf die Konsole und gehört in `ADMIN_USERS_JSON`, nicht in eine Datei im Repo.

## Was die API schreibt

Ein Klick auf „Jetzt veröffentlichen“ macht einen Commit über die GitHub Git Data API: Blobs, Tree, Commit, dann `PATCH` auf `refs/heads/main`. Die Nachricht lautet `Admin: <Kurzfassung> (<Name>)`. Dadurch startet ein einzelner Seiten-Build. Die Live-Seite zieht den Stand in etwa 30–60 Sekunden nach.

Die schnellen Schalter ändern nur `status`, `mieten`, `kaufen`, `kategorie` und `unterkategorie` in `site/content/produkte/<slug>.json`. Ein sichtbares Produkt (`verfuegbar`) braucht Mieten oder Kaufen. Kategorie und Unterkategorie müssen in `site/taxonomie.json` stehen.

Stufe 2 hängt am selben Knopf und am selben Commit. Der Entwurf kann zusätzlich enthalten:

- neue und bearbeitete Produkte (Name, Texte, Technik, Zubehör, Anhängerfelder, Papierkorb)
- WebP-Bilder unter `images/produkte/<slug>.webp` und `images/produkte/<slug>-640.webp` (4:3, höchstens 500 KiB, ohne EXIF; der Zuschnitt passiert im Browser)
- Unterkategorien in `site/taxonomie.json` (anlegen, umbenennen, sortieren, löschen, umhängen)
- `site/content/aktuelles.json` für Aktuelles und Angebote
- bestehende Schlüssel in `site/texte.json` für Beschriftungen

`site/brand.json` bleibt außen vor. `indexieren` und `preiseAnzeigen` ändern sich hier nicht. Eine Unterkategorie mit Produkten lässt sich nicht löschen. Umbenennen und Umhängen gehen bis 40 Produkte, damit der eine Commit durchläuft. Der Papierkorb setzt `papierkorb` und `ausgeblendet`. Solange Zubehör oder Aktuelles auf das Produkt zeigt, lehnt der Server ab, außer die Anfrage löst diese Verknüpfungen. `data/admin-bezuege.json` hält dafür die Verweise fest und wird im selben Commit mitgeschrieben.

Stufe 3 öffnet denselben Entwurf auf der Website. In der Schaltzentrale steht **Website im Admin-Modus öffnen**. Der Link setzt `?admin=1`. Die öffentliche Seite lädt `admin/overlay.js` erst dann, und nur wenn `/api/admin/me` mit `authenticated: true` antwortet. Ein 401 leitet nicht zur Anmeldung um. Ohne diesen Schalter und ohne die Session-Marke `schaltzentrale` bleibt die Seite für Besucher unverändert, auch auf GitHub Pages, wo die Admin-API fehlt. Die Leiste veröffentlicht über denselben Endpunkt `/api/admin/publish`. Mehrfachauswahl und die Reihenfolge schreiben `status`, Kategorie und `sortierung` in denselben Entwurf. Fotos zu Aktuelles nutzen denselben WebP-Zuschnitt und landen unter `images/aktuelles/`.
