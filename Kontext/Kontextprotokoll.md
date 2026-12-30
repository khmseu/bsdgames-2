# Kontextprotokoll

## Zweck und Abdeckung

Projekt: bsdgames-2. Dokumentation begonnen am 2026-12-30; fruehere
Unterhaltungen und Projekthistorie wurden nicht rekonstruiert. Die aktuelle
Sicht steht im [Wissensstand](./Wissensstand.md).

## Quellenverzeichnis

| ID | Quelle | Abdeckung und Grenzen |
| --- | --- | --- |
| SRC-001 | Aktuelle Unterhaltung, Sitzung 69374097-218b-44c9-9e2d-53630e38dc79, 2026-12-30 | Aktueller Auftrag; keine fruehere Historie |
| SRC-002 | [Dev-Container-Konfiguration](../.devcontainer/devcontainer.json) und [README](../.devcontainer/README.md) | Relevante Konfiguration geprueft |

## Eintraege

### KP-001 - Benutzerweite Copilot-Anpassungen im Container

- Dokumentiert und Ereignisdatum: 2026-12-30.
- Erfassung: laufend; Quellen SRC-001 und SRC-002.
- Bezug: REQ-001, DEC-001, Q-001.
- Nutzerangabe: Die benutzerweite Copilot-Konfiguration soll dem Dev Container
  hinzugefuegt werden; eine genauere Auswahl wurde nicht genannt.
- Umsetzung: Anweisungen, Agents und Skills werden selektiv schreibgeschuetzt
  eingebunden. Einstellungen, MCP-Konfiguration, Authentifizierung und
  Chatverlauf werden nicht eingebunden. Diese Abgrenzung ist eine technische
  Umsetzung, keine bestaetigte Aussage, dass andere Teile unerwuenscht sind.
- Offen: Ob weitere Konfiguration benoetigt wird (Q-001). Eine erfolgreiche
  Erkennung durch Copilot im neu erstellten Container ist noch nicht belegt.
- Pruefung am 2026-12-30: Die vier Quellen und Mount-Definitionen wurden
  geprueft; ein Test mit einem bestehenden Projektimage bestaetigte Lesezugriff
  und Schreibschutz fuer den Benutzer `node`. Das neue Image wurde nicht gebaut.

### KP-002 - Pandoc im Dev Container

- Dokumentiert und Ereignisdatum: 2026-12-30.
- Erfassung: laufend; Quelle SRC-001; Bezug: REQ-002.
- Nutzerangabe: Pandoc soll zum Dev Container hinzugefuegt werden.
- Umsetzung: Das Debian-Paket `pandoc` ist im
  [Dockerfile](../.devcontainer/Dockerfile) eingetragen und in der
  [README](../.devcontainer/README.md) dokumentiert.
- Pruefung am 2026-12-30: Installation von Pandoc 2.17.1.1 und eine
  Markdown-zu-HTML-Konvertierung in einem temporaeren Container aus dem
  bestehenden Projektimage erfolgreich; das neue Image wurde nicht gebaut.
