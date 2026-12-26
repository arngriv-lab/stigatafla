import { parseScore, totals, leaders, targetReached, knownNames, nameKey, winCounts, count, roundLimit, roundsDone, limitReached, sortKinds, started, roundCount, nextPlayer } from "./logic.js";
import { load, save, KEY, loadKinds, saveKinds, KINDS_KEY } from "./store.js";
import { BUILTIN, mergeKinds } from "./kinds.js";
import { CATEGORIES, UPPER, BONUS_AT, emptyCells, upperSum, bonus, filled } from "./yatzy.js";
import { xlsx } from "./xlsx.js";
import { statSheets, makeBackup, readBackup, merge } from "./export.js";

const app = document.getElementById("app");
const dlg = document.getElementById("dlg");
let games = [];
let own = []; // tegundir sem notandi bjó til eða breytti
let draft = null; // hálfútfyllt nýtt spil
let winFilter = ""; // tegund sem sigrar eru sýndir fyrir
try { games = load(localStorage); own = loadKinds(localStorage); } catch { setTimeout(() => toast("Get ekki lesið vistuð spil"), 0); }

// ---- Hjálparföll ----
/** Býr til element. Texti fer alltaf inn sem texti, aldrei sem HTML. */
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else if (v === true) el.setAttribute(k, "");
    else if (v !== false && v != null) el.setAttribute(k, v);
  }
  el.append(...kids.flat().filter(k => k != null && k !== false));
  return el;
}
let toastTimer;
function toast(text) {
  const t = document.getElementById("toast");
  t.textContent = text;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => (t.textContent = ""), 4000);
}
function commit() {
  let ok = false;
  try { ok = save(localStorage, games) && saveKinds(localStorage, own); } catch { /* geymsla lokuð */ }
  if (!ok) toast("Ekki tókst að vista í símanum");
  render();
}
const MONTHS = ["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"];
const date = ms => { const d = new Date(ms); return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const list = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " og " + names.at(-1);
const leaderNames = g => leaders(g).map(i => g.players[i]);
const num = n => String(n).replace("-", "−");
const rounds = g => count(roundCount(g), "umferð", "umferðir");
const kinds = () => mergeKinds(own);
const kindOf = id => kinds().find(k => k.id === id);
const gameName = g => (g.kind && kindOf(g.kind)?.name) || g.name || "Spil";
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const winText = x => (x.win === "low" ? "Lægsta skor vinnur" : "Hæsta skor vinnur");
const rule = g => winText(g) + (g.target != null ? `, spilað að ${g.target}` : "") + (g.maxRounds != null ? `, ${count(g.maxRounds, "umferð", "umferðir")}` : "");
const kindRule = k => winText(k) + (k.target != null ? `, spilað að ${k.target}` : "") +
  (k.rounds == null ? "" : k.split ? `, umferðir: ${k.rounds} ÷ fjöldi leikmanna` : `, ${count(k.rounds, "umferð", "umferðir")}`);
const back = href => h("a", { class: "btn back", href, "aria-label": "Til baka" }, "‹");

// ---- Forsíða ----
function home() {
  const byNew = [...games].sort((a, b) => (b.endedAt || b.startedAt) - (a.endedAt || a.startedAt));
  const open = byNew.filter(g => !g.endedAt), done = byNew.filter(g => g.endedAt);
  const played = new Map(done.filter(g => g.kind).map(g => [g.kind, gameName(g)]));
  if (!played.has(winFilter)) winFilter = "";
  const wins = winCounts(winFilter ? games.filter(g => g.kind === winFilter) : games);
  const item = g => h("li", {}, h("a", { href: "#/spil/" + g.id },
    h("div", {}, h("b", {}, gameName(g)), h("div", {}, list(g.players)), h("div", { class: "muted" }, `${date(g.startedAt)}, ${rounds(g)}`)),
    g.endedAt && h("mark", {}, leaderNames(g).join(", "))));
  return [
    h("div", { class: "top" }, h("h1", {}, "Stigatafla"), h("a", { class: "btn", href: "#/gogn" }, "Gögn")),
    !games.length && h("p", { class: "muted" }, "Veldu spil og leikmenn og skráðu stigin eftir hverja umferð."),
    open.length > 0 && h("section", {}, h("h2", {}, "Í gangi"), h("ul", { class: "list" }, open.map(item))),
    wins.length > 0 && h("section", {}, h("h2", {}, "Sigrar"),
      played.size > 0 && h("select", { id: "filter", "aria-label": "Sýna sigra í", style: "margin-bottom:8px", onchange: e => { winFilter = e.target.value; render(); document.getElementById("filter").focus(); } },
        h("option", { value: "" }, "Öll spil"), [...played].map(([id, name]) => h("option", { value: id, selected: id === winFilter }, name))),
      h("ul", { class: "list" }, wins.map(w =>
      h("li", { class: "line" }, h("span", {}, w.name),
        h("span", { class: "num" }, h("b", {}, count(w.wins, "sigur", "sigrar")), h("span", { class: "muted" }, ` í ${count(w.played, "spili", "spilum")}`)))))),
    done.length > 0 && h("section", {}, h("h2", {}, "Fyrri spil"), h("ul", { class: "list" }, done.map(item))),
    h("div", { class: "bottom" }, h("a", { class: "btn main", href: "#/nytt" }, "Nýtt spil")),
  ];
}

// ---- Gögn: Excel og öryggisafrit ----
const BACKUP_KEY = "stigatafla-afritad"; // hvenær afrit var síðast búið til
const stamp = () => { const d = new Date(), p = n => String(n).padStart(2, "0"); return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`; };

/** Sími: deilingarglugginn (vista í Skrár, senda í pósti). Annars niðurhal. Skilar false ef hætt var við. */
async function deliver(data, name, type) {
  const file = new File([data], name, { type });
  if (matchMedia("(pointer: coarse)").matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return true; }
    catch (e) { if (e.name === "AbortError") return false; /* annars niðurhal */ }
  }
  const url = URL.createObjectURL(file), a = h("a", { href: url, download: name });
  document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}
function dataPage() {
  let last = null;
  try { last = Number(localStorage.getItem(BACKUP_KEY)) || null; } catch { /* geymsla lokuð */ }
  const none = !games.length;
  const excel = () => deliver(xlsx(statSheets(games, gameName)), `stigatafla-${stamp()}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
  const backup = async () => {
    if (!await deliver(makeBackup(games, own), `stigatafla-afrit-${stamp()}.json`, "application/json")) return;
    try { localStorage.setItem(BACKUP_KEY, Date.now()); } catch { /* aðeins til upplýsingar */ }
    if (location.hash === "#/gogn") render();
  };
  const file = h("input", { type: "file", accept: ".json,application/json", hidden: true, id: "restore", onchange: async () => {
    const f = file.files[0];
    if (!f) return;
    const b = readBackup(await f.text().catch(() => ""));
    file.value = "";
    if (!b) return toast("Þetta er ekki öryggisafrit úr Stigatöflu");
    const g = merge(games, b.games), k = merge(own, b.kinds);
    const newGames = g.length - games.length, newKinds = k.length - own.length;
    const bad = b.dropped ? ` ${count(b.dropped, "færsla", "færslur")} í skránni ólæsileg og sleppt.` : "";
    if (!newGames && !newKinds) return toast("Ekkert nýtt í afritinu." + bad);
    confirmBox("Lesa inn afrit?", `Bætt við: ${count(newGames, "spil", "spil")}` + (newKinds ? ` og ${count(newKinds, "eigin regla", "eigin reglur")}` : "") + `. Það sem er í símanum helst óbreytt.${bad}`, "Lesa inn", () => {
      games = merge(games, b.games); own = merge(own, b.kinds); commit(); });
  } });
  return [
    h("div", { class: "top" }, back("#/"), h("h1", {}, "Gögn")),
    h("section", { class: "panel" }, h("h2", {}, "Tölfræði í Excel"), h("p", {}, "Sigrar, öll spil og hver umferð, á þremur blöðum."),
      h("button", { type: "button", class: "main", disabled: none, onclick: excel }, "Sækja Excel-skrá")),
    h("section", { class: "panel" }, h("h2", {}, "Öryggisafrit"),
      h("p", {}, "Stigin eru aðeins geymd í þessum síma. Geymdu afritið annars staðar, til dæmis í tölvupósti eða skýi."),
      h("p", { class: "muted" }, last ? `Síðast búið til ${date(last)}.` : "Ekkert afrit hefur verið búið til."),
      h("button", { type: "button", class: "main", disabled: none && !own.length, onclick: backup }, "Búa til öryggisafrit"),
      h("button", { type: "button", onclick: () => file.click() }, "Lesa inn afrit"), file),
  ];
}

// ---- Spilalisti ----
function kindList() {
  const item = (href, name, text) => h("li", {}, h("a", { href }, h("div", {}, h("b", {}, name), h("div", { class: "muted" }, text))));
  return [
    h("div", { class: "top" }, back("#/"), h("h1", {}, "Hvað á að spila?")),
    h("ul", { class: "list" }, sortKinds(kinds(), games).map(k => item("#/nytt/" + k.id, k.name, kindRule(k))),
      item("#/nytt/annad", "Annað spil", "Reglur valdar í þetta eina skipti")),
    h("div", { class: "bottom" }, h("a", { class: "btn main", href: "#/tegund/ny" }, "Bæta við spili")),
  ];
}

/** Reitir fyrir hver vinnur og hvenær spili lýkur. read() skilar reglunum eða null ef tala er ógild. */
function ruleFields(x, err) {
  let win = x.win, end = x.target != null ? "points" : x.rounds != null ? "rounds" : "none";
  const radio = (name, value, now, set, text) => h("label", {}, h("input", { type: "radio", name, value, checked: now === value, onchange: () => set(value) }), text);
  const n = h("input", { id: "limit", inputmode: "numeric", autocomplete: "off", maxlength: 7, value: x.target ?? x.rounds });
  const lbl = h("label", { class: "lbl", for: "limit", style: "margin-top:12px" });
  const split = h("input", { type: "checkbox", id: "split", checked: !!x.split });
  const splitRow = h("label", { class: "check" }, split, "Deila með fjölda leikmanna (t.d. 60 spil ÷ 4 = 15 umferðir)");
  const box = h("div", {}, lbl, n, splitRow);
  const paint = () => { box.hidden = end === "none"; splitRow.hidden = end !== "rounds"; lbl.textContent = end === "points" ? "Hversu mörg stig?" : "Hversu margar umferðir?"; };
  paint();
  return {
    el: h("div", { class: "stack" },
      h("fieldset", {}, h("legend", {}, "Hver vinnur?"), h("div", { class: "row seg" },
        radio("win", "high", win, v => (win = v), "Hæsta skor"), radio("win", "low", win, v => (win = v), "Lægsta skor"))),
      h("fieldset", {}, h("legend", {}, "Hvenær lýkur spilinu?"), h("div", { class: "row seg" },
        [["points", "Ákveðin stig"], ["rounds", "Fjöldi umferða"], ["none", "Engin mörk"]].map(([v, t]) =>
          radio("end", v, end, w => { end = w; paint(); }, t))), box)),
    read() {
      const v = end === "none" ? null : parseScore(n.value);
      if (end !== "none" && !(v > 0)) { err.textContent = "Sláðu inn heila tölu, stærri en 0."; n.focus(); return null; }
      return { win, target: end === "points" ? v : null, rounds: end === "rounds" ? v : null, split: end === "rounds" && split.checked };
    },
  };
}

// ---- Búa til eða breyta tegund ----
function editKind(k) {
  const err = h("p", { class: "err", role: "alert" });
  const name = h("input", { id: "kname", autocomplete: "off", maxlength: 40, value: k?.name });
  const notes = h("textarea", { id: "notes", maxlength: 1000, placeholder: "Til dæmis hvernig stigin eru talin" }, k?.notes ?? "");
  const rules = ruleFields(k ?? { win: "high", target: null, rounds: null }, err);
  const builtin = k && BUILTIN.find(b => b.id === k.id);
  const go = hash => { history.replaceState(null, "", hash); commit(); scrollTo(0, 0); };
  const submit = e => {
    e.preventDefault();
    const title = name.value.trim().replace(/\s+/g, " ");
    if (!title) { err.textContent = "Spilið þarf að heita eitthvað."; return name.focus(); }
    if (kinds().some(x => x.id !== k?.id && nameKey(x.name) === nameKey(title))) { err.textContent = "Það er þegar til spil með þessu nafni."; return name.focus(); }
    const r = rules.read();
    if (!r) return;
    const saved = { id: k?.id ?? newId(), name: title, ...r, notes: notes.value.trim() };
    own = [...own.filter(x => x.id !== saved.id), saved];
    go("#/nytt/" + saved.id);
  };
  return [
    h("div", { class: "top" }, back(k ? "#/nytt/" + k.id : "#/nytt"), h("h1", {}, k ? "Breyta spili" : "Bæta við spili"),
      k && !builtin && h("button", { type: "button", class: "danger", onclick: () => confirmBox(`Eyða ${k.name}?`, "Leikir sem þið hafið þegar spilað haldast í sögunni.", "Eyða", () => {
        own = own.filter(x => x.id !== k.id); go("#/nytt"); }) }, "Eyða")),
    h("form", { onsubmit: submit, oninput: () => (err.textContent = ""), novalidate: true, style: "display:contents" },
      h("div", {}, h("label", { class: "lbl", for: "kname" }, "Nafn"), name),
      rules.el,
      h("div", {}, h("label", { class: "lbl", for: "notes" }, "Minnispunktar um reglur (má sleppa)"), notes),
      builtin && own.some(x => x.id === k.id) && h("button", { type: "button", onclick: () => { own = own.filter(x => x.id !== k.id); go("#/nytt/" + k.id); } }, "Nota upphaflegar reglur"),
      h("div", { class: "bottom still" }, err, h("button", { class: "main" }, "Vista"))),
  ];
}

// ---- Nýtt spil ----
/** k er tegundin, eða null fyrir spil með reglum í eitt skipti. */
function newGame(k) {
  if (!draft) {
    const byNew = [...games].sort((a, b) => b.startedAt - a.startedAt);
    const last = byNew.find(g => k && g.kind === k.id) ?? byNew[0];
    draft = { players: last ? [...last.players] : [], names: knownNames(games), typed: "" };
  }
  const d = draft;
  const err = h("p", { class: "err", role: "alert" });
  const chips = h("div", { class: "chips" });
  const order = h("p", { class: "muted" });
  const splitText = h("p", {});
  const once = k ? null : ruleFields({ win: "high", target: null, rounds: null }, err);
  const has = n => d.players.some(p => nameKey(p) === nameKey(n));
  const paint = () => {
    chips.replaceChildren(...d.names.map(n => h("button", { type: "button", "aria-pressed": String(has(n)), onclick: e => {
      d.players = has(n) ? d.players.filter(p => nameKey(p) !== nameKey(n)) : [...d.players, n];
      const i = [...chips.children].indexOf(e.currentTarget);
      paint(); chips.children[i].focus();
    } }, n)));
    order.textContent = d.players.length ? "Röð: " + d.players.join(", ") : "Enginn valinn";
    splitText.textContent = k?.split && d.players.length > 1 ? `${count(roundLimit(k, d.players.length), "umferð", "umferðir")} með ${d.players.length} leikmönnum.` : "";
  };
  const nameInput = h("input", { id: "name", autocomplete: "off", autocapitalize: "words", enterkeyhint: "done", maxlength: 30, value: d.typed, "aria-label": "Nafn leikmanns", placeholder: "Nafn leikmanns",
    oninput: () => (d.typed = nameInput.value),
    onkeydown: e => { if (e.key === "Enter") { e.preventDefault(); add(); } } });
  const add = () => {
    const n = nameInput.value.trim().replace(/\s+/g, " ");
    if (!n) return;
    const known = d.names.find(x => nameKey(x) === nameKey(n));
    if (!known) d.names.push(n);
    if (!has(n)) d.players.push(known ?? n);
    nameInput.value = d.typed = ""; err.textContent = "";
    paint(); nameInput.focus();
  };
  const start = e => {
    e.preventDefault();
    add(); // nafn sem gleymdist að staðfesta
    if (d.players.length < 2) return void (err.textContent = "Veldu að minnsta kosti tvo leikmenn.");
    const r = k ?? once.read();
    if (!r) return;
    // Leikurinn geymir eigið afrit af reglunum, svo síðari breytingar á spilinu hafi ekki áhrif
    const g = { id: newId(), kind: k?.id ?? null, name: k?.name ?? null, players: d.players, win: r.win,
      target: r.target, maxRounds: roundLimit(r, d.players.length), rounds: [], startedAt: Date.now(), endedAt: null };
    if (k?.sheet) Object.assign(g, { sheet: k.sheet, cells: d.players.map(emptyCells) });
    games.push(g); draft = null;
    history.replaceState(null, "", "#/spil/" + g.id);
    commit();
    navigator.storage?.persist?.().catch(() => {});
  };
  paint();
  return [
    h("div", { class: "top" }, back("#/nytt"), h("h1", {}, k?.name ?? "Annað spil")),
    k && h("div", { class: "panel" }, h("b", {}, kindRule(k)), splitText, k.notes && h("p", { class: "muted" }, k.notes),
      !k.sheet && h("a", { class: "btn", href: "#/tegund/" + k.id }, "Breyta reglum")),
    h("form", { onsubmit: start, oninput: () => (err.textContent = ""), novalidate: true, style: "display:contents" },
      h("fieldset", {}, h("legend", {}, "Leikmenn"), chips, h("div", { class: "add" }, nameInput, h("button", { type: "button", onclick: add }, "Bæta við")), order),
      once?.el,
      h("div", { class: "bottom" }, err, h("button", { class: "main" }, "Byrja"))),
  ];
}

// ---- Stigatafla ----
function board(g) {
  const lead = leaders(g), sum = totals(g), ended = !!g.endedAt;
  const cls = i => (lead.includes(i) ? "lead" : null);
  const finish = () => { g.endedAt = Date.now(); commit(); };
  const names = list(leaderNames(g));
  const winners = lead.length > 1 ? `Jafntefli: ${names}` : ended ? `${names} vann` : `Efst í stigum: ${names}`;
  return [
    h("div", { class: "top" }, back("#/"),
      h("h1", {}, gameName(g)),
      h("button", { type: "button", class: "danger", onclick: () => confirmBox("Eyða þessu spili?", "Stigin hverfa og ekki er hægt að ná í þau aftur.", "Eyða spili", () => {
        games = games.filter(x => x.id !== g.id); history.replaceState(null, "", "#/"); commit(); }) }, "Eyða")),
    h("div", {}, h("b", {}, ended ? `Lokið, ${rounds(g)}` : roundsDone(g) ? `${rounds(g)} af ${g.maxRounds}` : `Umferð ${roundCount(g) + 1}` + (g.maxRounds != null ? ` af ${g.maxRounds}` : "") + (g.sheet ? `. Næst: ${g.players[nextPlayer(g)]}` : "")),
      h("p", { class: "muted" }, `${date(g.startedAt)}. ${rule(g)}.`)),
    ended ? h("div", { class: "note" }, h("b", {}, winners))
      : limitReached(g) && h("div", { class: "note" }, h("b", {}, `${targetReached(g) ? `${g.target} stigum náð` : g.sheet ? "Allir reitir fylltir" : "Síðustu umferð lokið"}. ${winners}`), h("button", { type: "button", onclick: finish }, "Ljúka spili")),
    g.sheet ? yatzySheet(g, lead, sum) : h("div", { class: "sheet", tabindex: 0, role: "region", "aria-label": "Stigatafla" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", { scope: "col", "aria-label": "Umferð" }, "Nr."), g.players.map((p, i) => h("th", { scope: "col", class: cls(i) }, p, lead.includes(i) && " ★")))),
      h("tbody", {}, g.rounds.map((r, n) => h("tr", ended ? {} : { "data-edit": n, onclick: () => roundBox(g, n) },
        h("th", { scope: "row" }, ended ? n + 1 : h("button", { type: "button", "aria-label": `Breyta umferð ${n + 1}` }, n + 1)),
        r.map(v => h("td", {}, num(v)))))),
      h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Alls"), sum.map((v, i) => h("td", { class: cls(i) }, num(v))))))),
    kindOf(g.kind)?.notes && h("details", { class: "panel" }, h("summary", {}, "Reglur"), h("p", {}, kindOf(g.kind).notes)),
    !ended && h("p", { class: "muted" }, g.sheet ? "Smelltu á reit til að skrá eða leiðrétta." : g.rounds.length ? "Smelltu á umferð til að leiðrétta hana." : "Engin umferð skráð enn."),
    h("div", { class: "bottom row" + (g.sheet ? " still" : "") }, ended
      ? h("button", { type: "button", onclick: () => { g.endedAt = null; commit(); } }, "Opna aftur til að breyta")
      : [started(g) && !limitReached(g) && h("button", { type: "button", style: "min-height:56px", onclick: () => confirmBox("Ljúka spilinu?", winners + ".", "Ljúka spili", finish) }, "Ljúka"),
         !g.sheet && h("button", { type: "button", class: "main", style: "flex:2", onclick: () => roundBox(g, null) }, "Ný umferð")]),
  ];
}

// ---- Yatzy-blað ----
function yatzySheet(g, lead, sum) {
  const cls = i => (lead.includes(i) ? "lead" : null);
  const row = (c, n) => h("tr", {}, h("th", { scope: "row" }, c.name), g.cells.map((cells, i) => {
    const v = cells[n], text = v === null ? "" : v === 0 ? "–" : v;
    return h("td", {}, g.endedAt ? text : h("button", { type: "button", id: `c${i}-${n}`,
      "aria-label": `${g.players[i]}, ${c.name}: ${v === null ? "autt" : v === 0 ? "strikað út" : v}`, onclick: () => cellBox(g, i, n) }, text));
  }));
  // Bónus: 50 ef náð, strik ef hann næst ekki, annars hve mörg stig vantar
  const bonusText = c => bonus(c) || (filled(c.slice(0, UPPER)) === UPPER ? "–" : h("small", {}, `vantar ${BONUS_AT - upperSum(c)}`));
  return h("div", { class: "sheet yatzy", tabindex: 0, role: "region", "aria-label": "Yatzy-blað" }, h("table", {},
    h("thead", {}, h("tr", {}, h("th", { scope: "col", "aria-label": "Reitur" }), g.players.map((p, i) => h("th", { scope: "col", class: cls(i) }, p, lead.includes(i) && " ★")))),
    h("tbody", {}, CATEGORIES.slice(0, UPPER).map(row),
      h("tr", { class: "sub" }, h("th", { scope: "row" }, "Efri hluti"), g.cells.map(c => h("td", {}, upperSum(c)))),
      h("tr", { class: "sub" }, h("th", { scope: "row" }, "Bónus"), g.cells.map(c => h("td", {}, bonusText(c)))),
      CATEGORIES.slice(UPPER).map((c, n) => row(c, n + UPPER))),
    h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Alls"), sum.map((v, i) => h("td", { class: cls(i) }, v))))));
}

/** Skráir reit n hjá leikmanni i. */
function cellBox(g, i, n) {
  const c = CATEGORIES[n], now = g.cells[i][n];
  const set = v => {
    const { scrollTop, scrollLeft } = app.querySelector(".sheet");
    g.cells[i][n] = v;
    dlg.close(); commit();
    // Taflan er teiknuð upp á nýtt; halda staðnum á blaðinu
    document.getElementById(`c${i}-${n}`)?.focus({ preventScroll: true });
    Object.assign(app.querySelector(".sheet"), { scrollTop, scrollLeft });
  };
  const pick = (v, text = v) => h("button", { type: "button", "aria-pressed": String(now === v), onclick: () => set(v) }, text);
  show(h("div", { class: "stack" }, h("h2", {}, `${g.players[i]}: ${c.name}`),
    h("div", { class: "picks" }, c.values.map(v => pick(v))),
    pick(0, "Strika út (0)"),
    h("div", { class: "row" }, cancel(), now !== null && h("button", { type: "button", onclick: () => set(null) }, "Tæma reit"))));
}

// ---- Gluggar ----
function show(content) { dlg.replaceChildren(content); dlg.showModal(); }
const cancel = () => h("button", { type: "button", onclick: () => dlg.close() }, "Hætta við");

function confirmBox(title, text, yes, action) {
  show(h("form", { onsubmit: e => { e.preventDefault(); dlg.close(); action(); } },
    h("h2", {}, title), h("p", {}, text), h("div", { class: "row" }, cancel(), h("button", { class: "main" }, yes))));
}

/** Skráir nýja umferð (n = null) eða leiðréttir umferð n. */
function roundBox(g, n) {
  const err = h("p", { class: "err", role: "alert" });
  const inputs = g.players.map((_, i) => h("input", { id: "p" + i, inputmode: "numeric", autocomplete: "off", maxlength: 8,
    enterkeyhint: i < g.players.length - 1 ? "next" : "done", value: n == null ? null : g.rounds[n][i], placeholder: "0",
    onfocus: e => e.target.select(),
    oninput: e => { e.target.removeAttribute("aria-invalid"); err.textContent = ""; },
    onkeydown: e => { if (e.key === "Enter" && inputs[i + 1]) { e.preventDefault(); inputs[i + 1].focus(); } } }));
  const flip = i => {
    const el = inputs[i], v = el.value.trim();
    el.value = /^[-−–]/.test(v) ? v.slice(1) : "-" + v;
    el.focus(); el.setSelectionRange(el.value.length, el.value.length);
  };
  const submit = e => {
    e.preventDefault();
    const scores = inputs.map(el => parseScore(el.value));
    inputs.forEach((el, i) => el.setAttribute("aria-invalid", String(scores[i] === null)));
    const bad = scores.indexOf(null);
    if (bad >= 0) { err.textContent = "Stig þurfa að vera heilar tölur."; return inputs[bad].focus(); }
    if (n == null) g.rounds.push(scores); else g.rounds[n] = scores;
    dlg.close(); commit();
    if (n == null) { const s = app.querySelector(".sheet"); s.scrollTop = s.scrollHeight; }
  };
  show(h("form", { onsubmit: submit, novalidate: true },
    h("h2", {}, n == null ? `Umferð ${g.rounds.length + 1}` : `Breyta umferð ${n + 1}`),
    g.players.map((p, i) => h("div", { class: "entry" }, h("label", { for: "p" + i }, p),
      h("button", { type: "button", "aria-label": `Skipta um formerki hjá ${p}`, onclick: () => flip(i) }, "±"), inputs[i])),
    err,
    h("div", { class: "row" }, cancel(), h("button", { class: "main" }, "Vista")),
    n != null && h("button", { type: "button", class: "danger", onclick: () => { dlg.close(); confirmBox(`Eyða umferð ${n + 1}?`, "Samtalan reiknast upp á nýtt.", "Eyða umferð", () => { g.rounds.splice(n, 1); commit(); }); } }, "Eyða umferð")));
  inputs[0].focus();
}

// ---- Leiðir ----
function render() {
  const [, page, id] = location.hash.split("/");
  const g = page === "spil" && games.find(x => x.id === id);
  const k = kindOf(id);
  if (page !== "nytt" && page !== "tegund") draft = null;
  const view = page === "nytt" ? (k || id === "annad" ? newGame(k) : kindList())
    : page === "tegund" ? ((k && !k.sheet) || id === "ny" ? editKind(k) : kindList())
    : page === "gogn" ? dataPage() : g ? board(g) : home();
  app.replaceChildren(...view.filter(Boolean));
}
addEventListener("hashchange", () => { if (dlg.open) dlg.close(); render(); scrollTo(0, 0); });
// Annar flipi breytti gögnunum
addEventListener("storage", e => { if (e.key === KEY || e.key === KINDS_KEY) { if (dlg.open) dlg.close(); games = load(localStorage); own = loadKinds(localStorage); render(); } });
render();
navigator.serviceWorker?.register("sw.js").catch(() => {});
