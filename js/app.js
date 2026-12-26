import { GLYPH, MARKER, EIGENE, PHASEN, FARBEN, RAENGE } from "./daten.js";
import { Karte } from "./karte.js";
import * as P from "./projekt.js";
import * as C from "./cloud.js";
import * as A from "./ansicht.js";
import { $, el, sym, ikon, nutzer, taste, link, toast, fenster, formular, sicher } from "./dialog.js";

const { karten, build } = await fetch("data/karten.json").then(r => r.json()).catch(e => { toast("Die Karten konnten nicht geladen werden. Lade die Seite neu."); throw e; });
const insel = id => karten.find(k => k.id === id) || karten[0];
const karte = new Karte($("#c"), karten[0]);
Promise.all([document.fonts.load('700 16px "Barlow Condensed"'), document.fonts.load('italic 800 16px "Barlow Condensed"'), document.fonts.load("600 16px Barlow")]).then(() => karte.neu());
fetch("https://prod.fn-api.cc/v1/version", { signal: AbortSignal.timeout(12000) }).then(r => r.json()).then(v => {
  if (v.cleanBuild && v.cleanBuild !== build) toast(`Fortnite ist bei Version ${v.cleanBuild}, die Standorte hier sind von ${build}. Einzelnes kann anders stehen.`);
}).catch(() => {});

/* ---------- Tafel ---------- */
const reiter = [...document.querySelectorAll("[role=tab]")], schmal = () => innerWidth <= 820;
function tafel(auf) { $("#tafel").classList.toggle("offen", auf); $("#griff").setAttribute("aria-expanded", auf); }
function zeigTab(n) {
  if (!n) return tafel(false);
  for (const t of reiter) { const an = t.id === "t-" + n; if (an && t.getAttribute("aria-selected") !== "true") $("#inhalt").scrollTop = 0; t.setAttribute("aria-selected", an); t.tabIndex = an ? 0 : -1; $("#" + t.getAttribute("aria-controls")).hidden = !an; }
  tafel(true);
}
reiter.forEach((t, i) => {
  t.onclick = () => { const zu = $("#tafel").classList.contains("offen") && t.getAttribute("aria-selected") === "true"; zeigTab(zu ? null : t.id.slice(2)); };
  t.onkeydown = e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { const n = reiter[(i + d + reiter.length) % reiter.length]; zeigTab(n.id.slice(2)); n.focus(); } };
});
$("#griff").onclick = () => tafel(!$("#tafel").classList.contains("offen"));

/* ---------- Karten-Auswahl ---------- */
let aktuell = karten[0];
function wechsleKarte(id) {
  if (karte.entwurf) karte.entwurf = null;
  aktuell = insel(id); A.merke("dropheat-karte", aktuell.id);
  $("#karten-knopf").replaceChildren(el("img", { src: `img/${aktuell.id}-klein.webp`, alt: "", width: 44, height: 44 }), aktuell.name);
  $("#karten-knopf").setAttribute("aria-label", `Karte: ${aktuell.name}. Andere Karte wählen`);
  A.wechsle(aktuell); male(); zeigeLive(); sendeLive(null);
}
$("#karten-knopf").onclick = () => fenster(el("div", {}, el("h2", {}, "Karte wählen"), el("div", { class: "kartenwahl" }, karten.map(k => {
  const n = Object.values(p.formen).filter(f => f.k === k.id).length;
  return el("button", { type: "button", "aria-pressed": k === aktuell, onclick: () => { $("#dlg").close(); wechsleKarte(k.id); } }, el("img", { src: `img/${k.id}-klein.webp`, alt: "", loading: "lazy" }),
    el("span", {}, k.name, el("small", {}, n ? `${n} ${n === 1 ? "Zeichnung" : "Zeichnungen"} im Projekt` : k.art === "br" ? "Aktuelle Karte" : `Reload, seit ${k.seit}`)));
}))), true);

/* ---------- Projekt: Zustand ---------- */
let bereit = !C.verfuegbar, wunsch = null;
let lokal = P.ladeLokal(), wolke = {}, wolkeDa = false, angemeldet = false, listeAus = null;
let schau = null, veroeff = null, news = { folgt: {}, liste: [], neu: 0 }, newsAus = null;
let pid = "", p = P.leer({}), netz = null, zurueck = [], vor = [], phase = 0, einladung = null, liveRoh = {}, gewarnt = false;
const FARBTAFEL = ["#ffd23f", "#5cc8f5", "#ff8ac4", "#6fdc97", "#ff9f5c", "#b79bff", "#ff7f88", "#e6eaf2"];
// Nach Platz im Team, damit nicht zwei dieselbe Farbe haben
const farbeVon = u => FARBTAFEL[Math.max(0, Object.keys(p.mitglieder || {}).sort().indexOf(u)) % FARBTAFEL.length];
const notizen = () => Object.entries(p.notizen).sort((a, b) => a[1].z - b[1].z).map(([id, n], i) => ({ ...n, id, nr: String(i + 1), ort: n.o && P.entpacke(n.o)[0] }));

function male() {
  karte.formen = Object.entries(p.formen).filter(([, f]) => f.k === aktuell.id && (!phase || !f.ph || f.ph === phase)).sort((a, b) => a[1].z - b[1].z).map(([id, f]) => { f.id = id; return f; });
  karte.notizen = notizen().filter(n => n.ort && n.k === aktuell.id);
  karte.neu(); knoepfe();
}
function sichere() { if (!P.speichereLokal(lokal) && !gewarnt) { gewarnt = true; toast("Speichern klappt in diesem Browser nicht. Sichere dein Projekt als Datei."); } }
// Eine Änderung ist eine Liste von [Bereich, Kennung, vorher, nachher]
function wende(ops) {
  if (netz) return C.schreibeViele(pid, Object.fromEntries(ops.map(([a, id, , n]) => [`${a}/${id}`, n]))).catch(e => toast(C.fehlertext(e)));
  lokal[pid] = p; A.merke("dropheat-offen", pid);
  for (const [a, id, , n] of ops) if (n) p[a][id] = n; else delete p[a][id];
  sichere(); male(); zeigeProjekt(); A.zeigeSpot();
}
function tu(...ops) { if (schau) return; ops = ops.map(([a, id, v, n]) => [a, id, sauber(a, v), sauber(a, n)]); zurueck.push(ops); if (zurueck.length > 200) zurueck.shift(); vor = []; wende(ops); knoepfe(); }
const sauber = (a, x) => x ? (a === "formen" ? P.pruefeForm : P.pruefeNotiz)(x) : null;
function schritt(von, nach) { const o = von.pop(); if (!o) return; const u = o.map(([a, id, v, n]) => [a, id, n, v]).reverse(); nach.push(u); wende(u); knoepfe(); }
function neueForm(f) {
  const id = P.id(12); tu(["formen", id, null, { ...f, k: aktuell.id, ph: phase, z: Date.now(), n: C.ich.name, by: C.ich.uid }]); return id;
}
function beschrifte(id) {
  const f = p.formen[id]; if (!f) return;
  formular("Dazuschreiben", [["x", "Was soll dein Team hier wissen?", { max: 140, wert: f.x || "", platz: "z. B. Erst Truhe im Dach, dann Rotation" }]], "Speichern", w => { if (p.formen[id]) tu(["formen", id, p.formen[id], { ...p.formen[id], x: w.x }]); });
}
function notizForm(id, ort) {
  const n = id && p.notizen[id];
  formular(n ? "Notiz ändern" : "Neue Notiz", [["x", ort ? "Notiz an dieser Stelle" : "Notiz fürs ganze Projekt", { typ: "textarea", max: 600, pflicht: true, wert: n?.x || "", platz: "Schreib so, dass jeder im Team sofort weiß, was gemeint ist." }]], "Speichern", w => {
    if (!w.x) throw Error("Schreib erst etwas in die Notiz.");
    const jetzt = id && p.notizen[id];
    tu(["notizen", id || P.id(12), jetzt || null, { ...(jetzt || { z: Date.now(), n: C.ich.name, by: C.ich.uid, k: aktuell.id, ...(ort && { o: P.packe([ort]) }) }), x: w.x }]);
  });
}

