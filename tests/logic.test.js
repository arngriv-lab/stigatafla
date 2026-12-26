import test from "node:test";
import assert from "node:assert/strict";
import { parseScore, totals, leaders, targetReached, knownNames, winCounts, count, roundLimit, limitReached, sortKinds } from "../logic.js";

const game = (o = {}) => ({ id: "a", players: ["Anna", "Jón", "Sigga"], win: "high", target: null,
  rounds: [[12, 5, 20], [-3, 15, 8]], startedAt: 1, endedAt: null, ...o });

test("parseScore reads whole numbers, minus signs and blanks", () => {
  assert.equal(parseScore("12"), 12);
  assert.equal(parseScore(" -3 "), -3);
  assert.equal(parseScore("−7"), -7);
  assert.equal(parseScore(""), 0);
  assert.ok(Object.is(parseScore("-0"), 0));
});
test("parseScore rejects anything else", () => {
  for (const t of ["-", "1,5", "abc", "1e3", "12345678"]) assert.equal(parseScore(t), null);
});
test("totals add up each column", () => {
  assert.deepEqual(totals(game()), [9, 20, 28]);
  assert.deepEqual(totals(game({ rounds: [] })), [0, 0, 0]);
});
test("leaders follow the win rule, include ties, and are empty before play", () => {
  assert.deepEqual(leaders(game()), [2]);
  assert.deepEqual(leaders(game({ win: "low" })), [0]);
  assert.deepEqual(leaders(game({ rounds: [[5, 5, 1]] })), [0, 1]);
  assert.deepEqual(leaders(game({ rounds: [] })), []);
});
test("target is reached by any player's total, for both win rules", () => {
  assert.equal(targetReached(game({ target: 28 })), true);
  assert.equal(targetReached(game({ target: 29 })), false);
  assert.equal(targetReached(game({ target: 28, win: "low" })), true);
  assert.equal(targetReached(game()), false);
});
test("knownNames lists each person once, most recent spelling first seen", () => {
  assert.deepEqual(knownNames([game({ startedAt: 1, players: ["anna", "Örn"] }), game({ startedAt: 2, players: ["Anna", "Bára"] })]),
    ["Anna", "Bára", "Örn"]);
});
test("winCounts counts finished games only and credits ties to all", () => {
  const games = [game({ endedAt: 5 }), game({ endedAt: 6, rounds: [[5, 5, 1]] }), game()];
  assert.deepEqual(winCounts(games), [
    { name: "Anna", wins: 1, played: 2 }, { name: "Jón", wins: 1, played: 2 }, { name: "Sigga", wins: 1, played: 2 }]);
});
test("count uses Icelandic number agreement", () => {
  const f = n => count(n, "umferð", "umferðir");
  assert.deepEqual([1, 2, 11, 21, 111].map(f), ["1 umferð", "2 umferðir", "11 umferðir", "21 umferð", "111 umferðir"]);
});
test("roundLimit is fixed, split by players, or absent", () => {
  assert.equal(roundLimit({ rounds: 11 }, 4), 11);
  assert.deepEqual([3, 4, 5, 6, 7].map(n => roundLimit({ rounds: 60, split: true }, n)), [20, 15, 12, 10, 8]);
  assert.equal(roundLimit({ rounds: 5, split: true }, 8), 1);
  assert.equal(roundLimit({ rounds: null }, 4), null);
});
test("a game ends on its round limit or target; old games without a limit do not", () => {
  assert.equal(limitReached(game({ maxRounds: 2 })), true);
  assert.equal(limitReached(game({ maxRounds: 3 })), false);
  assert.equal(limitReached(game({ target: 28, maxRounds: null })), true);
  assert.equal(limitReached(game()), false);
});
test("sortKinds puts recently played first, then alphabetical", () => {
  const k = ["uno", "kani", "manni"].map(id => ({ id, name: id }));
  assert.deepEqual(sortKinds(k, [game({ kind: "uno", startedAt: 1 }), game({ kind: "manni", startedAt: 9 })]).map(x => x.id), ["manni", "uno", "kani"]);
});
