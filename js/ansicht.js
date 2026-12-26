// Die Bereiche „Karte“, „Spot“ und „Loot“ in der Seitentafel.
import { GRUPPEN, EBENEN, EIGENE, KASTEN, RAR, deutsch, behaelterName, art } from "./daten.js";
import { $, el, ikon, taste } from "./dialog.js";
const API = "https://prod.fn-api.cc/v1";
export const proz = p => p <= 0 ? "0\u00a0%" : p < .001 ? "<\u00a00,1\u00a0%" : p > .999 && p < 1 ? ">\u00a099,9\u00a0%" : (p * 100).toLocaleString("de-DE", { maximumFractionDigits: p < .1 || (p > .99 && p < 1) ? 1 : 0 }) + "\u00a0%";
const viele = n => n.toLocaleString("de-DE");
export const merke = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* privat */ } };
export const hole = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const laden = n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw Error(n); return r.json(); });

let karte, k, waehle, zeigTab;
export function starte(o) {
  ({ karte, waehle, zeigTab } = o);
  const alt = hole("dropheat-ebenen");
  for (const e in EBENEN) if (alt ? alt.an?.includes(e) : EBENEN[e].an) karte.an.add(e);
  karte.floor = !!alt?.floor; karte.namen = alt?.namen !== false;
}
const reload = () => k.art === "reload";
const chance = e => (reload() && EBENEN[e].pr) || EBENEN[e].p;
const anzahl = e => (karte.d.layers[e] || []).length;

// Neue Insel: Objekte und Loot-Tabelle nachladen
let objekte = {}, schnapp = {};
export async function wechsle(neu) {
  k = neu; treffer = null; pool = k.pools[0][1]; behaelter = schnapp[k.id]?.containers || null;
  karte.zeigeKarte(k, objekte[k.id]); alles();
  try {
    const [o, l] = await Promise.all([k.objekte ? objekte[k.id] ||= await laden(k.id) : null, schnapp[k.id] ||= await laden("loot-" + k.id)]);
    if (k !== neu) return;
    if (o) karte.setzeObjekte(o);
    behaelter ||= l.containers; alles();
  } catch { if (k === neu) $("#ebenen").prepend(el("p", { class: "fehler" }, "Die Daten dieser Karte konnten nicht geladen werden. Lade die Seite neu.")); }
  ladeLoot();
}
function alles() { zeigeEbenen(); zeigeSpot(); zeigeLoot(); }

