# Wissensstand

## Pflege und Abdeckung

- Projekt: bsdgames-2, Repository-Wurzel.
- Aktualisiert: 2026-12-30.
- Quellen: dokumentierte Unterhaltungen, `.devcontainer`-Konfiguration sowie
  der Trek-Port und die neue Oberflaeche (KP-003).
- Fruehere Gespraeche und weitere Projekthistorie nicht rekonstruiert.
- Verlauf: [Kontextprotokoll](./Kontextprotokoll.md).

## Auftrag und Ziel

Nutzerangaben: Benutzerweite Copilot-Konfiguration im Dev Container verfuegbar
machen (REQ-001, KP-001); eine zusaetzliche Trek-Oberflaeche erstellen
(REQ-003, KP-003).

## Rahmenbedingungen und Wissenslandkarte

Der Dev Container verwendet den Benutzer `node`; Konfiguration und Hinweise
stehen in [devcontainer.json](../.devcontainer/devcontainer.json) und
[README](../.devcontainer/README.md). Trek-Port und Startanleitung stehen in
[ports/trek](../ports/trek) und dessen [README](../ports/trek/README.md).

## Anforderungen und Entscheidungen

| ID | Inhalt | Status und Quelle |
| --- | --- | --- |
| REQ-001 | Benutzerweite Copilot-Konfiguration im Container bereitstellen. | Nutzerangabe, aktuelle Unterhaltung; KP-001 |
| REQ-002 | Pandoc im Dev Container bereitstellen. | Nutzerangabe, aktuelle Unterhaltung; KP-002 |
| REQ-003 | Eine Vue/TypeScript/Node-Oberflaeche fuer den bestehenden TypeScript/Node-Trek-Port bereitstellen; bestehende Quellen moeglichst wenig aendern und das Spielverhalten erhalten. | Nutzerangabe, Sitzung bfb23a22-c46c-49ec-b0ff-b114b3eb954e; KP-003 |
| REQ-004 | Fuer den Oberflaechentest den internen VS-Code-Browser verwenden. | Nutzerangabe, Sitzung bfb23a22-c46c-49ec-b0ff-b114b3eb954e; KP-004 |
| REQ-005 | Das Log soll mehr Zeilen fuer Status- und Sensorberichte anzeigen und bis zum Spielbeginn zurueckscrollen lassen. | Nutzerangabe und beschlossener Plan, Sitzung 30c74f72-d58a-4817-8732-d83072392bf1; KP-005 |
| DEC-001 | Anweisungen, Agents und Skills selektiv schreibgeschuetzt einbinden. | Umsetzung; KP-001 |

## Offene Fragen und Risiken

- Q-001: Ob zusaetzlich Einstellungen, MCP-Server oder Authentifizierung im
  Container gewuenscht sind, ist offen; diese werden nicht eingebunden.
- Die eingebundenen Host-Pfade muessen vorhanden sein.
- Das Trek-Web-UI ist nur fuer vertrauenswuerdige lokale Benutzer gedacht und
  unterstuetzt jeweils eine Sitzung; Tab-Schliessen oder Neuladen beendet sie.
- Das vollstaendige Log bleibt nur waehrend der laufenden Browser-Sitzung im
  Speicher; sehr lange Spiele koennen entsprechend mehr Speicher benoetigen.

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
- Trek-UI implementiert: [web](../ports/trek/web) startet den unveraenderten
  CLI-Prozess ueber einen lokalen Node-Server; Spielstaende werden mit der CLI
  im Trek-Verzeichnis geteilt. Die Anleitung steht in der
  [README](../ports/trek/README.md#browser-interface).
- Am 2026-12-30: Web-Build und ein Integrationstest fuer echten CLI-Start,
  Eingaben, Ende, Folgesitzung und abgelehnte Verbindungen erfolgreich;
  128 bestehende CLI-Tests erfolgreich.
- Am 2026-12-30: Interner VS-Code-Browser erreichbar und Trek-Spielablauf
  geprueft. Das vergroesserte Log behaelt die laufende Spielhistorie, folgt
  neuer Ausgabe nur am unteren Rand und wird fuer eine neue Sitzung geleert.
  Drei Webtests erfolgreich, darunter Tests fuer mehr als 200.000 Zeichen und
  Scroll-Verhalten; Desktop- und schmale Darstellung sowie echtes Scrollen im
  Browser geprueft (KP-005).
- Am 2026-12-30: Der Computer-Request `?` zeigt die gueltigen Eingaben und
  fragt erneut; ungueltige Requests werden ebenfalls erneut abgefragt. Im
  Web-Integrationstest und mit 128 CLI-Tests geprueft (KP-006). Bereits
  laufende Spielprozesse verwenden weiterhin den vorherigen Programmstand.
- Am 2026-12-30: Die `tabindex`-Warnung am Log wurde behoben; ein befuelltes
  Log bleibt per Tastatur fokussierbar und scrollbar. Webtests und eine
  Browserpruefung mit Tab und Home erfolgreich (KP-007).
- Am 2026-12-30: Die Trek-TypeScript-Konfiguration bindet die bereits
  vorhandenen Node-Typen explizit ein; die `process`- und Node-Import-Diagnosen
  in `main.ts` sind verschwunden. 128 CLI- und drei Webtests erfolgreich
  (KP-008); andere unabhaengige Analysehinweise bleiben bestehen.
- Am 2026-12-30: Computer-Requests werden wie in der Originalimplementierung
  durch Abkuerzungen und vollstaendige Namen geparst. Reine kurze Abkuerzungen
  werden nicht laenger als kuerzere Tabellen-Eintraege akzeptiert. 129 CLI- und
  drei Webtests erfolgreich (KP-009).
- Am 2026-12-30: Spiellaenge und Skill koennen als Namen eingegeben werden
  (`short`/`medium`/`long`, `novice` bis `impossible`), numerische Werte bleiben
  gueltig. `shield up` und `shield down` werden direkt ausgewertet (KP-010).
- Wortkodierte Eingaben in Yes/No-, Phaser-, Computer-, Setup- und Schild-Prompts
  akzeptieren `?`, zeigen die gueltigen Optionen und fragen erneut. Numerische
  Prompts fuer Kurs, Entfernung und Warp bleiben numerisch (KP-011).
- Die Vue-Oberflaeche hat eine linke Berichtsspalte mit zwei Sensor-Tabs
  (`Sektorscan`, `Computerkarte`) und drei Schiffs-Tabs (`Status`, `Schaden`,
  `Bedrängnisse`). Berichte werden aus echten CLI-Ausgaben aktualisiert und
  Statusfarben werden im Hauptlog und Status-Panel hervorgehoben (KP-012).

## Naechste Schritte

Container neu erstellen, Pandoc und die Erkennung der benoetigten
Copilot-Anpassungen pruefen; gegebenenfalls Q-001 mit dem Nutzer klaeren.

## Einstieg fuer Folgechat

Projektanweisungen, diesen Wissensstand und die relevanten Eintraege
[KP-001 und KP-003](./Kontextprotokoll.md) lesen; Aussagen vor weiterer Arbeit
an den Quellartefakten pruefen.
