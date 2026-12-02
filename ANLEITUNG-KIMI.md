# Anleitung für Kimi: Artworks und Kartendaten einsetzen

Diese Datei kannst du Kimi komplett geben. Sie beschreibt, wie die Bilder aussehen müssen, wie sie heißen, wo sie hinkommen und wie Fehler behoben werden – ohne den Programmcode anzufassen.

## Ablauf

1. Du gibst Kimi ein Rohbild und sagst, für welche Kartennummer es ist.
2. Kimi bearbeitet das Bild passend zur Seltenheit dieser Karte (Tabelle unten): Format, Freisteller, Hintergrund.
3. Kimi legt die Dateien in `artworks/` ab und trägt sie in `data/cards.json` ein (Name, Werte, Bildpfade).
4. Du lädst die Dateien hoch (siehe ANLEITUNG-GITHUB.md) und öffnest `lab.html` (Karten-Labor). Dort zeigt ein Punkt an jeder Karte, ob alles stimmt.
5. Passt etwas nicht, justierst du es im Labor mit den Reglern oder Kimi ändert die Werte in `cards.json`.

**Regel für Kimi:** Nur `artworks/` und `data/cards.json` ändern. Keine Dateien in `css/` oder `js/` bearbeiten. Der Karten-Renderer übernimmt bereits die vollständige, unbeschnittene Darstellung mit weichgezeichnetem Füllhintergrund. Keine zusätzlichen Bildkopien oder CSS-Tricks in die Artworks einbauen.

## Welche Karte braucht welche Bilder

Dateinamen immer mit dreistelliger Kartennummer: `NNN_art`, `NNN_cut`, `NNN_bg`.

| Nummern | Seltenheit / Design | Benötigte Dateien | Format |
| --- | --- | --- | --- |
| 001–040 | ◆ Basis (Standard) | `art` | 1500 × 1000 (3:2), Kreatur mit Hintergrund |
| 041–060 | ◆◆ 1./2. Entwicklung (Standard) | `art` | 1500 × 1000 (3:2) |
| 061–075 | ◆◆◆ Holo | `art` | 1500 × 1000 (3:2) |
| 076–090 | ◆◆◆ Reverse Holo | `art` | 1500 × 1000 (3:2) |
| 091–105 | ◆◆◆◆ EX | `bg` + `cut` | bg 1260 × 1760 (63:88), cut PNG transparent |
| 106–120 | ★ Alt Art | `art` | 1260 × 1760 (63:88), ganze Szene, Kreatur ist Teil davon |
| 121–130 | ★★ Full Art EX | `bg` + `cut` | bg 1260 × 1760, cut PNG transparent |
| 131–138 | ★★★ Rainbow EX | nur `cut` | PNG transparent – wird automatisch regenbogenfarben |
| 139–143 | ★★★★ Alt Art EX | `bg` + `cut` | bg = ausführliche Szene 1260 × 1760, cut PNG transparent |
| 144–145 | ★★★★★ Gold | nur `cut` | PNG transparent – wird automatisch zu Gold-Relief |
| 146–155 | ✦ Shiny | `art` (oder `cut`) | art 1500 × 1000; mit cut erscheint die Figur auf dem Glitzerfeld |
| 156–160 | ✦✦ Shiny EX | nur `cut` | PNG transparent – Glitzerfeld und Regenbogen-Kontur kommen automatisch |
| 161–162 | ✦✦✦ Ultra Rare Shiny EX | `bg` + `cut` | bg 1260 × 1760, cut PNG transparent – Ebenen verschieben sich beim Kippen |

## Regeln für die Bilder

**Freisteller (`cut`)**
- PNG mit echtem transparentem Hintergrund. Kein weißer oder grauer Rand, kein Schachbrettmuster im Bild.
- Quadratisch, ca. 1200 × 1200 Pixel. Kreatur mittig, füllt ca. 80 % der Fläche, rundherum etwas Luft.
- Saubere Kanten. Weiche Leuchteffekte nur dezent – alles Halbtransparente wird bei Gold und Rainbow mitgefärbt.
- Für Gold und Rainbow: kräftige Hell-Dunkel-Kontraste im Motiv, sonst wirkt das Relief flach.