/* ---------- Projekt öffnen, anlegen, löschen ---------- */
function schliesse() { netz?.schliesse(); netz = null; liveRoh = {}; zurueck = []; vor = []; phase = 0; karte.entwurf = null; schau = null; veroeff = null; document.body.classList.remove("schau"); $("#schau").hidden = true; }
// entwurf: noch leeres Projekt, das erst mit der ersten Zeichnung gespeichert wird
function oeffne(id, mitKarte = true, entwurf = null) {
  schliesse(); pid = id;
  if (lokal[id] || wolke[id]) A.merke("dropheat-offen", id);
  if (entwurf) p = entwurf; else if (lokal[id]) p = lokal[id];
  else {
    p = P.leer(wolke[id] || {}); let erst = true;
    netz = C.oeffne(id, neu => {
      const alt = p; p = neu;
      if (erst) { erst = false; if (mitKarte && neu.meta.karte !== aktuell.id) wechsleKarte(neu.meta.karte); }
      male(); if (teile(alt) !== teile(neu)) zeigeProjekt(); if (karte.spot) A.zeigeSpot(); kopf();
    }, () => { if (pid !== id) return; schliesse(); pid = ""; delete wolke[id]; toast("Dieses Projekt gibt es nicht mehr oder du bist nicht mehr im Team."); erstes(); }, l => { liveRoh = l; zeigeLive(); });
    sendeLive(null); ladeVeroeff();
  }
  if (mitKarte) wechsleKarte(p.meta.karte); else male();
  phasen(); zeigeProjekt(); kopf(); optionen();
}
const teile = q => JSON.stringify([q.meta, q.notizen, q.mitglieder, q.code]);
const nachZeit = o => Object.keys(o).sort((a, b) => (o[b].meta || o[b]).z - (o[a].meta || o[a]).z);
function erstes() {
  const alt = A.hole("dropheat-offen"), id = [alt].find(q => lokal[q] || wolke[q]) || (angemeldet && nachZeit(wolke)[0]) || nachZeit(lokal)[0];
  if (id) return oeffne(id);
  oeffne(P.id(), true, P.leer({ name: "Mein erstes Projekt", karte: A.hole("dropheat-karte") || karten[0].id, z: Date.now() }));
}
async function fuegeHinzu(neu) {
  if (angemeldet) return oeffneNeu(await C.lege_an(neu), neu);
  const id = P.id(); lokal[id] = neu; sichere(); oeffne(id);
}
function oeffneNeu(id, neu) { wolke[id] = neu.meta; oeffne(id); }
const CUPS = ["FNCS", "Solo Victory Cash Cup", "Duos Cash Cup", "Trio Cash Cup", "Reload Cup", "Reload Cash Cup", "Rangliste", "Scrims"];
function projektForm(alt) {
  const m = alt || { name: "", karte: aktuell.id, cup: { name: "", datum: "", modus: "Duo", bauen: "Bauen" } };
  formular(alt ? "Projekt bearbeiten" : "Neues Cup-Projekt", [
    ["name", "Name", { max: 60, pflicht: true, wert: m.name, platz: "z. B. FNCS Woche 1" }],
    ["cup", "Cup", { max: 60, wert: m.cup.name, liste: CUPS, platz: "z. B. Reload Cup" }],
    ["karte", "Karte", { wert: m.karte, wahl: karten.map(k => [k.id, k.name]) }],
    ["modus", "Teamgröße", { halb: 1, wert: m.cup.modus, wahl: [["", "Egal"], "Solo", "Duo", "Trio", "Squad"] }],
    ["bauen", "Modus", { halb: 1, wert: m.cup.bauen, wahl: ["Bauen", "Ohne Bauen"] }],
    ["datum", "Datum", { typ: "date", wert: m.cup.datum }],
  ], alt ? "Speichern" : "Projekt anlegen", async w => {
    const neu = P.pruefeMeta({ name: w.name, karte: w.karte, owner: alt?.owner, z: alt?.z || Date.now(), cup: { name: w.cup, datum: w.datum, modus: w.modus, bauen: w.bauen } });
    try {
      if (!alt) await fuegeHinzu(P.leer(neu));
      else { if (netz) await C.meta(pid, neu); else { p.meta = neu; lokal[pid] = p; sichere(); } if (neu.karte !== alt.karte) wechsleKarte(neu.karte); }
    } catch (e) { throw Error(C.fehlertext(e)); }
    zeigeProjekt(); kopf(); if (!alt) zeigTab(schmal() ? null : "projekt");
  });
}

/* ---------- Kopfzeile ---------- */
const datum = d => { const t = new Date(d + "T12:00"), n = Math.round((t - new Date(new Date().toDateString() + " 12:00")) / 864e5); return t.toLocaleDateString("de-DE", { weekday: "short", day: "numeric", month: "long" }) + (n === 0 ? ", heute" : n === 1 ? ", morgen" : n > 1 && n < 60 ? `, in ${n} Tagen` : ""); };
const cupzeile = m => [m.cup.name, m.cup.modus, m.cup.bauen === "Ohne Bauen" && "Ohne Bauen", m.cup.datum && datum(m.cup.datum)].filter(Boolean).join(", ");
const rangText = u => C.rang(u) ? RAENGE[C.rang(u)][0] + " " : "";
function kopf() {
  $("#projekt-knopf").replaceChildren(el("b", {}, p.meta.name), el("small", {}, schau ? `von ${schau.n}` : cupzeile(p.meta) || (netz ? "Projekt" : "Nur auf diesem Gerät")));
  const leute = netz ? Object.entries(p.mitglieder || {}).sort((a, b) => !!liveRoh[b[0]] - !!liveRoh[a[0]]) : [];
  $("#team").replaceChildren(...(leute.length > 1 ? leute.slice(0, 5).map(([u, n]) => el("span", { class: "kopfbild" + (liveRoh[u] ? "" : " weg"), style: `--c:${farbeVon(u)}`, title: `${rangText(u)}${n}${liveRoh[u] ? ", gerade da" : ""}` }, n[0].toUpperCase())) : []));
  $("#einladen").hidden = !C.verfuegbar || !!schau;
  $("#konto").replaceChildren(angemeldet ? nutzer(C.ich.uid, C.ich.name) : "Anmelden");
  $("#konto").classList.toggle("blau", angemeldet);
}
$("#projekt-knopf").onclick = () => { const zu = schmal() && $("#tafel").classList.contains("offen") && !$("#projekt").hidden; zeigTab(zu ? null : "projekt"); };
$("#einladen").onclick = () => ladeEin();

