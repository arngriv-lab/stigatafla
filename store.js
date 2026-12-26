// Vistun í símanum. Lykillinn byrjar á "stigatafla" því önnur öpp geta deilt sama léni.
export const KEY = "stigatafla";

const valid = g => g && typeof g.id === "string" && Array.isArray(g.players) && g.players.length > 0 &&
  g.players.every(p => typeof p === "string") && Array.isArray(g.rounds) &&
  g.rounds.every(r => Array.isArray(r) && r.length === g.players.length && r.every(Number.isFinite));

export function load(storage) {
  const raw = storage.getItem(KEY);
  if (raw == null) return [];
  let games = null;
  try { games = JSON.parse(raw); } catch { /* afritað hér að neðan */ }
  const good = Array.isArray(games) ? games.filter(valid) : [];
  if (!Array.isArray(games) || good.length !== games.length) storage.setItem(KEY + "-afrit", raw);
  return good;
}

export function save(storage, games) {
  try { storage.setItem(KEY, JSON.stringify(games)); return true; } catch { return false; }
}
