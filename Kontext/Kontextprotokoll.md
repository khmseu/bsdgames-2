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
| SRC-003 | Aktuelle Unterhaltung, Sitzung bfb23a22-c46c-49ec-b0ff-b114b3eb954e, 2026-12-30 | Auftrag zur Trek-Oberflaeche |
| SRC-004 | Aktuelle Unterhaltung, Sitzung 30c74f72-d58a-4817-8732-d83072392bf1, 2026-12-30 | Browserpruefung und Log-Erweiterung |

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

### KP-003 - Trek-Oberflaeche

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-003; Bezug: REQ-003.
- Nutzerangabe: Ein neues Vue/TypeScript/Node-UI soll auf dem bestehenden
  Trek-CLI-Port aufbauen. Bestehende Quellen sollen moeglichst wenig geaendert
  werden, damit beide Oberflaechen denselben Code nutzen und das Spielverhalten
  unveraendert bleibt.
- Belegt: Der Port unter [ports/trek](../ports/trek) hat einen ausfuehrbaren
  Node-CLI-Einstieg und kapselt Ein- und Ausgabe in dessen Laufzeit.
- Umsetzung: Das Vue-UI verwendet den bestehenden CLI-Prozess als lokale
  Spielsitzung und uebertraegt dessen Ein- und Ausgaben; Spielregeln werden
  nicht dupliziert. Der lokale Server unterstuetzt eine Sitzung und beendet
  diese beim Trennen. Spielstaende werden im Trek-Verzeichnis mit der CLI
  geteilt. Siehe [README](../ports/trek/README.md#browser-interface).
- Pruefung am 2026-12-30: Web-Build und Integrationstest fuer echten
  CLI-Start, Eingaben, Ende, Folgesitzung und abgelehnte Verbindungen sowie
  alle 128 vorhandenen CLI-Tests erfolgreich. Keine visuelle Browserpruefung.
- Offen: Konkrete visuelle Gestaltung und weitere UI-Funktionen wurden nicht
  vorgegeben.

### KP-004 - Browserpruefung in VS Code

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-003; Bezug: REQ-004.
- Nutzerangabe: Fuer den Test soll der interne VS-Code-Browser verwendet
  werden.
- Belegt: In dieser Sitzung steht kein Werkzeug zur Steuerung dieses Browsers
  zur Verfuegung. Die visuelle Pruefung bleibt daher offen.

### KP-005 - Browserzugriff und vergroessertes Spiel-Log

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-004; Bezug: REQ-004,
  REQ-005; aktualisiert den Browser-Pruefstand aus KP-004.
- Belegt: In der aktuellen Sitzung ist der integrierte VS-Code-Browser
  steuerbar. Spielstart, sechs Schnellbefehle und Sitzungswechsel wurden
  dort geprueft.
- Nutzerangabe: Das Log soll mehr Zeilen fuer einen vollstaendigen Status-
  oder Sensorbericht anzeigen und bis zum Spielbeginn zurueckscrollen lassen.
- Beschlossen: Vollstaendige Historie fuer die laufende Sitzung behalten;
  beim Lesen aelterer Ausgaben nicht automatisch nach unten springen, beim
  Erreichen des unteren Randes wieder folgen. Neue Sitzungen beginnen mit
  leerem Log; sitzungsuebergreifende Speicherung ist nicht Teil des Plans.
- Umsetzung: Groesserer Logbereich und ungekappte laufende Historie in
  [web/src](../ports/trek/web/src); sehr lange Sitzungen verbrauchen
  entsprechend mehr Speicher.
- Pruefung: `npm test --prefix ports/trek/web` erfolgreich mit drei Tests,
  darunter eine Historie ueber 200.000 Zeichen und Scroll-Entscheidungen.
  Im integrierten Browser wurden Desktop und schmale Darstellung, Berichte,
  Scrollen waehrend neuer Ausgabe und das Leeren bei neuer Sitzung geprueft.
  Die lange Historie wurde automatisiert, nicht mit einem so langen realen
  Spiel im Browser geprueft.

### KP-006 - Hilfe am Computer-Request

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-004.
- Nutzerangabe: Am Computer-Request fuehrt `?` zu einer Fehlermeldung, die
  gleichzeitig `?` fuer gueltige Eingaben empfiehlt.
- Belegt: Der TypeScript-Dispatcher behandelte `?` als ungueltig und verliess
  den Computer-Request. Die urspruengliche Implementierung listet dagegen
  Eingaben auf und fragt anschliessend erneut; auch ungueltige Eingaben fuehren
  dort zu einer erneuten Abfrage.
- Umsetzung: Der gemeinsame CLI-Runtime-Dispatcher listet die neun Computer-
  Requests bei `?` und fragt nach Hilfe oder ungueltiger Eingabe erneut.
  Gueltige Requests kehren wie zuvor zum Spielkommando zurueck.
- Pruefung: Web-Integrationstest fuer Hilfe, ungueltige Eingabe und `chart`
  sowie die 128 bestehenden CLI-Tests erfolgreich. Die laufende Sitzung des
  Nutzers wurde fuer die Pruefung nicht unterbrochen; ein neuer Spielprozess
  ist erforderlich, um die Aenderung dort zu verwenden.

### KP-007 - Tastaturzugang zum Log

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-004.
- Nutzerangabe: Die `tabindex`-Warnung am Spiel-Log soll behoben werden.
- Umsetzung: Das Log bleibt bei vorhandener Ausgabe fokussierbar und behaelt
  seine Log-Rolle; ohne Ausgabe wird kein `tabindex` gesetzt.
- Pruefung: Keine Diagnose mehr am Vue-Element; drei Webtests erfolgreich.
  In einer separaten Browsersitzung fokussierte Tab das befuellte Log und Home
  scrollte zum Anfang. Die bestehende Spielsitzung blieb unangetastet.

### KP-008 - Node-Typen im Trek-Port

- Dokumentiert und Ereignisdatum: 2026-12-30; Quelle SRC-004.
- Nutzerangabe: Die `process`-Typdiagnose in `main.ts` soll behoben werden.
- Belegt: `@types/node` war bereits als Entwicklungsabhaengigkeit vorhanden;
  die Trek-TypeScript-Konfiguration enthielt keine explizite `types`-Angabe.
- Umsetzung: Die Trek-Konfiguration enthaelt nun `types: ["node"]`.
- Pruefung: Die Node- und `process`-Diagnosen im Editor verschwanden; andere
  unabhaengige Analysehinweise bleiben bestehen. Alle 128 CLI-Tests und drei
  Webtests bestanden.
