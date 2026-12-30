# Wissensstand

## Pflege und Abdeckung

- Projekt: bsdgames-2, Repository-Wurzel.
- Aktualisiert: 2026-12-30.
- Quellen: aktuelle Unterhaltung und `.devcontainer`-Konfiguration.
- Fruehere Gespraeche und weitere Projekthistorie nicht rekonstruiert.
- Verlauf: [Kontextprotokoll](./Kontextprotokoll.md).

## Auftrag und Ziel

Nutzerangabe: Benutzerweite Copilot-Konfiguration im Dev Container verfuegbar
machen (REQ-001, KP-001).

## Rahmenbedingungen und Wissenslandkarte

Der Dev Container verwendet den Benutzer `node`; Konfiguration und Hinweise
stehen in [devcontainer.json](../.devcontainer/devcontainer.json) und
[README](../.devcontainer/README.md). Andere Projektbereiche wurden nicht
untersucht.

## Anforderungen und Entscheidungen

| ID | Inhalt | Status und Quelle |
| --- | --- | --- |
| REQ-001 | Benutzerweite Copilot-Konfiguration im Container bereitstellen. | Nutzerangabe, aktuelle Unterhaltung; KP-001 |
| REQ-002 | Pandoc im Dev Container bereitstellen. | Nutzerangabe, aktuelle Unterhaltung; KP-002 |
| DEC-001 | Anweisungen, Agents und Skills selektiv schreibgeschuetzt einbinden. | Umsetzung; KP-001 |

## Offene Fragen und Risiken

- Q-001: Ob zusaetzlich Einstellungen, MCP-Server oder Authentifizierung im
  Container gewuenscht sind, ist offen; diese werden nicht eingebunden.
- Die eingebundenen Host-Pfade muessen vorhanden sein.

## Arbeitsstand und Nachweise

- Implementierung: vier schreibgeschuetzte Bind-Mounts in der
  [Containerkonfiguration](../.devcontainer/devcontainer.json); das
  [Dockerfile](../.devcontainer/Dockerfile) legt das Copilot-Verzeichnis fuer
  den Containerbenutzer an.
- Geprueft am 2026-12-30: JSON, Host-Quellen und Mount-Ziele; in einem
  bestehenden Projektimage waren die vier Mounts als `node` lesbar und
  schreibgeschuetzt.
- Ein neu gebauter Dev Container und Copilot-Erkennung sind nicht nachgewiesen.
- Pandoc ist als Debian-Paket im [Dockerfile](../.devcontainer/Dockerfile)
  eingetragen (REQ-002, KP-002). Am 2026-12-30 wurde Pandoc 2.17.1.1 in
  einem temporaeren Container aus dem bestehenden Projektimage installiert und
  eine Markdown-zu-HTML-Konvertierung erfolgreich geprueft. Ein neu gebautes
  Dev-Container-Image ist noch nicht nachgewiesen.

## Naechste Schritte

Container neu erstellen, Pandoc und die Erkennung der benoetigten
Copilot-Anpassungen pruefen; gegebenenfalls Q-001 mit dem Nutzer klaeren.

## Einstieg fuer Folgechat

Projektanweisungen, diesen Wissensstand und [KP-001](./Kontextprotokoll.md)
lesen; Aussagen vor weiterer Arbeit an den Quellartefakten pruefen.