/* ---------- Bereich Projekt ---------- */
async function kopiere(t, ok) { try { await navigator.clipboard.writeText(t); toast(ok); } catch { formular("Link kopieren", [["l", "Markieren und kopieren", { wert: t }]], "Fertig", () => {}); } }
function ladeEin() {
  if (!angemeldet) return kontoFenster("Leg erst ein Konto an, dann kannst du dein Team einladen.");
  if (!netz) return sicherImKonto(ladeEin);
  const url = `${location.origin}${location.pathname}${location.search}#team=${pid}.${p.code}`;
  fenster(el("div", {}, el("h2", {}, "Team einladen"), el("p", {}, "Schick diesen Link deinem Team. Wer ihn öffnet und angemeldet ist, kann sofort mitzeichnen. Gib ihn nur an Leute weiter, die rein sollen."), el("input", { value: url, readonly: true, "aria-label": "Einladungslink", onfocus: e => e.target.select() }), el("div", { class: "tasten" }, taste("Link kopieren", () => { $("#dlg").close(); kopiere(url, "Einladungslink kopiert"); }, ""))));
}
async function sicherImKonto(danach) {
  const alt = pid; try { const neu = P.pruefe(p), id = await C.lege_an(neu); delete lokal[alt]; sichere(); oeffneNeu(id, neu); toast("Projekt ist jetzt in deinem Konto gespeichert"); danach?.(); } catch (e) { toast(C.fehlertext(e)); }
}
function datei(blob, endung) { const a = el("a", { href: URL.createObjectURL(blob), download: (p.meta.name.replace(/[^\wäöüÄÖÜß -]/g, "").trim() || "projekt") + endung }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); }
function dateiOeffnen() {
  const i = el("input", { type: "file", accept: ".json,application/json" });
  i.onchange = async () => { try { const f = i.files[0]; if (f.size > 5e6) throw 0; const n = P.pruefe(JSON.parse(await f.text())); if (!n) throw 0; await fuegeHinzu(P.ohneKonten(n)); toast("Projekt geladen"); } catch { toast("Diese Datei enthält kein Projekt."); } }; i.click();
}
function projektWeg() {
  const id = pid, name = p.meta.name;
  if (!netz) { const alt = p; delete lokal[id]; sichere(); erstes(); return toast(`„${name}“ gelöscht`, "Zurückholen", () => { lokal[id] = alt; sichere(); oeffne(id); }); }
  const mein = p.meta.owner === C.ich.uid;
  sicher(mein ? "Projekt löschen?" : "Projekt verlassen?", mein ? `„${name}“ wird für das ganze Team gelöscht. Das lässt sich nicht rückgängig machen.` : `Du siehst „${name}“ danach nicht mehr. Mit einem neuen Einladungslink kommst du wieder rein.`, mein ? "Löschen" : "Verlassen", async () => {
    schliesse(); pid = ""; delete wolke[id]; try { await (mein ? C.loesche(id) : C.verlasse(id)); toast(mein ? "Projekt gelöscht" : "Projekt verlassen"); } catch (e) { toast(C.fehlertext(e)); } erstes();
  });
}
function zeigeProjekt() {
  if (schau) return zeigeSchau();
  const m = p.meta, N = notizen(), leute = Object.entries(p.mitglieder || {}), zeile = (n, v) => v && [el("dt", {}, n), el("dd", {}, v)];
  const eintrag = (id, q) => el("li", {}, el("button", { type: "button", "aria-pressed": id === pid, onclick: () => { oeffne(id); if (schmal()) zeigTab(null); } }, el("b", {}, q.name), el("small", {}, [insel(q.karte).name, cupzeile(q)].filter(Boolean).join(", "))));
  const L = nachZeit(lokal), W = nachZeit(wolke);
  $("#projekt").replaceChildren(...[
    el("div", { class: "cupkarte" }, el("strong", {}, m.name), el("dl", {}, zeile("Cup", m.cup.name), zeile("Karte", insel(m.karte).name), zeile("Modus", [m.cup.modus, m.cup.bauen].filter(Boolean).join(", ")), zeile("Datum", m.cup.datum && datum(m.cup.datum)))),
    el("div", { class: "tasten" }, taste("Bearbeiten", () => projektForm(p.meta)), netz && taste("Team einladen", ladeEin, ""), !netz && angemeldet && taste("Im Konto speichern", () => sicherImKonto(), "")),
    !netz && !angemeldet && el("p", { class: "leise" }, C.verfuegbar ? ["Dieses Projekt liegt nur auf diesem Gerät. ", link("Konto anlegen oder anmelden", () => kontoFenster())] : "Dieses Projekt wird in diesem Browser gespeichert."),
    el("h2", {}, "Notizen"),
    N.length > 0 && el("ol", { class: "notizen" }, N.map(n => el("li", { class: n.ok ? "fertig" : "", id: "notiz-" + n.id }, el("span", { class: "nr" }, n.nr), el("p", {}, n.x), el("small", {}, n.n && nutzer(n.by, n.n), n.ort && insel(n.k).name),
      el("div", {}, n.ort && link("Zeigen", () => { if (n.k !== aktuell.id) wechsleKarte(n.k); karte.hin(...n.ort, .012); zeigTab(schmal() ? null : "projekt"); }), link(n.ok ? "Wieder offen" : "Erledigt", () => tu(["notizen", n.id, p.notizen[n.id], { ...p.notizen[n.id], ok: !n.ok }])), link("Ändern", () => notizForm(n.id, n.ort)), link("Löschen", () => { tu(["notizen", n.id, p.notizen[n.id], null]); toast("Notiz gelöscht", "Zurückholen", () => schritt(zurueck, vor)); }))))),
    !N.length && el("p", { class: "leise" }, "Noch keine Notizen. Setz eine auf die Karte oder schreib eine fürs ganze Projekt."),
    el("div", { class: "tasten" }, taste("Auf die Karte", () => waehle("notiz")), taste("Notiz schreiben", () => notizForm())),
    netz && [el("h2", {}, "Team"), el("ul", { class: "liste" }, leute.map(([u, n]) => el("li", {}, el("span", { class: "kopfbild", style: `--c:${farbeVon(u)};margin:0` }, n[0].toUpperCase()), el("span", {}, nutzer(u, n), el("small", {}, [u === m.owner && "Leitung", u === C.ich.uid && "du", liveRoh[u] && u !== C.ich.uid && "gerade da"].filter(Boolean).join(", "))),
      m.owner === C.ich.uid && u !== m.owner ? link("Entfernen", () => sicher(`${n} entfernen?`, "Die Person sieht das Projekt danach nicht mehr. Der alte Einladungslink gilt dann auch nicht mehr.", "Entfernen", () => C.entferne(pid, u).catch(e => toast(C.fehlertext(e))))) : "")))],
    C.verfuegbar && (!netz || m.owner === C.ich.uid) && [el("h2", {}, "Veröffentlichen"), el("p", { class: "leise" }, veroeff ? `Öffentlich seit ${tag(veroeff.z)}. Neue Zeichnungen sehen andere erst, wenn du aktualisierst.` : "Zeig dein Projekt allen. Wer dir folgt, bekommt eine Meldung."),
      el("div", { class: "tasten" }, taste(veroeff ? "Aktualisieren" : "Veröffentlichen", veroeffentliche), veroeff && taste("Link kopieren", () => kopiere(oeffentlichLink(pid), "Link kopiert")), veroeff && taste("Zurückziehen", () => sicher("Nicht mehr öffentlich zeigen?", "Andere finden das Projekt dann nicht mehr. Bei dir und deinem Team bleibt es erhalten.", "Zurückziehen", async () => { const id = pid; try { await C.ziehZurueck(id); if (pid === id) { veroeff = null; zeigeProjekt(); } toast("Das Projekt ist nicht mehr öffentlich"); } catch (e) { toast(C.fehlertext(e)); } })))],
    el("h2", {}, "Deine Projekte"),
    angemeldet && (W.length ? el("ul", { class: "projekte" }, W.map(id => eintrag(id, wolke[id]))) : el("p", { class: "leise" }, wolkeDa ? "In deinem Konto liegt noch kein Projekt." : "Projekte werden geladen …")),
    angemeldet && L.length > 0 && el("p", { class: "leise", style: "margin-top:14px" }, "Nur auf diesem Gerät:"),
    L.length > 0 && el("ul", { class: "projekte" }, L.map(id => eintrag(id, lokal[id].meta))),
    el("div", { class: "tasten" }, taste("Neues Cup-Projekt", () => projektForm(), "")),
    el("h2", {}, "Zeigen und sichern"),
    el("div", { class: "tasten" }, taste("Als Bild", async () => datei(await karte.png(), ".png")), taste("Link zum Ansehen", async () => { const l = await P.alsLink(p); l.length > 30000 ? toast("Das Projekt ist zu groß für einen Link. Nimm „Als Datei“.") : kopiere(l, "Link kopiert. Wer ihn öffnet, bekommt eine eigene Kopie."); }), taste("Als Datei", () => datei(new Blob([JSON.stringify(P.ohneKonten(p))], { type: "application/json" }), ".json")), taste("Datei öffnen", dateiOeffnen)),
    el("div", { style: "display:grid;justify-items:start;margin-top:10px" },
      link(`Alle Zeichnungen auf ${aktuell.name} entfernen`, () => { const o = Object.entries(p.formen).filter(([, f]) => f.k === aktuell.id); if (!o.length) return toast("Auf dieser Karte ist nichts eingezeichnet."); tu(...o.map(([id, f]) => ["formen", id, f, null])); toast("Zeichnungen entfernt", "Zurückholen", () => schritt(zurueck, vor)); }),
      link(netz && m.owner !== C.ich.uid ? "Projekt verlassen" : "Projekt löschen", projektWeg)),
  ].flat(3).filter(Boolean));
}

