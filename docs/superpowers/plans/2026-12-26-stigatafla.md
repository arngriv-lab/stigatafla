# Stigatafla Implementation Plan

**Goal:** Icelandic offline score-keeping web app for one phone.
**Architecture:** Pure rules in `logic.js` (tested with `node --test`), persistence in `store.js`, DOM and hash routes in `app.js`, offline shell in `sw.js`.
**Tech Stack:** Plain HTML/CSS/ES modules, no dependencies.
**Spec:** ../specs/2026-12-26-stigatafla-design.md

## Global Constraints
- All UI text in Icelandic. No network services, no login.
- Storage key and cache names start with `stigatafla`; the origin may be shared with another app.

## Review Focus
- Phone number pads without a minus key: a ± button per player.
- Corrupt saved data: keep a copy, never silently overwrite.
- Ties: every leader is marked and credited.
- Many players or long names: the table scrolls, round numbers stay visible.
- Same name in different case: treated as one person.

## Tasks
- [x] 1. `logic.js` + tests: `parseScore(text)`, `totals(game)`, `leaders(game)`, `targetReached(game)`, `knownNames(games)`, `winCounts(games)`, `count(n, one, many)`
- [x] 2. `store.js` + tests: `load(storage)`, `save(storage, games)`
- [x] 3. `index.html`, `style.css`, `app.js`: home/history, new game, scoreboard, round dialog
- [x] 4. `sw.js`, manifest, icons; browser check including offline
