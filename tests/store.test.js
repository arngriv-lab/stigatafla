import test from "node:test";
import assert from "node:assert/strict";
import { load, save, KEY } from "../store.js";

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