/* ---------- Veröffentlichen, Entdecken, Creator ---------- */
const tag = z => new Date(z).toLocaleDateString("de-DE", { day: "numeric", month: "long" });
const vorher = z => { const m = Math.max(0, Math.round((Date.now() - z) / 6e4)); return m < 2 ? "gerade eben" : m < 60 ? `vor ${m} Minuten` : m < 120 ? "vor 1 Stunde" : m < 1440 ? `vor ${Math.floor(m / 60)} Stunden` : m < 2880 ? "gestern" : tag(z); };
const oeffentlichLink = id => `${location.origin}${location.pathname}${location.search}#p=${id}`;
async function ladeVeroeff() { const id = pid; const e = await C.holeEintrag(id).catch(() => null); if (pid === id && netz) { veroeff = e; if (e) zeigeProjekt(); } }
function veroeffentliche() {
  if (!angemeldet) return kontoFenster("Leg erst ein Konto an, dann kannst du dein Projekt veröffentlichen.");
  if (!netz) return sicherImKonto(veroeffentliche);
  if (!Object.keys(p.formen).length && !Object.keys(p.notizen).length) return toast("Zeichne erst etwas ein, dann kannst du es veröffentlichen.");
  const id = pid;
  formular(veroeff ? "Veröffentlichung aktualisieren" : "Projekt veröffentlichen", [["d", "Beschreibung", { typ: "textarea", max: 300, wert: veroeff?.d || "", platz: "Worum geht es in deinem Plan?" }]], veroeff ? "Aktualisieren" : "Für alle veröffentlichen", async w => {
    try { await C.veroeffentliche(id, p, w.d); } catch (e) { throw Error(C.fehlertext(e)); }
    if (pid === id) await ladeVeroeff(); toast("Dein Projekt ist öffentlich", "Link kopieren", () => kopiere(oeffentlichLink(id), "Link kopiert"));
  }, [el("p", { class: "leise", style: "margin:12px 0 0" }, `Alle sehen dann deinen Namen, die Zeichnungen und alle Notizen, auch ohne Konto. Die Namen deiner Mitspieler werden nicht angezeigt.`)]);
}
const lade = () => el("p", { class: "leise" }, "Wird geladen …");
function karteVon(e, ohneName) {
  const auf = () => { $("#dlg").close(); schaue(e.id); };
  return el("div", { class: "karte" }, el("button", { type: "button", onclick: auf, tabindex: -1, "aria-hidden": "true" }, el("img", { src: `img/${insel(e.meta.karte).id}-klein.webp`, alt: "", loading: "lazy" })),
    el("div", {}, el("button", { type: "button", onclick: auf }, el("b", {}, e.neu && el("span", { class: "punkt" }), e.meta.name)), el("small", {}, [insel(e.meta.karte).name, e.meta.cup.name, e.meta.cup.modus].filter(Boolean).join(", ")), el("small", {}, vorher(e.z)), !ohneName && nutzer(e.by, e.n, () => zeigeCreator(e.by))));
}
let filterKarte = "", nurGefolgt = false;
async function entdecke() {
  if (!C.verfuegbar) return bald();
  const regal = el("div"), chips = el("div", { class: "chips" });
  fenster(el("div", {}, el("h2", {}, "Entdecken"), chips, regal), true); regal.append(lade());
  let alle; try { alle = await C.neueste(); } catch { return regal.replaceChildren(el("p", {}, "Die Projekte konnten nicht geladen werden. Versuch es gleich noch einmal.")); }
  const male = () => {
    const da = karten.filter(k => alle.some(e => e.meta.karte === k.id)); if (!da.some(k => k.id === filterKarte)) filterKarte = "";
    const chip = (t, an, fn) => el("button", { type: "button", "aria-pressed": an, onclick: () => { fn(); male(); } }, t);
    chips.replaceChildren(chip("Neueste", !nurGefolgt, () => nurGefolgt = false), ...(angemeldet ? [chip("Denen ich folge", nurGefolgt, () => nurGefolgt = true)] : []), ...(da.length > 1 ? da.map(k => chip(k.name, filterKarte === k.id, () => filterKarte = filterKarte === k.id ? "" : k.id)) : []));
    const l = alle.filter(e => (!filterKarte || e.meta.karte === filterKarte) && (!nurGefolgt || !angemeldet || news.folgt[e.by]));
    regal.replaceChildren(l.length ? el("div", { class: "regal" }, l.map(e => karteVon(e))) : el("p", { class: "leise" }, nurGefolgt ? "Hier ist noch nichts. Folge Creatorn, deren Projekte dir gefallen." : "Noch hat niemand etwas veröffentlicht. Mach den Anfang: Projekt öffnen und auf „Veröffentlichen“ tippen."));
  };
  male();
}
function folgeKnopf(uid, name) {
  if (uid === C.ich.uid) return null;
  const b = taste("", async () => {
    if (!angemeldet) return kontoFenster(`Leg ein Konto an, dann kannst du ${name} folgen.`);
    const an = !news.folgt[uid]; try { await C.folge(uid, an); toast(an ? `Du folgst ${name}. Neue Projekte siehst du oben links an der Glocke.` : `Du folgst ${name} nicht mehr.`); } catch (e) { toast(C.fehlertext(e)); }
  }, "", { "data-folge": uid }); folgeText(b); return b;
}
function folgeText(b) { const an = !!news.folgt[b.dataset.folge]; b.textContent = an ? "Gefolgt" : "Folgen"; b.classList.toggle("blau", an); b.setAttribute("aria-pressed", an); }
async function zeigeCreator(uid) {
  const inhalt = el("div", {}, el("h2", {}, "Creator"), lade()); fenster(inhalt, true);
  try {
    const [k, l] = await Promise.all([C.profil(uid), C.vonCreator(uid)]); if (!$("#dlg").contains(inhalt)) return;
    const name = k?.n || l[0]?.n || "Gelöschtes Konto";
    fenster(el("div", {}, el("div", { class: "kreator" }, el("h2", {}, nutzer(uid, name)), k && folgeKnopf(uid, name), rangWahl(uid, name)), k && el("p", { class: "leise" }, `Dabei seit ${new Date(k.z).toLocaleDateString("de-DE", { month: "long", year: "numeric" })}`),
      l.length ? el("div", { class: "regal" }, l.map(e => karteVon(e, true))) : el("p", {}, "Noch keine veröffentlichten Projekte.")), true);
  } catch (e) { inhalt.lastChild.before(el("p", {}, C.fehlertext(e))); }
}
async function schaue(id) {
  let d; try { d = await C.holeOeffentlich(id); } catch (e) { return toast(C.fehlertext(e)); }
  if (!d) return toast("Dieses Projekt ist nicht mehr öffentlich.");
  schliesse(); pid = ""; schau = d.eintrag; p = d.projekt; document.body.classList.add("schau"); waehle("hand"); wechsleKarte(p.meta.karte);
  $("#schau").hidden = false; $("#schau").replaceChildren(el("span", {}, "Du siehst dir ein öffentliches Projekt an"), taste("Als Kopie", kopieren, "blau"), taste("Schließen", () => { schliesse(); erstes(); }, ""));
  phasen(); zeigeProjekt(); kopf(); zeigTab(schmal() ? null : "projekt");
}
async function kopieren() { const n = P.pruefe(P.ohneKonten(p)); n.meta.z = Date.now(); schliesse(); try { await fuegeHinzu(n); toast("Kopie gespeichert. Jetzt kannst du sie ändern."); } catch (e) { toast(C.fehlertext(e)); erstes(); } }
function zeigeSchau() {
  const m = p.meta, s = schau, N = notizen(), zeile = (n, v) => v && [el("dt", {}, n), el("dd", {}, v)];
  $("#projekt").replaceChildren(...[
    el("div", { class: "cupkarte" }, el("strong", {}, m.name), el("dl", {}, zeile("Cup", m.cup.name), zeile("Karte", insel(m.karte).name), zeile("Modus", [m.cup.modus, m.cup.bauen].filter(Boolean).join(", ")), zeile("Datum", m.cup.datum && datum(m.cup.datum)))),
    s.d && el("p", { style: "margin-top:14px;white-space:pre-wrap;overflow-wrap:anywhere" }, s.d),
    el("h2", {}, "Creator"), nutzer(s.by, s.n, () => zeigeCreator(s.by)), el("p", { class: "leise", style: "margin-top:6px" }, `Veröffentlicht ${vorher(s.z)}`), el("div", { class: "tasten" }, folgeKnopf(s.by, s.n), taste("Link kopieren", () => kopiere(oeffentlichLink(s.id), "Link kopiert"))),
    N.length > 0 && [el("h2", {}, "Notizen"), el("ol", { class: "notizen" }, N.map(n => el("li", { class: n.ok ? "fertig" : "", id: "notiz-" + n.id }, el("span", { class: "nr" }, n.nr), el("p", {}, n.x), n.ort && el("div", {}, link("Zeigen", () => { if (n.k !== aktuell.id) wechsleKarte(n.k); karte.hin(...n.ort, .012); zeigTab(schmal() ? null : "projekt"); })))))],
    el("div", { style: "margin-top:22px" }, C.rang(C.ich.uid) === "owner" && s.by !== C.ich.uid ? link("Als Owner entfernen", () => entferneOeffentlich(s.id, m.name, () => { schliesse(); erstes(); })) : s.by !== C.ich.uid && link("Projekt melden", () => angemeldet ? sicher("Projekt melden?", "Der Owner der Seite schaut es sich dann an.", "Melden", () => C.melden(s.id).then(() => toast("Danke, ist gemeldet"), e => toast(C.fehlertext(e)))) : kontoFenster("Zum Melden brauchst du ein Konto."))),
  ].flat(3).filter(Boolean));
}
const entferneOeffentlich = (id, name, fertig) => sicher("Veröffentlichung entfernen?", `„${name}“ verschwindet für alle Besucher. Das Projekt selbst behält der Creator.`, "Entfernen", async () => { try { await C.ziehZurueck(id); await C.meldungWeg(id); toast("Entfernt"); fertig(); } catch (e) { toast(C.fehlertext(e)); } });

