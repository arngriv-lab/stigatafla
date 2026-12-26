import test from "node:test";
import assert from "node:assert/strict";
import { statSheets, makeBackup, readBackup, merge } from "../export.js";
import { emptyCells } from "../yatzy.js";

const g = (o = {}) => ({ id: "a", kind: "uno", name: "Uno", players: ["Anna", "Jón"], win: "high", target: 500, maxRounds: null,
  rounds: [[10, 0], [-5, 20]], startedAt: 1000, endedAt: 2000, ...o });
const yatzy = g({ id: "y", kind: "yatzy", name: "Yatzy", target: null, maxRounds: 15, sheet: "yatzy", rounds: [], endedAt: null,
  cells: [[3, 6, 9, 12, 15, 18, ...Array(9).fill(null)], emptyCells()] });
const kind = { id: "k", name: "Heimaspil", win: "low", target: null, rounds: 7, split: false, notes: "" };
const nameOf = x => x.name;
const rows = (sheets, name) => sheets.find(s => s.name === name).rows;

test("wins sheet lists the overall count, then each game", () => {
  assert.deepEqual(rows(statSheets([g(), yatzy], nameOf), "Sigrar"), [
    ["Spil", "Leikmaður", "Sigrar", "Spiluð", "Sigurhlutfall"],
    ["Öll spil", "Jón", 1, 1, 1], ["Öll spil", "Anna", 0, 1, 0], ["Uno", "Jón", 1, 1, 1], ["Uno", "Anna", 0, 1, 0]]);
});
test("games sheet has a row per player, with wins only for finished games", () => {
  const r = rows(statSheets([g(), yatzy], nameOf), "Spil");
  assert.deepEqual(r[0], ["Dagsetning", "Spil", "Staða", "Leikmaður", "Stig", "Sæti", "Sigur"]);
  assert.deepEqual(r[1].slice(1), ["Uno", "Lokið", "Anna", 5, 2, 0]);
  assert.deepEqual(r[2].slice(1), ["Uno", "Lokið", "Jón", 20, 1, 1]);
  assert.deepEqual(r[3].slice(1), ["Yatzy", "Í gangi", "Anna", 113, 1, null]);
  assert.ok(r[1][0] instanceof Date);
});
test("tied players share a place, and low score can win", () => {
  const r = rows(statSheets([g({ players: ["A", "B", "C"], win: "low", rounds: [[5, 5, 9]] })], nameOf), "Spil");
  assert.deepEqual(r.slice(1).map(x => [x[5], x[6]]), [[1, 1], [1, 1], [3, 0]]);
});
test("the rounds sheet adds up to the totals, bonus included", () => {
  const r = rows(statSheets([g(), yatzy], nameOf), "Umferðir").slice(1);
  const total = (spil, who) => r.filter(x => x[1] === spil && x[3] === who).reduce((s, x) => s + x[4], 0);
  assert.deepEqual([total("Uno", "Anna"), total("Uno", "Jón"), total("Yatzy", "Anna"), total("Yatzy", "Jón")], [5, 20, 113, 0]);
  assert.ok(r.some(x => x[2] === "Bónus" && x[4] === 50));
});
test("a backup restores everything on an empty phone", () => {
  const b = readBackup(makeBackup([g(), yatzy], [kind]));
  assert.deepEqual(b, { games: [g(), yatzy], kinds: [kind], dropped: 0 });
  assert.deepEqual(merge([], b.games), [g(), yatzy]);
});
test("merging adds what is missing and never replaces what is there", () => {
  const mine = g({ rounds: [[99, 0]] });
  assert.deepEqual(merge([mine], [g(), yatzy, yatzy]), [mine, yatzy]);
});
test("other files are refused and broken entries are counted, not imported", () => {
  for (const t of ["", "{", "[]", "null", '{"games":[]}', '{"app":"annad","games":[],"kinds":[]}']) assert.equal(readBackup(t), null, t);
  const raw = JSON.parse(makeBackup([g()], [])); raw.games.push({ id: "x" }, g({ id: "z", startedAt: "í gær" }));
  assert.deepEqual(readBackup(JSON.stringify(raw)), { games: [g()], kinds: [], dropped: 2 });
});
