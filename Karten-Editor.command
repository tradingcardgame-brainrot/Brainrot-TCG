#!/bin/bash
# Doppelklick startet den Karten-Editor im Browser.
cd "$(dirname "$0")"
if ! command -v python3 >/dev/null 2>&1; then
  echo "python3 fehlt. Im Terminal einmal ausführen: xcode-select --install"
  read -n 1 -s -r -p "Taste drücken zum Schließen"
  exit 1
fi
python3 tools/editor/server.py
