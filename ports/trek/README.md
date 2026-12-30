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

This is a foundation release, not yet a complete playable game. The following
original units are ported:

- `trek.h` — constants, state structures, devices, and system names
- `ranf.c` — random range and fractional helpers
- `autover.c` — automatic supernova override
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

The remaining source units and their dependency order are tracked in
[`PORT-PLAN.md`](PORT-PLAN.md). The executable `trek` entry point will be added
after the command loop and terminal reader are ported.

## Development

Requires Node.js 24 or newer.

```sh
npm install
npm test
npm run build
```

## Documentation

The original documentation is retained verbatim under `docs/`:

- `trek.6`: command reference
- `trek.me`: complete historical game manual
- `read_me.nr`: original setup and maintainer notes

## License and attribution

The trek code and documentation are derived from the Berkeley `trek`
implementation by Eric Allman and contributors. Copyright and BSD-3-Clause
terms are retained in ported files and in [`LICENSE`](LICENSE).
