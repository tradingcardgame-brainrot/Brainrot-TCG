# Karten-Editor

Karten selbst befüllen – ohne KI, ohne Internet, direkt auf dem Mac.

## Starten

1. Im Projektordner **Karten-Editor.command** doppelklicken.
   - Meldet macOS „kann nicht geöffnet werden“: **Systemeinstellungen → Datenschutz & Sicherheit → Dennoch öffnen**.
   - Passiert beim Doppelklick gar nichts: einmal im Terminal im Projektordner `chmod +x Karten-Editor.command; xattr -c Karten-Editor.command` ausführen.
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
- **Lange Namen** werden auf der Karte automatisch kleiner geschrieben, bis sie ganz passen (bis 30 Zeichen). Gilt auch für Attacken und die kleinen Zeilen.

## Eigene Kartentypen

Oben **Kartentypen**:
- **+ Neuer Typ** → Name eingeben, **Symbol** wählen (18 Stück), **Kartenfarbe** aus der Palette oder frei über *Hauptfarbe* und *Dunkelton*. Rechts siehst du sofort eine Standard- und eine EX-Karte in dieser Farbe.
- **Typen speichern** schreibt alles nach `data/types.json`.
- Danach erscheint der Typ bei jeder Karte unter **Energie** und bei den Attacken-Kosten.
- „In Karten benutzt, aber nicht angelegt“ zeigt Typ-Kennungen, die schon in `cards.json` stehen, aber noch keine Farbe haben – **anlegen** klicken, dann Farbe und Symbol wählen.
- Die 6 festen Typen (Feuer, Wasser, …) kann man nicht ändern. Löschst du einen eigenen Typ, werden seine Karten wie „Normal“ angezeigt.

## Pack-Cover, Kartenrückseite, App-Icon

Oben **Pack, Rückseite & App-Icon** – gilt für alle Packs und Karten von Gen 1:
- **Pack-Name / Untertitel** (sichtbar beim Standard-Pack ohne eigenes Cover).
- **Pack-Cover** (wird auf 1000 × 1667 zugeschnitten; die gestrichelte Linie zeigt den Streifen, der beim Öffnen abreißt).
- **Kartenrückseite** (1260 × 1760, wie eine Karte).
- **App-Icon** (wird automatisch als 512, 192 und 180 Pixel gespeichert).
- **Standard** setzt Cover/Rückseite auf das eingebaute Design zurück. **Speichern** schreibt nach `packs/`, `icons/` und `data/pack.json`.
- Neues App-Icon auf dem iPhone: Die App vom Home-Bildschirm entfernen und in Safari über **Teilen → Zum Home-Bildschirm** neu hinzufügen. iOS übernimmt das Icon nur beim Hinzufügen.

## Speichern

- **⌘ S** = Speichern, **⌘ ⏎** = Speichern & nächste Karte, **⌥ ← / ⌥ →** = vorherige / nächste Karte.
- Gespeichert wird direkt in den Projektordner: Bilder als `artworks/001_art.jpg`, `artworks/161_cut.png` usw., Daten in `data/cards.json`.
- Vor jedem Speichern legt der Editor eine Sicherung von `cards.json` in `tools/editor/backups/` an (die letzten 30). Diese Sicherungen werden nicht zu GitHub hochgeladen.

## Ins Spiel bringen

1. Oben rechts **Spiel testen** öffnet das Spiel lokal – dort siehst du sofort, wie alles wirkt.
2. Wenn alles passt: GitHub Desktop → **Commit to main** → **Push origin** (⌘ P).
3. Nach ein paar Minuten ist es auf dem iPhone (App einmal komplett schließen und neu öffnen).

## Editor im Spiel (ohne Terminal, nur Admin)
- Im Spiel als **Freakmaster** anmelden → **Einstellungen → Karten-Editor öffnen**. Funktioniert auf Mac, iPad und iPhone.
- Beim ersten Mal pro Gerät fragt der Editor nach einem **GitHub-Schlüssel** (Fine-grained token, nur Repository **Brainrot-TCG**, Recht **Contents: Read and write**). Die Schritte stehen direkt im Editor.
- Speichern schreibt sofort ins GitHub-Repository (ein Commit pro Speichern). Im Spiel ist es nach ca. 1–10 Minuten.
- Danach in GitHub Desktop **Fetch origin → Pull origin**, bevor du lokal am Mac weiterarbeitest.
- Neues App-Icon: Speichern, ein paar Minuten warten, dann die App vom Home-Bildschirm löschen und in Safari neu „Zum Home-Bildschirm“ hinzufügen (iOS übernimmt das Icon nur beim Hinzufügen).