**Hintergrund (`bg`) und Vollbild-Art (`art` bei ★)**
- Hochformat 1260 × 1760 (Seitenverhältnis 63:88).
- Oben ca. 12 % und unten ca. 35 % ruhig und eher dunkel halten: Dort stehen Name und Attacken.
- Keine Schrift, keine Logos, keine Rahmen im Bild – Rahmen und Text macht die App.

**Bildfenster-Art (`art` bei ◆ bis ◆◆◆ und ✦)**
- Querformat 1500 × 1000 (3:2). Kreatur mittig, Kopf nicht am oberen Rand anschneiden.

**Allgemein**
- Dateigröße möglichst unter 600 KB: Hintergründe als `.webp` oder `.jpg`, Freisteller als `.png`.
- Keine echten Personen, keine bekannten Figuren aus Filmen, Spielen oder Serien.

## Eintrag in `data/cards.json`

Jede Karte ist eine Zeile. Beispiel für Karte 161:

```json
{"id": 161, "rarity": "x3", "variant": null, "type": "psychosis", "stage": "basis",
 "name": "Lumora", "hp": "220", "illustrator": "Kimi", "flavor": "",
 "attacks": [{"name": "Prismenschleier", "cost": ["psychosis"], "dmg": "60"},
             {"name": "Polarlicht-Nova", "cost": ["psychosis", "psychosis"], "dmg": "210"}],
 "img": {"art": null, "cut": "artworks/161_cut.png", "bg": "artworks/161_bg.webp"},
 "fx": {"art": {"z": 1, "x": 0, "y": 0}, "cut": {"z": 1.05, "x": 0, "y": -2}, "bg": {"z": 1, "x": 0, "y": 0},
        "foil": 1, "glitter": 1, "depth": 1}}
```

**Nicht ändern:** `id`, `rarity`, `variant`.

| Feld | Erlaubte Werte |
| --- | --- |
| `type` | `children_force`, `adhs`, `black_power`, `brainpower`, `psychosis`, `mass_destruction`, `baddie`; für Arenen und Items `null` |
| `stage` | `basis`, `entw1`, `entw2` |
| `name` | max. ca. 14 Zeichen, sonst wird er abgeschnitten |
| `hp` | Zahl als Text, z. B. `"120"` |
| `attacks` | höchstens 2; `cost` = Liste von Typen (1–5), `dmg` = Text wie `"60"` oder `"130+"` |
| `img.art/cut/bg` | Pfad wie `"artworks/161_cut.png"` oder `null` |
| `fx.*.z` | Zoom, 1 = normal (0.3–3) |
| `fx.*.x`, `fx.*.y` | Verschiebung in Prozent, 0 = mittig (−60 bis 60; negativ = links/oben) |
| `fx.foil` | Glanzstärke, 1 = normal (0–2) |
| `fx.glitter` | Glitzerstärke, 1 = normal (0–2) |
| `fx.depth` | Tiefe der Ebenen beim Kippen, 1 = normal (0–2.5) |
| `fx.tint` | Farbfilter fürs Artwork: `{"f": "polarlicht", "a": 60}` – `f` = `klar`, `holo`, `reverse`, `chrom`, `aquarell`, `glut`, `regenbogen`, `kino`, `goldglanz`, `sternenstaub`, `perlmutt`, `polarlicht`, `mondlicht`, `duester`, `sw` oder `null`; `a` = Stärke 0–100 |

**JSON-Regeln:** Texte in doppelten Anführungszeichen. Zwischen Einträgen ein Komma, nach dem letzten Eintrag keins. `null` ohne Anführungszeichen. Nach jeder Änderung prüfen, ob die Datei noch gültiges JSON ist.

## Prüfen im Karten-Labor (`lab.html`)

- **Grüner Punkt:** alles in Ordnung. **Gelb:** Hinweis (z. B. falsches Seitenverhältnis). **Rot:** Fehler (Datei fehlt, Freisteller nicht transparent). **Grau:** noch kein Bild.
- Filter **„Mit Problemen“** zeigt nur Karten mit Hinweisen oder Fehlern.
- Karte antippen → Meldungen lesen → mit den Reglern Zoom und Position anpassen → **Einstellungen kopieren** → den kopierten Eintrag in `cards.json` an die Stelle der alten Zeile setzen (oder Kimi geben).
- „Demo-Motive“ oben ausschalten, um nur die echten Bilder zu sehen.

