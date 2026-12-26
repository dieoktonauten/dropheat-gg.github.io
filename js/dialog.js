// Kleine Helfer für Elemente, Symbole, Meldungen und Eingabefenster.
import { GLYPH, RAENGE, farbeVonObjekt } from "./daten.js";
import { rang, beiRang } from "./cloud.js";
export const $ = s => document.querySelector(s);
export function el(tag, attr = {}, ...kinder) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attr)) {
    if (v == null || (v === false && !k.startsWith("aria-"))) continue;
    if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else if (k === "style") e.style.cssText = v; else if (k === "value" && tag !== "option") e.value = v; else e.setAttribute(k, v === true && !k.startsWith("aria-") ? "" : v);
  }
  e.append(...kinder.flat(3).filter(k => k != null && k !== false)); return e;
}
export function sym(n) {
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg"), p = document.createElementNS(s.namespaceURI, "path");
  s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true"); p.setAttribute("d", GLYPH[n] || n); s.append(p); return s;
}
export const ikon = n => el("span", { class: "ikon", style: `--f:${farbeVonObjekt(n)}` }, sym(n));
/* Name mit Rang davor. Kommt der Rang erst später an, füllt sich das Schild von selbst. */
function fuelleRang(e) {
  const r = rang(e.dataset.rang); e.className = "rang " + r;
  if (r) { e.style.setProperty("--f", RAENGE[r][2]); e.replaceChildren(sym(RAENGE[r][1]), el("span", {}, RAENGE[r][0])); } else e.replaceChildren();
}
beiRang(() => { document.querySelectorAll("[data-rang]").forEach(fuelleRang); dispatchEvent(new Event("rang")); });
export function nutzer(uid, name, fn) {
  const r = el("span", { "data-rang": uid || "" }); fuelleRang(r);
  return el(fn ? "button" : "span", { class: "nutzer", ...(fn && { type: "button", onclick: fn }) }, r, el("span", {}, name));
}
const KREUZ = "M4.500 1.500 12 9 19.500 1.500 22.500 4.500 15 12 22.500 19.500 19.500 22.500 12 15 4.500 22.500 1.500 19.500 9 12 1.500 4.500Z".replace(/(\.\d)00/g, "$1");
export const taste = (t, fn, art = "blau", a = {}) => el("button", { type: "button", class: "taste " + art, onclick: fn, ...a }, t);
export const link = (t, fn) => el("button", { type: "button", class: "link", onclick: fn }, t);

let uhr;
export function toast(t, knopf, fn) {
  clearTimeout(uhr); $("#toast").replaceChildren(t, ...(knopf ? [el("button", { type: "button", onclick: () => { $("#toast").hidden = true; fn(); } }, knopf)] : []));
  $("#toast").hidden = false; uhr = setTimeout(() => $("#toast").hidden = true, knopf ? 8000 : 4000);
}

export function fenster(inhalt, breit = false) {
  const d = $("#dlg"); d.classList.toggle("breit", breit);
  const zu = el("button", { type: "button", class: "zu", "aria-label": "Schließen", onclick: () => d.close() }, sym(KREUZ));
  inhalt.append(zu); inhalt.querySelector("h2").id = "dlg-titel";
  d.replaceChildren(inhalt); if (!d.open) d.showModal(); d.scrollTop = 0; return d;
}
/* felder: [name, Beschriftung, {typ, wert, wahl, liste, max, halb, ...}]; fertig(werte) darf einen Fehlertext werfen */
export function formular(titel, felder, knopf, fertig, zusatz = []) {
  const eingabe = {}, fehler = el("p", { class: "fehler", role: "alert", hidden: true }), senden = el("button", { class: "taste" }, knopf);
  const bau = ([n, name, o = {}]) => {
    const a = { id: "f-" + n, name: n, maxlength: o.max, required: o.pflicht, minlength: o.min, placeholder: o.platz, autocomplete: o.auto || "off", list: o.liste ? "l-" + n : null };
    const e = eingabe[n] = o.wahl ? el("select", { id: a.id, name: n }, o.wahl.map(w => { const [v, t] = Array.isArray(w) ? w : [w, w]; return el("option", { value: v, selected: v === o.wert }, t); })) : o.typ === "textarea" ? el("textarea", { ...a, value: o.wert }) : el("input", { ...a, type: o.typ || "text", value: o.wert });
    return el("div", {}, el("label", { class: "feld", for: a.id }, name), e, o.liste && el("datalist", { id: a.list }, o.liste.map(v => el("option", { value: v }))));
  };
  const zeilen = []; for (let i = 0; i < felder.length; i++) zeilen.push(felder[i][2]?.halb && felder[i + 1]?.[2]?.halb ? el("div", { class: "zwei" }, bau(felder[i]), bau(felder[++i])) : bau(felder[i]));
  const f = el("form", { onsubmit: async e => {
    e.preventDefault(); if (senden.disabled) return; senden.disabled = true; fehler.hidden = true;
    try { const w = Object.fromEntries(Object.entries(eingabe).map(([k, v]) => [k, v.type === "password" ? v.value : v.value.trim()])); if (await fertig(w) !== false) $("#dlg").close(); }
    catch (x) { fehler.textContent = x.text || x.message; fehler.hidden = false; } finally { senden.disabled = false; }
  } }, el("h2", {}, titel), zeilen, fehler, el("div", { class: "tasten" }, senden), zusatz);
  fenster(f); const erstes = Object.values(eingabe)[0]; erstes?.focus(); if (erstes?.type === "text") erstes.select();
}
export const sicher = (titel, text, knopf, fn) => fenster(el("div", {}, el("h2", {}, titel), el("p", {}, text), el("div", { class: "tasten" }, taste(knopf, () => { $("#dlg").close(); fn(); }, "rot"), taste("Abbrechen", () => $("#dlg").close()))));
