# App aufs iPhone bringen (GitHub Pages)

Einmalig ca. 15 Minuten. Am einfachsten am Mac, weil man dort ganze Ordner hochladen kann.

## 1. Projekt hochladen

1. ZIP-Datei `gen1-app.zip` auf dem Mac entpacken. Du bekommst einen Ordner mit `index.html`, `lab.html`, `css/`, `js/`, `data/`, `artworks/` usw.
2. Auf github.com anmelden → oben rechts **+** → **New repository**.
3. Name: `gen1` (oder beliebig). Sichtbarkeit: **Public** – mit dem kostenlosen Konto funktioniert GitHub Pages nur mit öffentlichen Repositories.
4. **Create repository** tippen.
5. Auf der leeren Seite den Link **uploading an existing file** anklicken.
6. Den **Inhalt** des entpackten Ordners (alle Dateien und Unterordner, nicht den Ordner selbst) in das Fenster ziehen.
7. Unten **Commit changes** klicken und warten, bis alles hochgeladen ist.

Wichtig: Die Datei `.nojekyll` muss mit hochgeladen werden. Sie ist versteckt – im Finder mit **⌘ + ⇧ + .** (Cmd + Shift + Punkt) sichtbar machen.

## 2. Als Webseite freischalten

1. Im Repository oben **Settings** → links unter „Code and automation“ **Pages**.
2. Unter **Build and deployment** → **Source**: **Deploy from a branch**.
3. Branch: **main**, Ordner: **/ (root)** → **Save**.
4. Ein paar Minuten warten (bis zu 10). Oben auf der Pages-Seite erscheint die Adresse, z. B. `https://deinname.github.io/gen1/`.

## 3. Aufs iPhone

1. Die Adresse in **Safari** öffnen.
2. **Teilen** (Quadrat mit Pfeil) → **Zum Home-Bildschirm** → **Hinzufügen**.
3. Die App ab jetzt nur über das Icon starten – dann läuft sie im Vollbild.
4. Einmal ⚙ → **Bewegungssensor aktivieren** → Erlauben. Danach kippen die Karten auch, wenn du das Handy bewegst.

## 4. Neue Bilder oder Änderungen hochladen

1. Im Repository in den Ordner gehen (z. B. `artworks/`) → **Add file** → **Upload files**.
2. Dateien hineinziehen. Gleiche Dateinamen überschreiben die alten.
3. **Commit changes**.
4. Nach 1–2 Minuten die App auf dem iPhone komplett schließen (vom unteren Rand hochwischen, App wegwischen) und neu öffnen.

`data/cards.json` änderst du am einfachsten direkt auf GitHub: Datei öffnen → Stift-Symbol (Edit) → Text ändern → **Commit changes**.

## 5. Spielstand

- Der Spielstand liegt nur auf dem iPhone in der App, nicht bei GitHub.
- Backup: ⚙ → **Exportieren** kopiert ihn, z. B. in eine Notiz einfügen. Mit **Importieren** zurückholen.
- Wer die App vom Home-Bildschirm löscht, löscht auch den Spielstand.

## Probleme

| Problem | Lösung |
| --- | --- |
| Seite zeigt 404 | Ein paar Minuten warten. Prüfen, ob `index.html` direkt im Hauptordner liegt (nicht in einem Unterordner). |
| Karten fehlen / „Kartendaten konnten nicht geladen werden“ | Prüfen, ob `data/cards.json` hochgeladen ist. Nach einer Änderung an `cards.json` ist oft ein Komma falsch – siehe Kimi-Anleitung. |
| Neue Bilder erscheinen nicht | App komplett schließen und neu öffnen. Dateiname in `cards.json` exakt gleich geschrieben? Groß-/Kleinschreibung zählt. |
| Kein Ton | Stummschalter am iPhone aus? Lautstärke hoch? ⚙ → Sound an. |
