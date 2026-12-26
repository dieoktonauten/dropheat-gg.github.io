// Projekte: Formate prüfen, im Browser speichern, per Link teilen.
import { MARKER, EIGENE } from "./daten.js";
const KEY = "dropheat-projekte";
export const id = (n = 16) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => "abcdefghijkmnpqrstuvwxyz23456789"[b & 31]).join("");
const TYPEN = ["marker", "objekt", "stift", "route", "pfeil", "kreis", "text"];
const text = (v, n) => typeof v === "string" ? v.slice(0, n) : "";
const MAXPUNKTE = 1500;

// Punkte liegen als "x,y;x,y" im Speicher
export const packe = p => p.map(q => Math.round(q[0]) + "," + Math.round(q[1])).join(";");
export function entpacke(s) {
  if (typeof s !== "string" || s.length > 30000) return [];
  return s.split(";").slice(0, MAXPUNKTE).map(q => q.split(",").map(Number)).filter(q => q.length === 2 && q.every(v => Number.isFinite(v) && Math.abs(v) < 1e6));
}
// Überflüssige Punkte eines Freihand-Strichs weglassen (Douglas-Peucker), tol in Spiel-Einheiten
export function glaette(p, tol) {
  if (p.length < 3) return p;
  const halt = new Set([0, p.length - 1]), los = [[0, p.length - 1]];
  while (los.length) {
    const [a, b] = los.pop(), [ax, ay] = p[a], dx = p[b][0] - ax, dy = p[b][1] - ay, l = dx * dx + dy * dy; let m = 0, k = 0;
    for (let i = a + 1; i < b; i++) {
      const t = l ? Math.min(1, Math.max(0, ((p[i][0] - ax) * dx + (p[i][1] - ay) * dy) / l)) : 0;
      const d = Math.hypot(p[i][0] - ax - t * dx, p[i][1] - ay - t * dy); if (d > m) { m = d; k = i; }
    }
    if (m > tol) { halt.add(k); los.push([a, k], [k, b]); }
  }
  const q = [...halt].sort((x, y) => x - y).map(i => p[i]);
  return q.length > MAXPUNKTE ? glaette(p, tol * 1.6) : q;
}

// Alles aus Links, Dateien und von Mitspielern: nur bekannte Formen und Werte durchlassen.
export function pruefeForm(r) {
  if (!r || !TYPEN.includes(r.t)) return null;
  const p = entpacke(r.p);
  if (p.length < ({ marker: 1, objekt: 1, text: 1 }[r.t] || 2)) return null;
  const x = text(r.x, 140);
  if (r.t === "text" && !x) return null;
  return {
    t: r.t, p: packe(p), k: text(r.k, 24) || "battle-royale", ph: [1, 2, 3, 4].includes(r.ph) ? r.ph : 0, z: +r.z || 0,
    c: /^#[0-9a-f]{6}$/i.test(r.c) ? r.c : "#ffd23f", n: text(r.n, 20), by: text(r.by, 64),
    ...(r.t === "marker" && { m: Object.hasOwn(MARKER, r.m) ? String(r.m) : "drop" }),
    ...(r.t === "objekt" && { m: Object.hasOwn(EIGENE, r.m) ? r.m : "truhe" }),
    ...(x && { x }),
  };
}
export function pruefeNotiz(r) {
  const x = text(r?.x, 600).trim(); if (!x) return null;
  const o = entpacke(r.o)[0];
  return { x, n: text(r.n, 20), by: text(r.by, 64), z: +r.z || 0, k: text(r.k, 24), ok: r.ok === true, ...(o && { o: packe([o]) }) };
}
export function pruefeMeta(m) {
  const c = m?.cup || {};
  return {
    name: text(m?.name, 60).trim() || "Projekt", karte: text(m?.karte, 24) || "battle-royale", owner: text(m?.owner, 64), z: +m?.z || 0,
    cup: { name: text(c.name, 60), datum: /^\d{4}-\d{2}-\d{2}$/.test(c.datum) ? c.datum : "", modus: ["Solo", "Duo", "Trio", "Squad"].includes(c.modus) ? c.modus : "", bauen: c.bauen === "Ohne Bauen" ? "Ohne Bauen" : "Bauen" },
  };
}
const alle = (o, f, max) => Object.fromEntries(Object.entries(o && typeof o === "object" ? o : {}).slice(0, max).filter(([k]) => /^[\w-]{1,40}$/.test(k)).map(([k, v]) => [k, f(v)]).filter(e => e[1]));
export const pruefe = p => p && typeof p === "object" ? { meta: pruefeMeta(p.meta), formen: alle(p.formen, pruefeForm, 3000), notizen: alle(p.notizen, pruefeNotiz, 500) } : null;
export const leer = meta => ({ meta: pruefeMeta(meta), formen: {}, notizen: {} });

/* ---------- Nur in diesem Browser ---------- */
export function ladeLokal() {
  try { return Object.fromEntries(Object.entries(JSON.parse(localStorage.getItem(KEY)) || {}).map(([k, v]) => [k, pruefe(v)]).filter(e => e[1])); } catch { return {}; }
}
export function speichereLokal(alles) { try { localStorage.setItem(KEY, JSON.stringify(alles)); return true; } catch { return false; } }

/* ---------- Link zum Ansehen ---------- */
const b64 = u => { let s = ""; for (const b of u) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=/g, ""); };
const un64 = s => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const strom = async (d, s) => new Uint8Array(await new Response(new Blob([d]).stream().pipeThrough(s)).arrayBuffer());
// Ohne Konto-Kennungen, die gehen niemanden außerhalb des Teams etwas an
export const ohneKonten = p => ({ meta: { ...p.meta, owner: "" }, formen: Object.fromEntries(Object.entries(p.formen).map(([k, f]) => [k, { ...f, by: "" }])), notizen: Object.fromEntries(Object.entries(p.notizen).map(([k, f]) => [k, { ...f, by: "" }])) });
export async function alsLink(p) {
  return location.href.split("#")[0] + "#plan=" + b64(await strom(new TextEncoder().encode(JSON.stringify(ohneKonten(p))), new CompressionStream("deflate-raw")));
}
export async function ausLink(hash) {
  const m = /^#plan=([\w-]+)$/.exec(hash); if (!m) return null;
  try { return pruefe(JSON.parse(new TextDecoder().decode(await strom(un64(m[1]), new DecompressionStream("deflate-raw"))))); } catch { return null; }
}