/* ---------- Karte ---------- */
const sichere = () => merke("dropheat-ebenen", { an: [...karte.an], floor: karte.floor, namen: karte.namen });
function zeigeEbenen() {
  const schalter = (an, fn) => el("input", { type: "checkbox", checked: an, onchange: e => { fn(e.target.checked); sichere(); karte.neu(); } });
  const orte = k.pois.filter(p => p[3] || reload()).sort((a, b) => a[0].localeCompare(b[0], "de")), da = !!k.objekte;
  const sprung = el("select", { id: "ort", onchange: e => { const p = orte[e.target.value]; if (p) { karte.hin(p[1], p[2], .011); zeigTab(null); } } }, el("option", { value: "" }, "Ort auswählen"), orte.map((p, i) => el("option", { value: i }, p[0])));
  const skala = el("div", {}, el("div", { class: "skala" }, "wenig", el("b"), "viel"), el("p", { class: "leise" }, "Jeder Kreis ist eine Stelle mit Floor Loot, die Zahl sagt, wie viele Punkte dort liegen. Der Platz ist aus den Spieldateien errechnet und meist auf 10 bis 30 m genau. Gestrichelte Felder mit „?“ siehst du beim Reinzoomen: Dort liegt auch Floor Loot, aber der Platz im Feld ist nicht bekannt."));
  skala.hidden = !karte.floor;
  $("#ebenen").replaceChildren(...[
    !da && el("div", { class: "hinweis" }, el("p", {}, "Für diese Insel stehen keine Kisten-Standorte in den Spieldateien. Trag sie selbst ein, dann sieht sie dein ganzes Team."), !document.body.classList.contains("schau") && taste("Kisten eintragen", () => waehle("objekt"), "")),
    da && reload() && el("div", { class: "hinweis" }, el("p", {}, "Die Standorte stammen aus der Battle-Royale-Version dieser Insel. In Reload kann Einzelnes anders stehen.")),
    da && el("h2", {}, "Floor Loot"),
    da && el("label", { class: "ebene" }, ikon("floor"), el("span", {}, "Floor Loot anzeigen"), el("span"), el("span", { class: "n" }, viele([...karte.d.boden, ...karte.d.floor].reduce((s, f) => s + f[3], 0))), schalter(karte.floor, v => { karte.floor = v; skala.hidden = !v; })),
    da && skala,
    da && GRUPPEN.map(([titel, ks]) => {
      ks = ks.filter(anzahl); if (!ks.length) return null;
      const alle = () => ks.every(e => karte.an.has(e)), box = el("div");
      const knopf = el("button", { type: "button", class: "link", onclick: () => { const v = !alle(); ks.forEach(e => v ? karte.an.add(e) : karte.an.delete(e)); sichere(); fuelle(); karte.neu(); } });
      const fuelle = () => {
        knopf.textContent = alle() ? "Alle aus" : "Alle an";
        box.replaceChildren(...ks.map(e => el("label", { class: "ebene", title: EBENEN[e].info }, ikon(e), el("span", {}, EBENEN[e].name), el("span", { class: "p" }, chance(e) ? proz(chance(e)) : ""), el("span", { class: "n" }, viele(anzahl(e))), schalter(karte.an.has(e), v => { v ? karte.an.add(e) : karte.an.delete(e); knopf.textContent = alle() ? "Alle aus" : "Alle an"; }))));
      };
      fuelle(); return [el("div", { class: "kopfzeile" }, el("h2", {}, titel), knopf), box];
    }),
    da && el("p", { class: "leise", style: "margin-top:14px" }, "Prozent: Chance, dass das Objekt in einer Runde dasteht. Zahl daneben: Anzahl der Standorte. Ohne Prozent ist die Chance nicht bekannt."),
    el("h2", {}, "Orte"), sprung,
    el("label", { class: "ebene", style: "margin-top:8px" }, ikon("text"), el("span", {}, "Ortsnamen anzeigen"), el("span"), el("span"), schalter(karte.namen, v => karte.namen = v)),
    el("h2", {}, "Quellen"),
    el("p", { class: "leise" }, "Standorte, Chancen und Item-Bilder stammen aus den Spieldateien, bereitgestellt von ", el("a", { href: "https://fn-api.cc", target: "_blank", rel: "noopener" }, "FN Api"), " und ", el("a", { href: "https://fortnite-api.com", target: "_blank", rel: "noopener" }, "Fortnite-API.com"), "."),
    el("p", { class: "leise" }, "Inoffizielles, kostenloses Fan-Projekt, nicht von Epic Games. Portions of the materials used are trademarks and/or copyrighted works of Epic Games, Inc. All rights reserved by Epic. This material is not official and is not endorsed by Epic."),
    el("p", { class: "leise" }, el("a", { href: "datenschutz.html" }, "Datenschutz")),
  ].flat(3).filter(Boolean));
}

