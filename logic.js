// Reglur um stig. Engin tengsl við skjá eða geymslu.
import { sheetTotal, filled } from "./yatzy.js";

/** Heil tala úr texta; auður reitur er 0, ógildur texti er null. */
export function parseScore(text) {
  const t = text.trim().replace(/[−–]/g, "-");
  if (t === "") return 0;
  return /^-?\d{1,7}$/.test(t) ? Number(t) || 0 : null;
}

export const totals = g => g.sheet ? g.cells.map(sheetTotal) : g.players.map((_, i) => g.rounds.reduce((sum, r) => sum + r[i], 0));

export const started = g => (g.sheet ? g.cells.some(c => filled(c) > 0) : g.rounds.length > 0);
/** Umferðir sem allir hafa lokið. */
export const roundCount = g => (g.sheet ? Math.min(...g.cells.map(filled)) : g.rounds.length);
/** Sá sem hefur fyllt fæsta reiti á blaði, eða -1 ef allt er fyllt. */
export const nextPlayer = g => (roundsDone(g) ? -1 : g.cells.findIndex(c => filled(c) === roundCount(g)));

/** Sæti (index) allra sem eru efstir; tómt ef ekkert er skráð. */
export function leaders(g) {
  if (!started(g)) return [];
  const t = totals(g);
  const best = g.win === "low" ? Math.min(...t) : Math.max(...t);
  return t.flatMap((v, i) => (v === best ? [i] : []));
}

export const targetReached = g => g.target != null && totals(g).some(t => t >= g.target);

export const nameKey = name => name.trim().toLocaleLowerCase("is");
const newestFirst = games => [...games].sort((a, b) => b.startedAt - a.startedAt);

/** Hvert nafn einu sinni, nýjasti ritháttur, í stafrófsröð. */
export function knownNames(games) {
  const seen = new Map();
  for (const g of newestFirst(games)) for (const p of g.players) if (!seen.has(nameKey(p))) seen.set(nameKey(p), p);
  return [...seen.values()].sort((a, b) => a.localeCompare(b, "is"));
}

/** Sigrar í spilum sem er lokið; jafntefli telst sigur hjá öllum efstu. */
export function winCounts(games) {
  const by = new Map();
  for (const g of newestFirst(games).filter(g => g.endedAt)) {
    const top = leaders(g);
    g.players.forEach((name, i) => {
      const k = nameKey(name);
      if (!by.has(k)) by.set(k, { name, wins: 0, played: 0 });
      by.get(k).played++;
      if (top.includes(i)) by.get(k).wins++;
    });
  }
  return [...by.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name, "is"));
}

/** Íslensk tölubeyging: 1, 21, 31 … taka eintölu en 11 ekki. */
export const count = (n, one, many) => `${n} ${n % 10 === 1 && n % 100 !== 11 ? one : many}`;

/** Fjöldi umferða í spili af þessari tegund, eða null ef engin mörk eru. */
export const roundLimit = (kind, players) =>
  kind.rounds == null ? null : kind.split ? Math.max(1, Math.floor(kind.rounds / players)) : kind.rounds;

export const roundsDone = g => g.maxRounds != null && roundCount(g) >= g.maxRounds;
export const limitReached = g => targetReached(g) || roundsDone(g);

/** Síðast spiluðu tegundir fremst, svo stafrófsröð. */
export function sortKinds(kinds, games) {
  const last = new Map();
  for (const g of games) if (g.kind) last.set(g.kind, Math.max(last.get(g.kind) ?? 0, g.startedAt));
  return [...kinds].sort((a, b) => (last.get(b.id) ?? 0) - (last.get(a.id) ?? 0) || a.name.localeCompare(b.name, "is"));
}
