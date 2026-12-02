# Karten-Editor

Karten selbst befüllen – ohne KI, ohne Internet, direkt auf dem Mac.

## Starten

1. Im Projektordner **Karten-Editor.command** doppelklicken.
   - Beim ersten Mal meldet macOS evtl. „nicht verifizierter Entwickler“: Datei mit **Rechtsklick → Öffnen** starten und bestätigen.
2. Ein Terminal-Fenster geht auf und der Editor öffnet sich im Browser (`http://localhost:8777/tools/editor/`).
3. Das Terminal-Fenster offen lassen, solange du arbeitest. Zum Beenden schließen.

Falls der Doppelklick gar nicht geht: Terminal öffnen, `cd ` tippen (mit Leerzeichen), den Projektordner ins Fenster ziehen, ⏎ drücken, dann `python3 tools/editor/server.py` eingeben und ⏎.

## Arbeiten

- **Links** alle 162 Karten. Grüner Punkt = fertig (Bild + Name), gelb = angefangen. **Nächste leere** springt zur nächsten unbearbeiteten Karte.
- **Bild einfügen:** Datei auf die Karte oder auf einen Bild-Platz rechts ziehen – oder „Datei wählen“.
- **Verschieben:** auf der Karte ziehen. **Zoomen:** scrollen oder auf dem Trackpad zusammenziehen/auseinanderziehen. **Fein:** Pfeiltasten (mit ⇧ in größeren Schritten), + und −.
- Bei Karten mit zwei Ebenen (Hintergrund + Freisteller) unter der Karte wählen, welche Ebene du bewegst.
- **Ränder abschneiden:** entfernt einfarbige Ränder (weiß, schwarz …) bzw. leeren Platz um Freisteller.
- **Hintergrund entfernen** (nur Freisteller): macht einen einfarbigen Hintergrund durchsichtig. Mit „Toleranz“ steuern, wie ähnlich die Farben sein dürfen. Klappt bei einfarbigem Hintergrund gut, bei Fotos nicht – dann vorher ein Freisteller-PNG erstellen (z. B. in der Vorschau-App: Werkzeuge → Sofort-Alpha).
- **Farbfilter:** unter „Farbfilter fürs Artwork“ einen Filter wählen und mit „Stärke“ (0–100) dosieren. „Passend: …“ setzt den Filter, der zur Seltenheit der Karte gehört (z. B. Holo-Schimmer, Polarlicht, Goldglanz). Der Filter wirkt nur auf das Artwork, nicht auf Rahmen und Text, und wird im Spiel genauso angezeigt.
- **Effekte ansehen:** Schalter unter der Karte – die Karte kippt dann wie im Spiel.
- Name, KP, Energie, Stufe, Attacken (Kosten über die Energie-Symbole, ↺ leert) rechts eintragen.

## Speichern

- **⌘ S** = Speichern, **⌘ ⏎** = Speichern & nächste Karte, **⌥ ← / ⌥ →** = vorherige / nächste Karte.
- Gespeichert wird direkt in den Projektordner: Bilder als `artworks/001_art.jpg`, `artworks/161_cut.png` usw., Daten in `data/cards.json`.
- Vor jedem Speichern legt der Editor eine Sicherung von `cards.json` in `tools/editor/backups/` an (die letzten 30). Diese Sicherungen werden nicht zu GitHub hochgeladen.

## Ins Spiel bringen

1. Oben rechts **Spiel testen** öffnet das Spiel lokal – dort siehst du sofort, wie alles wirkt.
2. Wenn alles passt: GitHub Desktop → **Commit to main** → **Push origin** (⌘ P).
3. Nach ein paar Minuten ist es auf dem iPhone (App einmal komplett schließen und neu öffnen).