/* ---------- Loot-Tabellen ---------- */
let pool, behaelter = null, live = false;
const chanceBox = (c, i) => 1 - (1 - Math.min(1, i[2])) ** ((c.d[0] + c.d[1]) / 2);
async function ladeLoot() {
  const m = pool, insel = k; live = false;
  try {
    const r = await fetch(`${API}/lootpool/${encodeURIComponent(m)}`, { signal: AbortSignal.timeout(12000) });
    if (!r.ok) throw 0;
    const j = await r.json(), neu = {};
    for (const c of (j.data || j).containers) if (KASTEN.includes(c.id)) neu[c.id] = { n: c.name, d: [c.drops.min, c.drops.max], i: c.items.map(i => [i.name, i.rarity, i.chance, i.count.min, i.count.max, i.images?.icon || "", i.type]) };
    if (m !== pool || k !== insel) return;
    if (!neu.Loot_AthenaTreasure) throw 0;
    behaelter = neu; live = true;
  } catch { if (m !== pool || k !== insel) return; behaelter = schnapp[k.id]?.containers || null; }
  zeigeLoot(); zeigeSpot();
}
function itemZeile(i, rechts, klein) {
  const r = RAR[i[1]], menge = i[3] > 1 ? `${i[3]}${i[4] > i[3] ? "–" + i[4] : ""} Stück` : "";
  const b = el("span", { class: "bild", style: r ? `--selten:${r[1]}` : null });
  if (/^https:\/\/(cdn|prod)\.fn-api\.cc\//.test(i[5])) b.append(el("img", { src: i[5], alt: "", loading: "lazy", width: 38, height: 34, onerror: e => e.target.remove() }));
  return el("li", {}, b, el("span", {}, deutsch(i[0]), el("small", {}, [r?.[0], menge].filter(Boolean).join(", "))), el("span", { class: "w" }, rechts, klein && el("small", {}, klein)));
}
let filter = "alle", suche = "";
const FILTER = [["alle", "Alles"], ["waffe", "Waffen"], ["heilung", "Heilung"], ["sonst", "Items"], ["material", "Munition"]];
const passt = i => (filter === "alle" || art(i[0], i[6]) === filter) && (!suche || (i[0] + " " + deutsch(i[0])).toLowerCase().includes(suche.toLowerCase()));
const filterleiste = (neu, fuelle) => [
  el("input", { type: "search", placeholder: "Item suchen", "aria-label": "Item suchen", value: suche, oninput: e => { suche = e.target.value; fuelle(); } }),
  el("div", { class: "chips" }, FILTER.map(([f, n]) => el("button", { type: "button", "aria-pressed": f === filter, onclick: () => { filter = f; neu(); } }, n)))];
const nichts = () => el("li", { style: "display:block" }, "Nichts Passendes gefunden.");

/* ---------- Spot ---------- */
let radius = hole("dropheat-radius") || 40, treffer = null;
export function pruefeSpot(x, y, t) { treffer = t; karte.spot = { x, y, r: radius }; zeigeSpot(); }
function zaehle() {
  const { x, y } = karte.spot, r = radius * 100, da = {};
  for (const e in EBENEN) { const n = (karte.d.layers[e] || []).filter(o => Math.hypot(o[0] - x, o[1] - y) <= r).length; if (n) da[e] = n; }
  const feld = karte.d.floor.find(f => x >= f[0] && x < f[0] + f[2] && y >= f[1] && y < f[1] + f[2]);
  // Anteil jedes Felds, der im Kreis liegt, über ein feines Raster
  let punkte = 0; const n = 24, eigen = {};
  for (const [fx, fy, g, z] of karte.d.floor) {
    if (fx > x + r || fx + g < x - r || fy > y + r || fy + g < y - r) continue;
    let t = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) if (Math.hypot(fx + (i + .5) * g / n - x, fy + (j + .5) * g / n - y) <= r) t++;
    punkte += z * t / n / n;
  }
  for (const f of karte.formen) if (f.t === "objekt") { const [a, b] = karte.punkte(f)[0]; if (Math.hypot(a - x, b - y) <= r) eigen[f.m] = (eigen[f.m] || 0) + 1; }
  // Stellen: Der Loot kann überall im Kreis der Stelle liegen, also zählt der Anteil im Umkreis
  let nah = 0;
  for (const [bx, by, br, z] of karte.d.boden) {
    if (Math.hypot(bx - x, by - y) > r + br) continue;
    let t = 0, g = 0; for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) { const px = ((i + .5) / n * 2 - 1) * br, py = ((j + .5) / n * 2 - 1) * br; if (px * px + py * py <= br * br) { g++; if (Math.hypot(bx + px - x, by + py - y) <= r) t++; } }
    nah += z * t / g;
  }
  punkte += nah;
  return { da, feld, nah, punkte, eigen };
}
function itemChancen(da, punkte, eigen) {
  const m = new Map();
  const rein = (item, p, n) => { const q = item[0] + "|" + item[1], v = m.get(q) || { item, nicht: 1 }; v.nicht *= (1 - Math.min(1, p)) ** n; m.set(q, v); };
  for (const e in EBENEN) {
    const p = chance(e), b = behaelter[EBENEN[e].loot]; if (!p || !b) continue;
    for (const [n, pp] of [[da[e], p], [eigen[e], p]]) if (n) {
      const je = new Map(); for (const i of b.i) { const q = i[0] + "|" + i[1], v = je.get(q) || { i, n: 1 }; v.n *= 1 - chanceBox(b, i); je.set(q, v); }
      for (const v of je.values()) rein(v.i, pp * (1 - v.n), n);
    }
  }
  const boden = behaelter.Loot_AthenaFloorLoot, alle = punkte + (eigen.floor || 0);
  if (alle && boden) for (const i of boden.i) rein(i, i[2], alle);
  return [...m.values()].map(v => [v.item, 1 - v.nicht]).sort((a, b) => b[1] - a[1]);
}
const bodenLeer = () => Math.max(0, 1 - (behaelter?.Loot_AthenaFloorLoot?.i.reduce((s, i) => s + i[2], 0) ?? 1));

