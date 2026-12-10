# Server einrichten (Cloudflare, kostenlos)

Der Server liegt im Ordner `server/`. Er macht Accounts, Packs, Sammlung, Profil/Vitrine, Freunde, Chats und Tausch.
Kosten: Gratis-Tarif von Cloudflare (Workers + D1-Datenbank), keine Kreditkarte nötig.

## 1. Worker aus dem GitHub-Repository anlegen
1. dash.cloudflare.com → **Workers & Pages** → **Erstellen** (Create).
2. **Repository importieren** / „Import a repository“ wählen und GitHub verbinden. Nur das Repository **Brainrot-TCG** freigeben.
3. Einstellungen:
   - Projekt-/Worker-Name: **brainrot-tcg** (muss genau so heißen)
   - **Root directory** (Stammverzeichnis): **server**
   - Build command: leer lassen
   - Deploy command: `npx wrangler deploy` (Standard)
   - Branch: **main**
4. Speichern & bereitstellen. Die Datenbank „brainrot-tcg“ wird beim ersten Deploy automatisch angelegt.
5. Die Adresse des Workers notieren, aktuell `https://brainrot-tcg.brainrotgame.workers.dev`.
   Test: Adresse im Browser öffnen → `{"name":"Brainrot-TCG Server","ok":true}`.

Falls die Bezeichnungen im Dashboard anders aussehen: Screenshot an Claude schicken.

## 2. Admin-Passwort als Secret hinterlegen (VOR dem Registrieren!)
Workers & Pages → **brainrot-tcg** → **Settings** → **Variables and Secrets** → **Add**
- Typ: **Secret**
- Name: `ADMIN_PASSWORD`
- Wert: dein Admin-Passwort
- **Deploy** klicken.

Nur wer sich als **Freakmaster** mit genau diesem Passwort registriert, wird Admin. Das Passwort steht nirgends im (öffentlichen) Code.

## 3. Adresse ins Spiel eintragen
In `js/config.js`: `window.TCG_API = 'https://brainrot-tcg.brainrotgame.workers.dev';`
(Macht Claude, sobald du die Adresse schickst.)

## Wartung
- Jeder Push auf `main` mit Änderungen in `server/` aktualisiert den Server automatisch.
- Gratis-Grenzen pro Tag (reichen für Freunde locker): 100.000 Anfragen, 5 Mio. gelesene / 100.000 geschriebene Datenbankzeilen. Wird eine überschritten, gibt es bis 1 Uhr nachts (Winterzeit) Fehlermeldungen – Kosten entstehen keine.
