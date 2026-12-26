import test from "node:test";
import assert from "node:assert/strict";
import { CATEGORIES, emptyCells, upperSum, bonus, sheetTotal } from "../yatzy.js";
import { totals, leaders, roundCount, limitReached, winCounts, nextPlayer } from "../logic.js";
import { load, save } from "../store.js";

const values = name => CATEGORIES.find(c => c.name === name).values;
const cells = (...v) => [...v, ...Array(15 - v.length).fill(null)];
const game = (cs, o = {}) => ({ id: "y", kind: "yatzy", sheet: "yatzy", players: cs.map((_, i) => "P" + i), win: "high",
  target: null, maxRounds: 15, rounds: [], cells: cs, startedAt: 1, endedAt: null, ...o });

test("there are 15 boxes and each offers only scores the dice can give", () => {
  assert.equal(CATEGORIES.length, 15);
  assert.deepEqual(values("Fjarkar"), [4, 8, 12, 16, 20]);
  assert.deepEqual(values("Eitt par"), [2, 4, 6, 8, 10, 12]);
  assert.deepEqual(values("Tvö pör"), [6, 8, 10, 12, 14, 16, 18, 20, 22]);
  assert.deepEqual(values("Þrír eins"), [3, 6, 9, 12, 15, 18]);
  assert.deepEqual(values("Fjórir eins"), [4, 8, 12, 16, 20, 24]);
  assert.deepEqual([values("Lítil röð"), values("Stór röð"), values("Yatzy")], [[15], [20], [50]]);
  assert.deepEqual([values("Fullt hús")[0], values("Fullt hús").at(-1)], [7, 28]);
  assert.deepEqual([values("Áhætta")[0], values("Áhætta").at(-1), values("Áhætta").length], [5, 30, 26]);
});
test("bonus is 50 from exactly 63 in the upper part, and only the upper part", () => {
  assert.equal(bonus(cells(3, 6, 9, 12, 15, 18)), 50);
  assert.equal(bonus(cells(2, 6, 9, 12, 15, 18)), 0);
  assert.equal(bonus(cells(0, 0, 0, 0, 0, 30, 12, 22)), 0);
  assert.equal(upperSum(cells(3, 6, 9, 12, 15, 18, 12)), 63);
  assert.equal(sheetTotal(cells(3, 6, 9, 12, 15, 18, 12)), 125);
});
test("the best possible sheet is 374", () => assert.equal(sheetTotal(CATEGORIES.map(c => c.values.at(-1))), 374));
test("totals, leaders and next player come from the sheet", () => {
  const g = game([cells(3, 6), cells(5), emptyCells()]);
  assert.deepEqual(totals(g), [9, 5, 0]); assert.deepEqual(leaders(g), [0]);
  assert.equal(nextPlayer(g), 2); assert.equal(roundCount(g), 0);
  assert.deepEqual(leaders(game([emptyCells(), emptyCells()])), []);
  assert.deepEqual(leaders(game([cells(0), emptyCells()])), [0, 1]);
});
test("the game is done when every box is filled, zeros included", () => {
  const full = Array(15).fill(0);
  assert.equal(limitReached(game([full, full])), true); assert.equal(nextPlayer(game([full, full])), -1);
  assert.equal(limitReached(game([full, [...full.slice(1), null]])), false);
});
test("finished sheets count as wins and survive storage; broken ones are dropped", () => {
  const g = game([cells(3), cells(5)], { endedAt: 2 });
  assert.deepEqual(winCounts([g])[0], { name: "P1", wins: 1, played: 1 });
  const m = new Map(), s = { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v) };
  save(s, [g, { ...g, cells: [[1]] }, { ...g, cells: undefined }]); assert.deepEqual(load(s), [g]);
});