export function zeigeSpot() {
  const z = $("#spot");
  if (!karte.spot) return z.replaceChildren(el("h2", {}, "Spot prüfen"), el("p", {}, "Tippe mit dem Werkzeug „Ansehen“ auf eine Stelle der Karte. Du siehst dann, ob dort Floor Loot liegen kann, welche Kisten in der Nähe stehen und was du mit welcher Chance findest."));
  karte.spot.r = radius; karte.neu();
  if (!behaelter) return z.replaceChildren(el("p", {}, "Loot wird geladen …"));
  const { da, feld, nah, punkte, eigen } = zaehle(), pt = chance("truhe"), wackel = (da.truhe || 0), sicher = (da.truhe100 || 0) + (da.selten || 0), truhen = wackel + sicher;
  const ort = k.pois.map(p => [Math.hypot(p[1] - karte.spot.x, p[2] - karte.spot.y) / 100, p[0]]).sort((a, b) => a[0] - b[0])[0];
  const stellen = Math.round(nah + .2);  // ab 0,3 erwarteten Punkten zählt es als „hier“
  const liste = el("ul", { class: "liste" }), items = itemChancen(da, punkte, eigen);
  const fuelle = () => { const t = items.filter(([i]) => passt(i)); liste.replaceChildren(...(t.length ? t.map(([i, p]) => itemZeile(i, proz(p))) : [nichts()])); };
  const T = treffer && EBENEN[treffer.k], eigene = Object.entries(eigen);
  z.replaceChildren(...[
    T && el("ul", { class: "liste", style: "margin-bottom:18px" }, el("li", {}, ikon(treffer.k), el("span", {}, T.name, el("small", {}, T.info)), el("span", { class: "w" }, chance(treffer.k) ? proz(chance(treffer.k)) : ""))),
    el("h2", {}, ort && ort[0] < 150 ? `Spot bei ${ort[1]}` : "Dieser Spot"),
    !k.objekte ? el("div", { class: "antwort" }, el("strong", {}, "Floor Loot nicht bekannt"), el("p", {}, "Für diese Insel verraten die Spieldateien keine Standorte. Trag Truhen und Floor Loot mit dem Werkzeug „Objekt“ ein, dann rechnet die Seite hier deine Chancen aus."))
      : el("div", { class: "antwort" + (stellen ? " ja" : "") }, stellen ? [
        el("strong", {}, "Ja, hier gibt es Floor Loot"),
        el("p", {}, `Im Umkreis von ${radius} m ${stellen === 1 ? "liegt etwa 1 Floor-Loot-Punkt" : `liegen etwa ${stellen} Floor-Loot-Punkte`}. ${bodenLeer() > .001 ? `Jeder Punkt gibt zu ${proz(1 - bodenLeer())} etwas her, zu ${proz(bodenLeer())} bleibt er leer.` : "Jeder Punkt gibt immer etwas her."}`),
        el("p", { class: "leise" }, "Der Platz ist errechnet und meist auf 10 bis 30 m genau."),
      ] : feld ? [
        el("strong", {}, "Vielleicht gibt es hier Floor Loot"),
        el("p", {}, `Irgendwo in diesem Feld (128 × 128 m) ${feld[3] === 1 ? "liegt 1 Floor-Loot-Punkt" : `liegen ${feld[3]} Floor-Loot-Punkte`}. Wo genau, verraten die Spieldateien nicht.`),
      ] : [el("strong", {}, "Nein, hier ist kein Floor Loot bekannt"), el("p", {}, `Im Umkreis von ${radius} m gibt es keinen Floor-Loot-Punkt. Loot kommt hier nur aus Kisten und anderen Objekten.`)]),
    el("label", { class: "feld", for: "radius" }, "Umkreis: ", el("output", { for: "radius" }, radius + " m")),
    el("input", { type: "range", id: "radius", min: 10, max: 150, step: 5, value: radius, oninput: e => { e.target.previousSibling.querySelector("output").textContent = e.target.value + " m"; karte.spot.r = +e.target.value; karte.neu(); }, onchange: e => { radius = +e.target.value; merke("dropheat-radius", radius); zeigeSpot(); $("#radius").focus(); } }),
    el("h2", {}, "Im Umkreis"),
    Object.keys(da).length + eigene.length ? el("ul", { class: "liste" },
      Object.keys(da).map(e => el("li", {}, ikon(e), el("span", {}, EBENEN[e].name, chance(e) && el("small", {}, `je ${proz(chance(e))} Spawn-Chance`)), el("span", { class: "w" }, da[e] + " ×"))),
      eigene.map(([e, n]) => el("li", {}, ikon(e), el("span", {}, EIGENE[e], el("small", {}, "selbst eingetragen")), el("span", { class: "w" }, n + " ×")))) : el("p", { class: "leise" }, "Nichts in diesem Umkreis."),
    truhen > 0 && pt < 1 && el("p", { style: "margin-top:12px" }, `Im Schnitt ${truhen === 1 ? "steht" : "stehen"} hier ${(wackel * pt + sicher).toLocaleString("de-DE", { maximumFractionDigits: 1 })} von ${truhen} ${truhen === 1 ? "Truhe" : "Truhen"}. Mindestens eine: ${proz(sicher ? 1 : 1 - (1 - pt) ** wackel)}.`),
    el("h2", {}, "Was du hier findest"),
    items.length ? [el("p", { class: "leise" }, `Chance, dass das Item im Umkreis mindestens einmal liegt, wenn ihr alles lootet.${punkte ? ` Floor Loot ist geschätzt: etwa ${Math.max(1, Math.round(punkte))} ${Math.round(punkte) > 1 ? "Punkte" : "Punkt"}.` : ""}`), filterleiste(zeigeSpot, fuelle), liste]
      : el("p", { class: "leise" }, "Nichts. Vergrößere den Umkreis oder tippe woanders hin."),
  ].flat(3).filter(Boolean));
  fuelle();
}