/* ---------- Glocke ---------- */
$("#glocke").append(sym("glocke"), el("b", { hidden: true }));
$("#entdecken").append(sym("kompass"), el("span", {}, "Entdecken"));
$("#entdecken").onclick = entdecke;
function zeigeGlocke(n) {
  const mehr = n.neu > news.neu; news = n; const g = $("#glocke"), b = g.querySelector("b");
  b.hidden = !n.neu; b.textContent = n.neu > 9 ? "9+" : n.neu; g.setAttribute("aria-label", n.neu ? `Neuigkeiten, ${n.neu} neu` : "Neuigkeiten"); g.classList.toggle("neu", !!n.neu);
  if (mehr) { g.classList.remove("neu"); void g.offsetWidth; g.classList.add("neu"); }
  document.querySelectorAll("[data-folge]").forEach(folgeText);
}
$("#glocke").onclick = () => {
  if (!C.verfuegbar) return bald();
  if (!angemeldet) return kontoFenster("Mit einem Konto kannst du Creatorn folgen. Neue Projekte von ihnen siehst du dann hier.");
  const l = news.liste;
  fenster(el("div", {}, el("h2", {}, "Neuigkeiten"), l.length ? el("div", { class: "regal", style: "grid-template-columns:1fr" }, l.map(e => karteVon(e))) : el("p", { class: "leise" }, Object.keys(news.folgt).length ? "Noch nichts Neues von denen, denen du folgst." : "Du folgst noch niemandem. Such dir unter „Entdecken“ Creator aus."), el("div", { class: "tasten" }, taste("Entdecken", entdecke))));
  if (news.neu) C.allesGesehen().catch(() => {});
};
const bald = () => fenster(el("div", {}, el("h2", {}, "Kommt bald"), el("p", {}, "Konten, Teams und veröffentlichte Projekte sind auf dieser Seite noch nicht eingeschaltet. Deine Projekte werden so lange in diesem Browser gespeichert.")));

