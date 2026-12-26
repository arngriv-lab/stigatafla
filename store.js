// Vistun í símanum. Lyklarnir byrja á "stigatafla" því önnur öpp geta deilt sama léni.
import { CATEGORIES } from "./yatzy.js";

export const KEY = "stigatafla";
export const KINDS_KEY = "stigatafla-tegundir";

const validSheet = g => g.sheet == null || (g.sheet === "yatzy" && Array.isArray(g.cells) && g.cells.length === g.players.length &&
  g.cells.every(c => Array.isArray(c) && c.length === CATEGORIES.length && c.every(v => v === null || Number.isFinite(v))));
export const validGame = g => g && typeof g.id === "string" && Array.isArray(g.players) && g.players.length > 0 &&
  g.players.every(p => typeof p === "string") && Array.isArray(g.rounds) &&
  g.rounds.every(r => Array.isArray(r) && r.length === g.players.length && r.every(Number.isFinite)) && validSheet(g);
const limit = n => n === null || (Number.isInteger(n) && n > 0);
export const validKind = k => k && typeof k.id === "string" && typeof k.name === "string" && k.name !== "" &&
  (k.win === "high" || k.win === "low") && limit(k.target) && limit(k.rounds);

/** Les lista. Sé eitthvað ólæsilegt er frumgagnið afritað til hliðar áður en því er sleppt. */
function read(storage, key, valid) {
  const raw = storage.getItem(key);
  if (raw == null) return [];
  let items = null;
  try { items = JSON.parse(raw); } catch { /* afritað hér að neðan */ }
  const good = Array.isArray(items) ? items.filter(valid) : [];
  if (!Array.isArray(items) || good.length !== items.length) storage.setItem(key + "-afrit", raw);
  return good;
}
function write(storage, key, items) {
  try { storage.setItem(key, JSON.stringify(items)); return true; } catch { return false; }
}

export const load = storage => read(storage, KEY, validGame);
export const save = (storage, games) => write(storage, KEY, games);
export const loadKinds = storage => read(storage, KINDS_KEY, validKind);
export const saveKinds = (storage, kinds) => write(storage, KINDS_KEY, kinds);