## Häufige Fehler und Lösungen

| Was du siehst | Ursache | Lösung |
| --- | --- | --- |
| Kopf der Kreatur abgeschnitten | Motiv zu groß oder zu hoch | `fx.cut.z` verkleinern (z. B. 0.9) oder `fx.cut.y` erhöhen (z. B. 5) |
| Kreatur verdeckt die Attacken | Motiv sitzt zu tief | `fx.cut.y` negativ (z. B. −8) |
| Heller Rand um die Kreatur | Freisteller nicht sauber | Hintergrund neu entfernen, Kanten 1–2 px nach innen beschneiden |
| Roter Punkt „kein transparenter Rand“ | Freisteller hat Hintergrund | Als PNG mit Transparenz neu exportieren |
| Gold-Karte wirkt flach | Zu wenig Kontrast im Freisteller | Kontrast im Motiv erhöhen, dunkle Linien kräftiger |
| Rainbow-Karte zu blass | Motiv zu hell | Motiv etwas abdunkeln oder kontrastreicher machen |
| Name oder Attacken schlecht lesbar | Hintergrund dort zu hell oder unruhig | Oberen/unteren Bereich des `bg` abdunkeln oder weichzeichnen |
| Effekt zu stark / zu schwach | – | `fx.foil` bzw. `fx.glitter` zwischen 0.5 und 1.5 ändern |
| Bild erscheint nicht | Pfad oder Dateiname falsch | Schreibweise in `cards.json` mit Dateiname vergleichen (Groß-/Kleinschreibung) |


## Pack-Cover und Kartenrückseite

Beides ist austauschbar, ohne Code:

1. Bild in den Ordner `packs/` legen, z. B. `packs/cover.webp` und `packs/back.webp`.
2. In `data/pack.json` eintragen: `"cover": "packs/cover.webp"` und `"back": "packs/back.webp"`. Mit `null` gilt wieder das Standard-Design.

| Datei | Format | Regeln |
| --- | --- | --- |
| Pack-Cover | 1000 × 1667 (Hochformat 3:5) | Die oberen 13 % reißen beim Öffnen ab – dort nichts Wichtiges. Rundherum ca. 4 % Rand frei lassen (Zacken). Name und Untertitel ins Bild selbst einbauen. |
| Rückseite | 1260 × 1760 (63:88) | Füllt die ganze Karte. Mittig ein Emblem wirkt am besten, weil seltene Karten die Rückseite vor dem Umdrehen leuchten lassen. |

Ohne eigenes Cover zeigt das Standard-Pack `name` und `subtitle` aus `pack.json`.

## Fertige Prompts für Kimi

**1. Bild für eine Karte vorbereiten**

> Lies die ANLEITUNG-KIMI.md. Bereite das angehängte Rohbild für Karte Nr. [NUMMER] vor. Schau in der Tabelle nach, welche Dateien diese Kartennummer braucht, und erstelle genau diese Dateien mit den richtigen Maßen und Dateinamen. Freisteller als PNG mit transparentem Hintergrund und sauberen Kanten. Beim Hintergrund oben und unten ruhige, dunklere Bereiche für den Text lassen. Gib mir die Dateien und den fertigen JSON-Eintrag für diese Karte zurück.

**2. Kartendaten erfinden und eintragen**

> Lies die ANLEITUNG-KIMI.md. Trage für Karte Nr. [NUMMER] einen passenden Namen (max. 14 Zeichen), KP und zwei Attacken ein. Typ: [TYP]. Ändere nichts an id, rarity und variant. Gib mir die komplette Zeile für cards.json zurück und prüfe, dass sie gültiges JSON ist.

**3. Fehler beheben**

> Lies die ANLEITUNG-KIMI.md. Im Karten-Labor zeigt Karte Nr. [NUMMER] dieses Problem: „[MELDUNG ODER BESCHREIBUNG]“. Hier ist der aktuelle Eintrag aus cards.json: [EINTRAG]. Behebe das Problem nur über die Bilder oder die fx-Werte, nicht über den Code, und gib mir den korrigierten Eintrag zurück.
