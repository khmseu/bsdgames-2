# BSD trek TypeScript port

This package is the initial TypeScript/Node.js port of the `trek` game from
the repository's Debian source for bsdgames 2.17. The source remains available
at `../../debian-source/bsdgames-2.17/trek`.

The port preserves the original game state names and values in
[`src/trek.ts`](src/trek.ts), keeps C integer-style calculations in focused
modules, and injects terminal and game operations where the original code used
global functions. This keeps the first ported routines deterministic and
testable without changing their behavior.

## Current status

All 51 original C/header units are represented in the TypeScript port. The
game is runnable from a Node.js terminal.

- all game commands and simulation events
- terminal input, command abbreviations, save/restart, scoring, and setup
- original game documentation and BSD attribution
- `systemname.c` — inhabited and distressed starsystem name lookup
- `damaged.c` — device repair-event lookup
- `schedule.c` — event scheduling, rescheduling, and removal
- `damage.c` — scheduling and extending device repairs
- `compkl.c` — Klingon distance calculation and ordering
- `initquad.c` — current-quadrant and sector-map initialization
- `checkcond.c` — post-move loss and condition-state transitions
- `getcodi.c` — course and distance input validation
- `out.c` / `check_out.c` — damaged-device announcements and docked fallback
- `dcrept.c` — damage control reports
- `setwarp.c` — validated warp-factor control
- `shield.c` — shield and cloaking-device control
- `dock.c` — starbase docking, replenishment, and undocking
- `rest.c` — repair/rest timing and tractor-beam boundaries
- `klmove.c` — Klingon movement, obstacle avoidance, and quadrant escape
- `attack.c` — Klingon movement, attacks, critical damage, and casualties
- `ram.c` — collisions with Klingons, bases, and stars
- `dumpme.c` — black-hole and negative-barrier displacement
- `move.c` — warp/impulse movement, navigation, collisions, and boundaries
- `impulse.c` — impulse power movement and warnings
- `warp.c` — warp movement, engine damage, and time portals
- `srscan.c` / `lrscan.c` — short- and long-range sensor commands
- `visual.c` — visual sector scanning
- `torped.c` — photon torpedo targeting, bursts, and misfires
- `phaser.c` — manual and automatic phaser-bank firing
- `kill.c` — destruction accounting and distress-call invalidation
- `nova.c` / `snova.c` — nova chains and quadrant-destroying supernovas
- `capture.c`, `abandon.c`, and `destruct.c` — surrender, ship loss, and self-destruct flows
- `score.c`, `win.c`, and `lose.c` — scoring, promotion, and termination
- `events.c` — timed simulation events and resource progression
- `setup.c` — game parameters, galaxy generation, and initial sequence
- `computer.c` — chart, trajectory, course, cost, and distress requests
- `help.c`, `dumpssradio.c`, and `dumpgame.c` — rescue, radio, and save/restart

[`PORT-PLAN.md`](PORT-PLAN.md) records the completed source-to-target mapping.

## Development

Requires Node.js 24 or newer.

```sh
npm install
npm test
npm run build
npm exec trek
```

## Browser interface

The [Vue interface](web/) runs the same CLI game through a local Node.js
server, without changing the game rules. From this directory:

```sh
npm install
npm install --prefix web
npm run build --prefix web
npm start --prefix web
```

Open <http://127.0.0.1:3000>. Set `PORT` to use another local port.
The interface supports one game at a time; closing or refreshing its tab ends
that session. Use the existing `dump` and restart prompts to save and restore
games. The server runs the CLI in this directory, so it shares `trek.dump`
with a CLI started here. The server binds to loopback and has no user
authentication; it is intended only for trusted local users, not public
deployment. Run its integration test with `npm test --prefix web`.

## Documentation

The original documentation is retained under `docs/`, with Markdown conversions:

- [`trek.6.md`](docs/trek.6.md): command reference
- [`trek.md`](docs/trek.md): complete historical game manual
- [`read-me.md`](docs/read-me.md): setup and maintainer notes
- Original roff sources: `trek.6`, `trek.me`, and `read_me.nr`

## License and attribution

The trek code and documentation are derived from the Berkeley `trek`
implementation by Eric Allman and contributors. Copyright and BSD-3-Clause
terms are retained in ported files and in [`LICENSE`](LICENSE).

The full historical note from the original `main.c`, including authorship,
predecessor versions, acknowledgements, and maintainer constraints, is retained
in [`HISTORY.md`](HISTORY.md).

The original C implementation credits Eric P. Allman, with assistance from
Jeff Poskanzer and Pete Rubinstein; it also acknowledges the many early
Berkeley players and suggestions from Nick Whyte. The game drew on the DEC
FORTRASH/FTN Star Trek line through Kay R. Fisher and Mike Mayfield, the
Lawrence Berkeley Laboratory version maintained by Andy Davidson and based on
work by David Matuszek and Paul Reynolds, and the Battelle version by Joe
Miller and Ross Pavlac. Allman's source also requests that bug fixes and
enhancements be reported to maintainers so the game can remain an ongoing
collective project.