/* ---------- Ränge vergeben (nur Owner) ---------- */
function rangWahl(uid, name) {
  if (C.rang(C.ich.uid) !== "owner" || uid === C.ich.uid) return null;
  const jetzt = C.rang(uid), s = el("select", { "aria-label": `Rang von ${name}`, style: "width:auto" }, el("option", { value: "", selected: !jetzt }, "Kein Rang"), Object.entries(RAENGE).map(([k, [n]]) => el("option", { value: k, selected: k === jetzt }, n)));
  s.onchange = async () => {
    const alt = C.rang(uid), neu = s.value;
    if (neu === "owner") { s.value = alt; return sicher(`${name} zum Owner machen?`, "Owner dürfen Ränge vergeben, öffentliche Projekte entfernen und auch dir den Rang nehmen.", "Zum Owner machen", () => C.setzeRang(uid, neu).then(() => toast(`${name} ist jetzt Owner`), e => toast(C.fehlertext(e)))); }
    try { await C.setzeRang(uid, neu); toast(neu ? `${name} ist jetzt ${RAENGE[neu][0]}` : `${name} hat keinen Rang mehr`); } catch (e) { s.value = alt; toast(C.fehlertext(e)); }
  };
  return s;
}
async function verwalte() {
  const liste = el("ul", { class: "liste" }), meldungen = el("div"), suche = el("input", { type: "search", placeholder: "Name suchen", "aria-label": "Konto suchen" });
  const zeile = k => el("li", {}, ikon("treff"), el("span", {}, nutzer(k.uid, k.n, () => zeigeCreator(k.uid)), el("small", {}, `seit ${tag(k.z)}, Kennung ${k.uid.slice(-5)}`)), k.uid === C.ich.uid ? el("span", { class: "leise" }, "du") : rangWahl(k.uid, k.n));
  let lauf = 0;
  const zeige = async () => {
    const n = ++lauf, t = suche.value.trim();
    try { const l = t ? await C.sucheKonten(t) : (await Promise.all((await C.vergeben()).map(C.profil))).filter(Boolean); l.forEach(k => C.rang(k.uid)); await new Promise(r => setTimeout(r, 150)); if (n === lauf) liste.replaceChildren(...(l.length ? l.map(zeile) : [el("li", { style: "display:block" }, "Kein Konto mit diesem Namen gefunden.")])); } catch (e) { if (n === lauf) liste.replaceChildren(el("li", { style: "display:block" }, C.fehlertext(e))); }
  };
  let uhr; suche.oninput = () => { clearTimeout(uhr); uhr = setTimeout(zeige, 250); };
  fenster(el("div", {}, el("h2", {}, "Ränge und Meldungen"), suche, el("p", { class: "leise", style: "margin:8px 0" }, "Ohne Suche siehst du alle, die schon einen Rang haben."), liste, meldungen)); zeige();
  const M = await C.gemeldet().catch(() => []); if (!M.length) return;
  meldungen.replaceChildren(el("h2", { style: "margin-top:24px;font-size:16px" }, "Gemeldete Projekte"), el("ul", { class: "liste" }, M.map(m => el("li", {}, ikon("achtung"), el("span", {}, m.eintrag?.meta.name || "Schon entfernt", el("small", {}, `${m.anzahl} ${m.anzahl === 1 ? "Meldung" : "Meldungen"}`)), el("span", { style: "display:flex;gap:12px" }, m.eintrag && link("Ansehen", () => { $("#dlg").close(); schaue(m.pid); }), link("Erledigt", async e => { await C.meldungWeg(m.pid); e.target.closest("li").remove(); }))))));
}
addEventListener("rang", () => { zeigeLive(); if (schau) zeigeSchau(); });

/* ---------- Konto ---------- */
function kontoFenster(grund, neu = true) {
  if (!C.verfuegbar) return bald();
  const mail = ["mail", "E-Mail", { typ: "email", pflicht: true, max: 200, auto: "email" }], pass = ["pass", "Passwort", { typ: "password", pflicht: true, min: neu ? 8 : null, max: 200, auto: neu ? "new-password" : "current-password" }];
  const versuch = async f => { try { await f(); } catch (e) { throw Error(C.fehlertext(e)); } };
  formular(neu ? "Konto anlegen" : "Anmelden", neu ? [["name", "Dein Name im Team", { pflicht: true, min: 2, max: 20, auto: "nickname", platz: "z. B. dein Fortnite-Name" }], mail, pass] : [mail, pass], neu ? "Konto anlegen" : "Anmelden",
    w => versuch(() => { if (neu && w.name.length < 2) throw { code: "name" }; return neu ? C.registriere(w.name, w.mail, w.pass) : C.melde_an(w.mail, w.pass); }), [
      grund && el("p", { class: "hinweis" }, grund),
      el("div", { style: "display:grid;justify-items:start" }, link(neu ? "Ich habe schon ein Konto" : "Neues Konto anlegen", () => kontoFenster(grund, !neu)),
        !neu && link("Passwort vergessen", () => formular("Passwort vergessen", [mail], "Link schicken", w => versuch(async () => { await C.passwortMail(w.mail); toast("Wenn es das Konto gibt, kommt gleich eine E-Mail."); })))),
      neu && el("p", { class: "leise", style: "margin:12px 0 0" }, "Andere sehen nur deinen Namen, nie deine E-Mail. Unter 16? Frag vorher deine Eltern. ", el("a", { href: "datenschutz.html", target: "_blank" }, "Was gespeichert wird")),
    ].filter(Boolean));
}
$("#konto").onclick = () => {
  if (!angemeldet) return kontoFenster(null, !A.hole("dropheat-kennt"));
  fenster(el("div", {}, el("h2", {}, nutzer(C.ich.uid, C.ich.name)), el("p", { class: "leise" }, `Angemeldet als ${C.ich.email}. Diese Adresse siehst nur du.`), el("div", { class: "tasten" }, C.rang(C.ich.uid) === "owner" && taste("Ränge und Meldungen", verwalte, ""), taste("Mein Profil", () => zeigeCreator(C.ich.uid)), taste("Abmelden", () => { $("#dlg").close(); C.melde_ab(); })),
    link("Konto löschen", () => formular("Konto löschen", [["pass", "Zum Bestätigen dein Passwort", { typ: "password", pflicht: true, auto: "current-password" }]], "Endgültig löschen", async w => { try { schliesse(); await C.kontoLoeschen(w.pass); toast("Dein Konto ist gelöscht"); } catch (e) { oeffne(pid, false); throw Error(C.fehlertext(e)); } }, [el("p", { class: "leise" }, "Damit verschwinden auch alle Projekte, die du angelegt hast, auch für dein Team.")]))));
};
async function trittBei() {
  const e = einladung; if (!e) return;
  if (!C.verfuegbar) { einladung = null; return toast("Team-Projekte sind auf dieser Seite noch nicht eingeschaltet."); }
  if (!angemeldet) return kontoFenster("Du wurdest in ein Team-Projekt eingeladen. Leg ein Konto an oder melde dich an, dann bist du drin.");
  einladung = null;
  try { await C.tritt_bei(...e); wolke[e[0]] ||= P.pruefeMeta({}); oeffne(e[0]); toast("Du bist im Team. Alles, was du zeichnest, sehen die anderen sofort."); } catch { toast("Dieser Einladungslink gilt nicht mehr. Lass dir einen neuen schicken."); }
}
function kontoGeaendert(da) {
  angemeldet = da; listeAus?.(); listeAus = null; wolke = {}; wolkeDa = false;
  newsAus?.(); newsAus = null; zeigeGlocke({ folgt: {}, liste: [], neu: 0 });
  if (netz) { schliesse(); pid = ""; }
  if (wunsch) { const w = wunsch; wunsch = null; setTimeout(() => schaue(w)); }
  if (!da) { if (!schau) erstes(); else kopf(); return trittBei(); }
  newsAus = C.glocke(zeigeGlocke);
  A.merke("dropheat-kennt", 1); let erst = true;
  listeAus = C.liste((l, fertig) => {
    wolke = { ...l }; wolkeDa = fertig;
    if (erst && fertig) { erst = false; const alt = A.hole("dropheat-offen"), leerLokal = !lokal[pid]; if (!netz && !schau && !wunsch && !einladung && (l[alt] || (leerLokal && nachZeit(l)[0]))) return oeffne(l[alt] ? alt : nachZeit(l)[0]); }
    zeigeProjekt();
  });
  zeigeProjekt(); kopf(); trittBei();
}

