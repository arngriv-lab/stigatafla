// Tölfræði fyrir Excel og öryggisafrit. Engin tengsl við skjá eða geymslu.
import { totals, leaders, winCounts, started } from "./logic.js";
import { CATEGORIES, bonus } from "./yatzy.js";
import { validGame, validKind } from "./store.js";

/** Hver skráning í leik: [heiti, leikmaður, stig]. Summan er alltaf jöfn samtölunni. */
function entries(g) {
  if (!g.sheet) return g.rounds.flatMap((r, n) => r.map((v, i) => [`Umferð ${n + 1}`, i, v]));
  return g.cells.flatMap((c, i) => [
    ...c.flatMap((v, n) => (v === null ? [] : [[CATEGORIES[n].name, i, v]])),
    ...(bonus(c) ? [["Bónus", i, bonus(c)]] : [])]);
}

/** Blöðin í Excel-skránni. nameOf(leikur) gefur nafn spilsins. */
export function statSheets(games, nameOf) {
  const sorted = [...games].sort((a, b) => a.startedAt - b.startedAt);
  const names = [...new Set(sorted.filter(g => g.endedAt).map(nameOf))].sort((a, b) => a.localeCompare(b, "is"));
  const wins = (label, list) => winCounts(list).map(w => [label, w.name, w.wins, w.played, w.wins / w.played]);
  return [
    { name: "Sigrar", widths: [22, 22, 10, 10, 14], percent: 4, rows: [["Spil", "Leikmaður", "Sigrar", "Spiluð", "Sigurhlutfall"],
      ...wins("Öll spil", sorted), ...names.flatMap(n => wins(n, sorted.filter(g => nameOf(g) === n)))] },
    { name: "Spil", widths: [13, 22, 10, 22, 10, 8, 8], rows: [["Dagsetning", "Spil", "Staða", "Leikmaður", "Stig", "Sæti", "Sigur"],
      ...sorted.flatMap(g => {
        const t = totals(g), top = leaders(g);
        return g.players.map((p, i) => [new Date(g.startedAt), nameOf(g), g.endedAt ? "Lokið" : "Í gangi", p, t[i],
          started(g) ? 1 + t.filter(v => (g.win === "low" ? v < t[i] : v > t[i])).length : null,
          g.endedAt ? Number(top.includes(i)) : null]);
      })] },
    { name: "Umferðir", widths: [13, 22, 16, 22, 10], rows: [["Dagsetning", "Spil", "Umferð eða reitur", "Leikmaður", "Stig"],
      ...sorted.flatMap(g => entries(g).map(([label, i, v]) => [new Date(g.startedAt), nameOf(g), label, g.players[i], v]))] },
  ];
}

const APP = "stigatafla";
export const makeBackup = (games, kinds) => JSON.stringify({ app: APP, version: 1, games, kinds });

/** Les afrit; null ef skráin er ekki afrit úr appinu. dropped er fjöldi ógildra færslna sem var sleppt. */
export function readBackup(text) {
  let b;
  try { b = JSON.parse(text); } catch { return null; }
  if (b?.app !== APP || !Array.isArray(b.games) || !Array.isArray(b.kinds)) return null;
  const games = b.games.filter(g => validGame(g) && Number.isFinite(g.startedAt) && (g.win === "high" || g.win === "low"));
  const kinds = b.kinds.filter(validKind);
  return { games, kinds, dropped: b.games.length + b.kinds.length - games.length - kinds.length };
}

/** Bætir við færslum með ný auðkenni; það sem fyrir er helst óbreytt. */
export function merge(mine, incoming) {
  const seen = new Set(mine.map(x => x.id));
  return [...mine, ...incoming.filter(x => !seen.has(x.id) && seen.add(x.id))];
}
