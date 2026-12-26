import test from "node:test";
import assert from "node:assert/strict";
import { load, save, KEY, loadKinds, saveKinds, KINDS_KEY } from "../store.js";
import { BUILTIN, mergeKinds } from "../kinds.js";

const fake = (init = {}) => { const m = new Map(Object.entries(init));
  return { getItem: k => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), m }; };
const g = { id: "a", players: ["A", "B"], win: "high", target: null, rounds: [[1, 2]], startedAt: 1, endedAt: null };

test("games survive a save and load", () => {
  const s = fake(); assert.equal(save(s, [g]), true); assert.deepEqual(load(s), [g]);
});
test("nothing saved gives an empty list", () => assert.deepEqual(load(fake()), []));
test("unreadable data is copied aside, not lost", () => {
  const s = fake({ [KEY]: "{bad" });
  assert.deepEqual(load(s), []); assert.equal(s.m.get(KEY + "-afrit"), "{bad");
});
test("a malformed game is dropped, the rest kept, and a copy made", () => {
  const raw = JSON.stringify([g, { id: "x" }]); const s = fake({ [KEY]: raw });
  assert.deepEqual(load(s), [g]); assert.equal(s.m.get(KEY + "-afrit"), raw);
});
test("a failed save reports false", () =>
  assert.equal(save({ setItem() { throw new Error("full"); } }, [g]), false));

const mine = { id: "k1", name: "Heimaspil", win: "low", target: null, rounds: 7, split: false, notes: "" };
test("own kinds survive a save and load, apart from the games", () => {
  const s = fake(); saveKinds(s, [mine]); assert.deepEqual(loadKinds(s), [mine]); assert.deepEqual(load(s), []);
});
test("a malformed kind is dropped and a copy made", () => {
  const raw = JSON.stringify([mine, { id: "x", name: "Y", win: "?" }]); const s = fake({ [KINDS_KEY]: raw });
  assert.deepEqual(loadKinds(s), [mine]); assert.equal(s.m.get(KINDS_KEY + "-afrit"), raw);
});
test("built-in kinds are valid, unique, and have at most one kind of limit", () => {
  const s = fake(); saveKinds(s, BUILTIN); assert.deepEqual(loadKinds(s), BUILTIN);
  assert.equal(new Set(BUILTIN.map(k => k.id)).size, BUILTIN.length);
  for (const k of BUILTIN) assert.ok(k.target == null || k.rounds == null, k.name);
});
test("own versions replace built-in kinds with the same id", () => {
  const uno = { ...BUILTIN.find(k => k.id === "uno"), target: 300 };
  const all = mergeKinds([uno, mine]);
  assert.equal(all.length, BUILTIN.length + 1); assert.equal(all.find(k => k.id === "uno").target, 300);
});
test("Yatzy, félagsvist, Hi-lo and tíuþúsund come with their limits", () => {
  const r = id => { const k = BUILTIN.find(k => k.id === id); return k && [k.win, k.target, k.rounds]; };
  assert.deepEqual(["yatzy", "felagsvist", "hi-lo", "tiuthusund"].map(r),
    [["high", null, 15], ["high", null, 24], ["low", 100, null], ["high", 10000, null]]);
});
