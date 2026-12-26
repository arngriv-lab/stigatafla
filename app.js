import { parseScore, totals, leaders, targetReached, knownNames, nameKey, winCounts, count } from "./logic.js";
import { load, save, KEY } from "./store.js";

const app = document.getElementById("app");
const dlg = document.getElementById("dlg");
let games = [];
let draft = null; // hálfútfyllt nýtt spil
try { games = load(localStorage); } catch { setTimeout(() => toast("Get ekki lesið vistuð spil"), 0); }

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
  try { ok = save(localStorage, games); } catch { /* geymsla lokuð */ }
  if (!ok) toast("Ekki tókst að vista í símanum");
  render();
}
const MONTHS = ["janúar", "febrúar", "mars", "apríl", "maí", "júní", "júlí", "ágúst", "september", "október", "nóvember", "desember"];
const date = ms => { const d = new Date(ms); return `${d.getDate()}. ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
const list = names => names.length < 2 ? names.join("") : names.slice(0, -1).join(", ") + " og " + names.at(-1);
const leaderNames = g => leaders(g).map(i => g.players[i]);
const num = n => String(n).replace("-", "−");
const rounds = g => count(g.rounds.length, "umferð", "umferðir");
const rule = g => (g.win === "low" ? "Lægsta skor vinnur" : "Hæsta skor vinnur") + (g.target != null ? `, spilað að ${g.target}` : "");

// ---- Forsíða ----
function home() {
  const byNew = [...games].sort((a, b) => (b.endedAt || b.startedAt) - (a.endedAt || a.startedAt));
  const open = byNew.filter(g => !g.endedAt), done = byNew.filter(g => g.endedAt), wins = winCounts(games);
  const item = g => h("li", {}, h("a", { href: "#/spil/" + g.id },
    h("div", {}, h("div", {}, list(g.players)), h("div", { class: "muted" }, `${date(g.startedAt)}, ${rounds(g)}`)),
    g.endedAt && h("mark", {}, leaderNames(g).join(", "))));
  return [
    h("h1", {}, "Stigatafla"),
    !games.length && h("p", { class: "muted" }, "Byrjaðu nýtt spil, veldu leikmenn og skráðu stigin eftir hverja umferð."),
    open.length > 0 && h("section", {}, h("h2", {}, "Í gangi"), h("ul", { class: "list" }, open.map(item))),
    wins.length > 0 && h("section", {}, h("h2", {}, "Sigrar"), h("ul", { class: "list" }, wins.map(w =>
      h("li", { class: "line" }, h("span", {}, w.name),
        h("span", { class: "num" }, h("b", {}, count(w.wins, "sigur", "sigrar")), h("span", { class: "muted" }, ` í ${count(w.played, "spili", "spilum")}`)))))),
    done.length > 0 && h("section", {}, h("h2", {}, "Fyrri spil"), h("ul", { class: "list" }, done.map(item))),
    h("div", { class: "bottom" }, h("a", { class: "btn main", href: "#/nytt" }, "Nýtt spil")),
  ];
}

// ---- Nýtt spil ----
function newGame() {
  if (!draft) {
    const last = [...games].sort((a, b) => b.startedAt - a.startedAt)[0];
    draft = { players: last ? [...last.players] : [], names: knownNames(games), win: last?.win ?? "high", target: last?.target ?? "", typed: "" };
  }
  const d = draft;
  const err = h("p", { class: "err", role: "alert" });
  const chips = h("div", { class: "chips" });
  const order = h("p", { class: "muted" });
  const has = n => d.players.some(p => nameKey(p) === nameKey(n));
  const paint = () => {
    chips.replaceChildren(...d.names.map(n => h("button", { type: "button", "aria-pressed": String(has(n)), onclick: e => {
      d.players = has(n) ? d.players.filter(p => nameKey(p) !== nameKey(n)) : [...d.players, n];
      const i = [...chips.children].indexOf(e.currentTarget);
      paint(); chips.children[i].focus();
    } }, n)));
    order.textContent = d.players.length ? "Röð: " + d.players.join(", ") : "Enginn valinn";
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
  const radio = (value, text) => h("label", {}, h("input", { type: "radio", name: "win", value, checked: d.win === value, onchange: () => (d.win = value) }), text);
  const target = h("input", { id: "target", inputmode: "numeric", autocomplete: "off", value: d.target, placeholder: "Enginn hámarksfjöldi", oninput: () => (d.target = target.value) });
  const start = e => {
    e.preventDefault();
    add(); // nafn sem gleymdist að staðfesta
    const t = String(target.value).trim();
    if (d.players.length < 2) return void (err.textContent = "Veldu að minnsta kosti tvo leikmenn.");
    if (t && !(parseScore(t) > 0)) { err.textContent = "Stigafjöldinn þarf að vera heil tala, stærri en 0."; return target.focus(); }
    const g = { id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6), players: d.players, win: d.win,
      target: t ? parseScore(t) : null, rounds: [], startedAt: Date.now(), endedAt: null };
    games.push(g); draft = null;
    history.replaceState(null, "", "#/spil/" + g.id);
    commit();
    navigator.storage?.persist?.().catch(() => {});
  };
  paint();
  return [
    h("div", { class: "top" }, h("a", { class: "btn back", href: "#/", "aria-label": "Til baka" }, "‹"), h("h1", {}, "Nýtt spil")),
    h("form", { onsubmit: start, novalidate: true, style: "display:contents" },
      h("fieldset", {}, h("legend", {}, "Leikmenn"), chips, h("div", { class: "add" }, nameInput, h("button", { type: "button", onclick: add }, "Bæta við")), order),
      h("fieldset", {}, h("legend", {}, "Hver vinnur?"), h("div", { class: "row seg" }, radio("high", "Hæsta skor"), radio("low", "Lægsta skor"))),
      h("div", {}, h("label", { class: "lbl", for: "target" }, "Spilað að (má sleppa)"), target,
        h("p", { class: "muted" }, "Appið lætur vita þegar einhver nær þessum stigum.")),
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
    h("div", { class: "top" }, h("a", { class: "btn back", href: "#/", "aria-label": "Til baka" }, "‹"),
      h("h1", {}, ended ? "Lokið spil" : "Spil í gangi"),
      h("button", { type: "button", class: "danger", onclick: () => confirmBox("Eyða þessu spili?", "Stigin hverfa og ekki er hægt að ná í þau aftur.", "Eyða spili", () => {
        games = games.filter(x => x.id !== g.id); history.replaceState(null, "", "#/"); commit(); }) }, "Eyða")),
    h("p", { class: "muted" }, `${date(g.startedAt)}. ${rule(g)}.`),
    ended ? h("div", { class: "note" }, h("b", {}, winners))
      : targetReached(g) && h("div", { class: "note" }, h("b", {}, `${g.target} stigum náð. ${winners}`), h("button", { type: "button", onclick: finish }, "Ljúka spili")),
    h("div", { class: "sheet", tabindex: 0, role: "region", "aria-label": "Stigatafla" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", { scope: "col", "aria-label": "Umferð" }, "Nr."), g.players.map((p, i) => h("th", { scope: "col", class: cls(i) }, p, lead.includes(i) && " ★")))),
      h("tbody", {}, g.rounds.map((r, n) => h("tr", ended ? {} : { "data-edit": n, onclick: () => roundBox(g, n) },
        h("th", { scope: "row" }, ended ? n + 1 : h("button", { type: "button", "aria-label": `Breyta umferð ${n + 1}` }, n + 1)),
        r.map(v => h("td", {}, num(v)))))),
      h("tfoot", {}, h("tr", {}, h("th", { scope: "row" }, "Alls"), sum.map((v, i) => h("td", { class: cls(i) }, num(v))))))),
    !ended && h("p", { class: "muted" }, g.rounds.length ? "Smelltu á umferð til að leiðrétta hana." : "Engin umferð skráð enn."),
    h("div", { class: "bottom row" }, ended
      ? h("button", { type: "button", onclick: () => { g.endedAt = null; commit(); } }, "Opna aftur til að breyta")
      : [g.rounds.length > 0 && !targetReached(g) && h("button", { type: "button", style: "min-height:56px", onclick: () => confirmBox("Ljúka spilinu?", winners + ".", "Ljúka spili", finish) }, "Ljúka"),
         h("button", { type: "button", class: "main", style: "flex:2", onclick: () => roundBox(g, null) }, "Ný umferð")]),
  ];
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
    if (n == null && inputs.every(el => !el.value.trim())) { err.textContent = "Skráðu stig hjá að minnsta kosti einum."; return inputs[0].focus(); }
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
  if (page !== "nytt") draft = null;
  app.replaceChildren(...(page === "nytt" ? newGame() : g ? board(g) : home()).filter(Boolean));
}
addEventListener("hashchange", () => { if (dlg.open) dlg.close(); render(); scrollTo(0, 0); });
// Annar flipi breytti gögnunum
addEventListener("storage", e => { if (e.key === KEY) { if (dlg.open) dlg.close(); games = load(localStorage); render(); } });
render();
navigator.serviceWorker?.register("sw.js").catch(() => {});