/* ---------- Loot ---------- */
let kasten = "Loot_AthenaFloorLoot";
export function zeigeLoot() {
  const z = $("#loot"); if (!behaelter) return z.replaceChildren(el("p", {}, "Loot wird geladen …"));
  if (!behaelter[kasten]) kasten = "Loot_AthenaFloorLoot";
  const da = KASTEN.filter(q => behaelter[q] && !(q === "Loot_AthenaSupplyDrop" && behaelter.Loot_BlastBerry_AthenaSupplyDrop));
  const b = behaelter[kasten], mehr = b.d[1] > 1, items = [...b.i].sort((a, c) => c[2] - a[2]), liste = el("ul", { class: "liste" });
  const fuelle = () => { const t = items.filter(passt); liste.replaceChildren(...(t.length ? t.map(i => itemZeile(i, proz(mehr ? chanceBox(b, i) : i[2]), mehr ? `${proz(i[2])} je Fach` : null)) : [nichts()])); };
  const leer = 1 - b.i.reduce((s, i) => s + i[2], 0);
  z.replaceChildren(...[
    el("h2", {}, `Loot auf ${k.name}`),
    k.id === "mini-venture" && el("p", { class: "leise" }, "Mini-Venture hat keine eigene Loot-Tabelle. Hier siehst du die allgemeine von Reload."),
    el("label", { class: "feld", for: "modus" }, "Spielmodus"),
    el("select", { id: "modus", onchange: e => { pool = e.target.value; ladeLoot(); } }, k.pools.map(([n, p]) => el("option", { value: p, selected: p === pool }, n))),
    el("label", { class: "feld", for: "kasten" }, "Loot aus"),
    el("select", { id: "kasten", onchange: e => { kasten = e.target.value; zeigeLoot(); $("#kasten").focus(); } }, da.map(q => el("option", { value: q, selected: q === kasten }, behaelterName(q, behaelter[q].n)))),
    el("p", { style: "margin-top:12px" }, mehr ? `Zieht ${b.d[0] === b.d[1] ? b.d[0] : b.d.map(v => v.toLocaleString("de-DE")).join(" bis ")}-mal. Große Zahl: Chance, dass das Item mindestens einmal drin ist (gerundet).` : `Pro ${kasten === "Loot_AthenaFloorLoot" ? "Floor-Loot-Punkt" : "Öffnen"} gibt es höchstens ein Item.${leer > .001 ? ` In ${proz(leer)} der Fälle gibt es nichts.` : ""}`),
    el("p", { class: "leise" }, live ? "Gerade frisch von FN Api geladen." : `Gespeicherter Stand für „${k.pools[0][0]}“, Version ${schnapp[k.id]?.build}. Live-Daten sind noch nicht da.`),
    filterleiste(zeigeLoot, fuelle), liste,
  ].flat(3).filter(Boolean));
  fuelle();
}