/* ---------- Live: was die anderen gerade tun ---------- */
let da = "";
function zeigeLive() {
  karte.live = Object.entries(liveRoh).filter(([u, l]) => u !== C.ich.uid && l && l.k === aktuell.id).map(([u, l]) => {
    const form = l.p && P.pruefeForm({ t: l.t, p: l.p, c: l.f, k: l.k });
    return { n: String(l.n).slice(0, 20), rang: C.rang(u), c: farbeVon(u), ort: P.entpacke(l.o)[0], form };
  });
  karte.neu();
  const neu = Object.keys(liveRoh).sort().join(); if (neu !== da) { da = neu; kopf(); if (netz) zeigeProjekt(); if (Object.keys(liveRoh).length > 1) sendeLive(null); }
}
function sendeLive(ort) {
  if (!netz || (ort && Object.keys(liveRoh).length < 2)) return; // allein nichts funken
  const f = karte.entwurf;
  netz.zeige({ n: C.ich.name, c: farbeVon(C.ich.uid), k: aktuell.id, ...(ort && { o: P.packe([ort]) }), ...(ort && f && f.p.length > 1 && { t: f.t, f: f.c, p: P.packe(P.glaette(f.p, 2 / karte.sicht.s)) }) });
}

/* ---------- Phasen ---------- */
function phasen() { $("#phasen").replaceChildren(...PHASEN.map((n, i) => el("button", { type: "button", "aria-pressed": i === phase, title: i ? `Nur ${n} zeigen und dafür zeichnen` : "Alle Phasen zeigen", onclick: () => { phase = i; phasen(); male(); } }, n))); }

/* ---------- Werkzeuge ---------- */
const WERKZEUG = [["hand", "Ansehen"], ["marker", "Marker"], ["objekt", "Objekt"], ["stift", "Stift"], ["route", "Route"], ["pfeil", "Pfeil"], ["kreis", "Kreis"], ["text", "Text"], ["notiz", "Notiz"], ["radierer", "Weg"]];
let werkzeug = "hand", farbe = FARBEN[0][1], markerArt = "drop", objektArt = "truhe";
const knopfe = {};
$("#werkzeug").append(...WERKZEUG.map(([k, n]) => knopfe[k] = el("button", { type: "button", onclick: () => waehle(k) }, sym(k), n)),
  knopfe.undo = el("button", { type: "button", class: "kurz", "aria-label": "Zurück", title: "Zurück", onclick: () => schritt(zurueck, vor) }, sym("undo")),
  knopfe.redo = el("button", { type: "button", class: "kurz vor", "aria-label": "Wieder vor", title: "Wieder vor", onclick: () => schritt(vor, zurueck) }, sym("undo")));
function knoepfe() { for (const [k] of WERKZEUG) knopfe[k].setAttribute("aria-pressed", k === werkzeug); knopfe.undo.disabled = !zurueck.length; knopfe.redo.disabled = !vor.length; }
function waehle(k) {
  if (schau) k = "hand";
  if (karte.entwurf?.t === "route") routeFertig();
  karte.entwurf = null; werkzeug = k; $("#c").classList.toggle("malt", k !== "hand"); knoepfe(); optionen(); karte.neu();
  if (k !== "hand") zeigTab(null);
}
function optionen() {
  const o = $("#optionen"), TEXT = { hand: "", notiz: "Tippe auf die Stelle für deine Notiz", radierer: "Tippe auf das, was weg soll" }; o.hidden = werkzeug === "hand";
  if (TEXT[werkzeug]) return o.replaceChildren(el("p", {}, TEXT[werkzeug]));
  const wahl = (n, an, fn, inhalt, a = {}) => el("button", { type: "button", "aria-label": n, title: n, "aria-pressed": an, onclick: () => { fn(); optionen(); }, ...a }, inhalt);
  const zeile = werkzeug === "marker" ? Object.entries(MARKER).map(([k, n]) => wahl(n, k === markerArt, () => markerArt = k, GLYPH[k] ? sym(k) : k)) : werkzeug === "objekt" ? Object.entries(EIGENE).map(([k, n]) => wahl(n, k === objektArt, () => objektArt = k, ikon(k))) : [];
  o.replaceChildren(...[
    karte.entwurf?.t === "route" ? [el("button", { type: "button", class: "breit", onclick: routeFertig }, "Route fertig")] : werkzeug === "route" ? [el("p", {}, "Punkte antippen")] : [],
    zeile, zeile.length ? el("i") : [],
    FARBEN.map(([n, f]) => wahl(n, f === farbe, () => { farbe = f; if (karte.entwurf) { karte.entwurf.c = f; karte.neu(); } }, "", { class: "farbe", style: `--f:${f}` })),
  ].flat());
}
const fragNach = (was, id) => toast(`${was} gesetzt`, "Dazuschreiben", () => beschrifte(id));
function routeFertig() {
  const e = karte.entwurf; karte.entwurf = null;
  if (e?.fest?.length > 1) fragNach("Route", neueForm({ t: "route", c: e.c, p: P.packe(e.fest) })); else karte.neu();
  optionen(); sendeLive(null);
}

/* ---------- Finger und Maus ---------- */
const c = $("#c"), zeiger = new Map();
let zug = null, kneif = null, leertaste = false;
const ort = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
const rund = q => karte.welt(...q).map(Math.round);
c.addEventListener("pointerdown", e => {
  c.setPointerCapture(e.pointerId); c.focus({ preventScroll: true, focusVisible: false }); const q = ort(e); zeiger.set(e.pointerId, q);
  if (zeiger.size === 2) { // zweiter Finger: zoomen statt malen
    if (karte.entwurf && karte.entwurf.t !== "route") karte.entwurf = null;
    const [a, b] = [...zeiger.values()]; kneif = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; zug = null; karte.neu(); sendeLive(null); return;
  }
  if (zeiger.size > 2) return;
  const malt = ["stift", "pfeil", "kreis"].includes(werkzeug) && e.button === 0 && !leertaste;
  zug = { start: q, letzt: q, malt, weit: false, knopf: e.button };
  if (malt) karte.entwurf = { t: werkzeug, c: farbe, p: [rund(q)] };
});
c.addEventListener("pointermove", e => {
  const q = ort(e);
  if (!zeiger.has(e.pointerId)) { if (karte.entwurf?.t === "route" && e.pointerType === "mouse") { karte.entwurf.p = [...karte.entwurf.fest, rund(q)]; karte.neu(); } sendeLive(rund(q)); return; }
  zeiger.set(e.pointerId, q);
  if (kneif && zeiger.size >= 2) {
    const [a, b] = [...zeiger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    karte.schiebe(m[0] - kneif.m[0], m[1] - kneif.m[1]); karte.zoom(d / (kneif.d || 1), ...m); kneif = { d, m }; return;
  }
  if (!zug) return;
  if (Math.hypot(q[0] - zug.start[0], q[1] - zug.start[1]) > (e.pointerType === "mouse" ? 4 : 9)) zug.weit = true;
  if (zug.malt) {
    const f = karte.entwurf; if (!f) return;
    if (f.t === "stift") { for (const g of e.getCoalescedEvents?.() || [e]) { const r = ort(g), l = karte.schirm(...f.p.at(-1)); if (Math.hypot(l[0] - r[0], l[1] - r[1]) > 3) f.p.push(rund(r)); } } else f.p[1] = rund(q);
    karte.neu();
  } else if (zug.weit) { c.classList.add("zieht"); karte.schiebe(q[0] - zug.letzt[0], q[1] - zug.letzt[1]); }
  zug.letzt = q; sendeLive(rund(q));
});
function ende(e) {
  if (!zeiger.delete(e.pointerId)) return;
  c.classList.remove("zieht");
  if (kneif) { if (zeiger.size < 2) kneif = null; zug = null; return; }
  const z = zug; zug = null; if (!z) return;
  if (z.malt) {
    const f = karte.entwurf; karte.entwurf = null;
    if (e.type !== "pointercancel" && z.weit && f?.p.length > 1) {
      const id = neueForm({ t: f.t, c: f.c, p: P.packe(f.t === "stift" ? P.glaette(f.p, .8 / karte.sicht.s) : f.p) });
      if (f.t !== "stift") fragNach(f.t === "pfeil" ? "Pfeil" : "Kreis", id);
    } else karte.neu();
  } else if (!z.weit && z.knopf === 0 && e.type !== "pointercancel") tippe(ort(e), e.pointerType === "mouse" ? 10 : 20);
  sendeLive(e.pointerType === "mouse" ? rund(ort(e)) : null);
}
c.addEventListener("pointerup", ende); c.addEventListener("pointercancel", ende); c.addEventListener("pointerleave", () => { if (!zeiger.size) sendeLive(null); });
function tippe(q, tol) {
  const w = rund(q);
  if (werkzeug === "hand") {
    const n = karte.notizBei(...q, tol);
    if (n) { zeigTab("projekt"); return $("#notiz-" + n.id)?.scrollIntoView({ block: "center" }); }
    const t = karte.treffer(...q, tol); A.pruefeSpot(...(t ? t.o : w), t); zeigTab("spot"); $("#inhalt").scrollTop = 0;
    if (schmal()) { const s = karte.schirm(karte.spot.x, karte.spot.y), frei = innerHeight - $("#tafel").offsetHeight - c.getBoundingClientRect().top; if (s[1] > frei - 30) karte.schiebe(0, (frei + 100) / 2 - s[1]); }
  } else if (werkzeug === "marker") fragNach(MARKER[markerArt], neueForm({ t: "marker", m: markerArt, c: farbe, p: P.packe([w]) }));
  else if (werkzeug === "objekt") fragNach(EIGENE[objektArt], neueForm({ t: "objekt", m: objektArt, c: farbe, p: P.packe([w]) }));
  else if (werkzeug === "text") formular("Text auf die Karte", [["x", "Text", { max: 140, pflicht: true }]], "Einzeichnen", v => { if (!v.x) throw Error("Schreib erst einen Text."); neueForm({ t: "text", c: farbe, p: P.packe([w]), x: v.x }); });
  else if (werkzeug === "notiz") notizForm(null, w);
  else if (werkzeug === "route") {
    const e = karte.entwurf ||= { t: "route", c: farbe, fest: [], p: [] }, l = e.fest.at(-1), s = l && karte.schirm(...l);
    if (s && Math.hypot(s[0] - q[0], s[1] - q[1]) < 10) return routeFertig(); // letzten Punkt erneut antippen
    e.fest.push(w); e.p = [...e.fest]; optionen(); karte.neu();
  } else if (werkzeug === "radierer") {
    const n = karte.notizBei(...q, tol), f = !n && karte.formBei(...q, tol);
    if (n) tu(["notizen", n.id, p.notizen[n.id], null]); else if (f) tu(["formen", f.id, f, null]);
  }
}
c.addEventListener("wheel", e => { e.preventDefault(); karte.zoom(Math.exp(-e.deltaY * (e.deltaMode ? .05 : e.ctrlKey ? .01 : .0016)), ...ort(e)); }, { passive: false });
c.addEventListener("contextmenu", e => e.preventDefault());
document.querySelectorAll("#zoom button").forEach(b => b.onclick = () => +b.dataset.z ? karte.zoom(+b.dataset.z) : karte.alles());
addEventListener("keyup", e => { if (e.key === " ") leertaste = false; });
addEventListener("keydown", e => {
  if (e.target.closest?.("input,select,textarea,dialog")) return;
  const strg = e.ctrlKey || e.metaKey, t = e.key.toLowerCase();
  if (strg && t === "z") { e.preventDefault(); e.shiftKey ? schritt(vor, zurueck) : schritt(zurueck, vor); }
  else if (strg && t === "y") { e.preventDefault(); schritt(vor, zurueck); }
  else if (strg || e.altKey) return;
  else if (e.target === c && t === " ") { e.preventDefault(); leertaste = true; }
  else if (e.target === c && t === "enter") karte.entwurf?.t === "route" ? routeFertig() : tippe([karte.w / 2, karte.h / 2], 10);
  else if (e.target === c && t.startsWith("arrow")) { e.preventDefault(); karte.schiebe(...{ arrowleft: [60, 0], arrowright: [-60, 0], arrowup: [0, 60], arrowdown: [0, -60] }[t]); }
  else if (t === "escape") { if (karte.entwurf) { karte.entwurf = null; optionen(); karte.neu(); } else waehle("hand"); }
  else if (t === "+") karte.zoom(1.4); else if (t === "-") karte.zoom(1 / 1.4);
  else if (/^\d$/.test(t)) waehle(WERKZEUG[(+t + 9) % 10]?.[0] || "hand");
});

/* ---------- Start ---------- */
async function ausAdresse() {
  const h = location.hash, t = /^#team=([\w-]{8,40})\.([\w-]{8,40})$/.exec(h); if (!h) return;
  const o = /^#p=([\w-]{8,40})$/.exec(h);
  if (!h.startsWith("#plan=") && !t && !o) return;
  history.replaceState(null, "", location.pathname + location.search);
  if (o) { if (!C.verfuegbar) return bald(); if (bereit) schaue(o[1]); else wunsch = o[1]; return; }
  if (t) { einladung = [t[1], t[2]]; if (bereit) trittBei(); return; }
  const neu = await P.ausLink(h); if (!neu) return toast("Dieser Link ist unvollständig oder kaputt.");
  neu.meta.z = Date.now(); const id = P.id(); lokal[id] = P.ohneKonten(neu); sichere(); oeffne(id); toast(`„${neu.meta.name}“ geladen. Das ist deine eigene Kopie.`);
}

A.starte({ karte, waehle, zeigTab }); optionen(); zeigTab(A.hole("dropheat-offen") ? "projekt" : "ebenen"); tafel(false);
erstes(); await ausAdresse(); addEventListener("hashchange", ausAdresse);
if (C.verfuegbar) C.starte(an => { bereit = true; kontoGeaendert(an); }).catch(() => toast("Konten sind gerade nicht erreichbar. Du kannst trotzdem auf diesem Gerät planen."));
else trittBei();
