// Konten, Projekte im Netz und gleichzeitiges Zeichnen über Firebase (Auth + Realtime Database).
import { FIREBASE } from "./konfig.js";
import { id, pruefe, pruefeMeta, ohneKonten } from "./projekt.js";
import { RAENGE } from "./daten.js";

const lokal = /^(localhost|127\.0\.0\.1)$/.test(location.hostname), test = lokal && new URLSearchParams(location.search).has("emulator");
const konfig = test ? { apiKey: "demo", projectId: "demo-karte", databaseURL: "http://127.0.0.1:9000/?ns=demo-karte-default-rtdb" } : FIREBASE;
export const verfuegbar = !!konfig;
let F, auth, db;
export const ich = { uid: "", name: "", email: "" };
const pfad = p => p ? F.ref(db, p) : F.ref(db);

const FEHLER = {
  "auth/email-already-in-use": "Mit dieser E-Mail gibt es schon ein Konto. Melde dich damit an.",
  "auth/invalid-email": "Diese E-Mail-Adresse stimmt nicht.", "auth/missing-email": "Trag zuerst deine E-Mail ein.",
  "auth/weak-password": "Das Passwort ist zu kurz. Nimm mindestens 8 Zeichen.",
  "auth/password-does-not-meet-requirements": "Das Passwort ist zu einfach. Nimm ein längeres.",
  "auth/invalid-credential": "E-Mail oder Passwort stimmt nicht.", "auth/wrong-password": "E-Mail oder Passwort stimmt nicht.", "auth/user-not-found": "E-Mail oder Passwort stimmt nicht.",
  "auth/too-many-requests": "Zu viele Versuche. Warte ein paar Minuten.", "auth/network-request-failed": "Keine Verbindung. Prüfe dein Internet.",
};
export const fehlertext = e => FEHLER[e?.code] || (/permission/i.test(e?.message + e?.code) ? "Dafür hast du keine Rechte." : "Das hat nicht geklappt. Versuch es gleich noch einmal.");

// Meldet jede Änderung der Anmeldung; ruft geaendert(angemeldet) auf
export async function starte(geaendert) {
  F = await import("./vendor/firebase.js");
  const app = F.initializeApp(konfig);
  auth = F.initializeAuth(app, { persistence: [F.indexedDBLocalPersistence, F.browserLocalPersistence] });
  db = F.getDatabase(app);
  if (test) { F.connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true }); F.connectDatabaseEmulator(db, "127.0.0.1", 9000); }
  F.onAuthStateChanged(auth, async u => {
    if (neuesKonto) return;
    Object.assign(ich, { uid: u?.uid || "", email: u?.email || "", name: "" });
    if (u) ich.name = (await F.get(pfad(`users/${u.uid}/name`)).catch(() => null))?.val() || "Spieler";
    if (u) beobachte(u.uid);
    geaendert(!!u);
  });
  melde = geaendert;
}
let melde = () => {}, neuesKonto = false;

export async function registriere(name, mail, pass) {
  neuesKonto = true;
  try {
    const { user } = await F.createUserWithEmailAndPassword(auth, mail, pass);
    await F.update(pfad(""), { [`users/${user.uid}/name`]: name, [`profile/${user.uid}`]: { n: name, s: name.toLowerCase(), z: F.serverTimestamp() } });
    Object.assign(ich, { uid: user.uid, email: user.email, name }); beobachte(user.uid);
  } finally { neuesKonto = false; }
  melde(true);
}
export const melde_an = (mail, pass) => F.signInWithEmailAndPassword(auth, mail, pass);
export const melde_ab = () => F.signOut(auth);
export const passwortMail = mail => { auth.languageCode = "de"; return F.sendPasswordResetEmail(auth, mail); };

/* ---------- Liste der eigenen Projekte ---------- */
export function liste(cb) {
  const metas = {}, ab = {}, uid = ich.uid; let geladen = 0;
  const melden = () => cb(metas, geladen >= Object.keys(ab).length);
  const aus = F.onValue(pfad(`users/${uid}/projects`), s => {
    const da = s.val() || {};
    for (const pid in ab) if (!da[pid]) { ab[pid](); delete ab[pid]; delete metas[pid]; }
    for (const pid in da) if (!ab[pid]) {
      let erst = true; const fertig = () => { if (erst) { erst = false; geladen++; } };
      ab[pid] = F.onValue(pfad(`projects/${pid}/meta`), m => { fertig(); if (m.exists()) metas[pid] = pruefeMeta(m.val()); else delete metas[pid]; melden(); },
        () => { fertig(); delete metas[pid]; F.remove(pfad(`users/${uid}/projects/${pid}`)).catch(() => {}); melden(); }); // gelöscht oder entfernt worden
    }
    melden();
  }, () => {});
  return () => { aus(); Object.values(ab).forEach(f => f()); };
}

export async function lege_an(p) {
  const pid = id(20), code = id(20);
  const mein = o => Object.fromEntries(Object.entries(o).map(([k, v]) => [k, { ...v, by: v.by || ich.uid }]));
  await F.set(pfad(`projects/${pid}`), { meta: { ...p.meta, owner: ich.uid, z: p.meta.z || Date.now() }, code, members: { [ich.uid]: { n: ich.name, code } }, formen: mein(p.formen), notizen: mein(p.notizen) });
  await F.set(pfad(`users/${ich.uid}/projects/${pid}`), Date.now());
  return pid;
}
export async function tritt_bei(pid, code) {
  // Lesen darf nur, wer schon im Team ist
  const drin = await F.get(pfad(`projects/${pid}/members/${ich.uid}`)).then(s => s.exists(), () => false);
  if (!drin) await F.set(pfad(`projects/${pid}/members/${ich.uid}`), { n: ich.name, code });
  await F.set(pfad(`users/${ich.uid}/projects/${pid}`), Date.now());
}
export async function loesche(pid) { await ziehZurueck(pid).catch(() => {}); await F.remove(pfad(`projects/${pid}`)); await F.remove(pfad(`users/${ich.uid}/projects/${pid}`)); }
export async function verlasse(pid) { await F.remove(pfad(`projects/${pid}/members/${ich.uid}`)); await F.remove(pfad(`users/${ich.uid}/projects/${pid}`)); }
// Neuer Einladungscode im selben Schritt, sonst käme die Person mit dem alten Link zurück
export const entferne = (pid, uid) => F.update(pfad(`projects/${pid}`), { code: id(20), [`members/${uid}`]: null });
export const meta = (pid, m) => F.set(pfad(`projects/${pid}/meta`), m);
export const schreibe = (pid, art, key, wert) => F.set(pfad(`projects/${pid}/${art}/${key}`), wert);
export const schreibeViele = (pid, aend) => F.update(pfad(`projects/${pid}`), aend);

/* ---------- Offenes Projekt ---------- */
export function oeffne(pid, cb, raus, live) {
  const weg = () => { F.remove(pfad(`users/${ich.uid}/projects/${pid}`)).catch(() => {}); raus(); };
  const ab = [], meins = pfad(`live/${pid}/${ich.uid}`);
  ab.push(F.onValue(pfad(`projects/${pid}`), s => {
    const v = s.val(); if (!v?.members?.[ich.uid]) return weg(); // gelöscht oder aus dem Team entfernt
    cb({ ...pruefe(v), code: String(v.code || ""), mitglieder: Object.fromEntries(Object.entries(v.members || {}).map(([u, m]) => [u, String(m.n).slice(0, 20)])) });
  }, weg));
  ab.push(F.onValue(pfad(`live/${pid}`), s => live(s.val() || {}), () => {}));
  ab.push(F.onValue(F.ref(db, ".info/connected"), async s => { if (s.val()) { await F.onDisconnect(meins).remove(); sende(stand); } }));
  let stand = null, uhr = 0, offen = false, zu = false;
  const sende = v => { if (v && !zu) F.set(meins, v).catch(() => {}); };
  return {
    // Höchstens alle 120 ms, damit das kostenlose Kontingent lange reicht
    zeige(v) { stand = v; if (uhr) { offen = true; return; } sende(v); uhr = setTimeout(function weiter() { uhr = 0; if (offen) { offen = false; sende(stand); uhr = setTimeout(weiter, 120); } }, 120); },
    schliesse() { zu = true; clearTimeout(uhr); ab.forEach(f => f()); F.onDisconnect(meins).cancel().catch(() => {}); F.remove(meins).catch(() => {}); },
  };
}

/* ---------- Ränge ---------- */
const raenge = {}, beob = {}; let rangNeu = () => {};
export const beiRang = fn => rangNeu = fn;
function beobachte(uid) {
  if (!db || beob[uid] || !/^[\w-]{1,64}$/.test(uid)) return;
  beob[uid] = F.onValue(pfad(`roles/${uid}`), s => { const r = s.val() || ""; if (r !== (raenge[uid] || "")) { raenge[uid] = r; rangNeu(); } }, () => { delete beob[uid]; });
}
export function rang(uid) { if (uid) beobachte(uid); return Object.hasOwn(RAENGE, raenge[uid] || "") ? raenge[uid] : ""; }
export const setzeRang = (uid, r) => F.set(pfad(`roles/${uid}`), r || null);
const werte = s => { const l = []; s.forEach(k => { l.push([k.key, k.val()]); }); return l; };
export async function sucheKonten(t) {
  t = t.toLowerCase();
  return werte(await F.get(F.query(pfad("profile"), F.orderByChild("s"), F.startAt(t), F.endAt(t + "\uf8ff"), F.limitToFirst(30)))).map(([uid, v]) => ({ uid, n: String(v.n).slice(0, 20), z: +v.z || 0 }));
}
export const vergeben = async () => Object.keys((await F.get(pfad("roles"))).val() || {});
export const profil = async uid => { const v = (await F.get(pfad(`profile/${uid}`))).val(); return v && { uid, n: String(v.n).slice(0, 20), z: +v.z || 0 }; };

/* ---------- Veröffentlichte Projekte ---------- */
const eintrag = (pid, v) => ({ id: pid, meta: pruefeMeta({ ...v, owner: v.by }), n: String(v.n).slice(0, 20), by: String(v.by), z: +v.z || 0, u: +v.u || 0, a: +v.a || 0, d: typeof v.d === "string" ? v.d.slice(0, 300) : "" });
export async function veroeffentliche(pid, p, d) {
  const alt = (await F.get(pfad(`feed/${pid}/z`))).val(), o = ohneKonten(p), weg = l => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, { ...v, n: "" }]));
  await F.update(pfad(""), {
    [`feed/${pid}`]: { name: p.meta.name, karte: p.meta.karte, cup: p.meta.cup, by: ich.uid, n: ich.name, z: alt || F.serverTimestamp(), u: F.serverTimestamp(), a: Object.keys(p.formen).length, d },
    [`public/${pid}`]: JSON.stringify({ formen: weg(o.formen), notizen: weg(o.notizen) }),
  });
}
export const ziehZurueck = pid => F.update(pfad(""), { [`feed/${pid}`]: null, [`public/${pid}`]: null });
export const holeEintrag = async pid => { const v = (await F.get(pfad(`feed/${pid}`))).val(); return v && eintrag(pid, v); };
export async function holeOeffentlich(pid) {
  const [e, v] = await Promise.all([holeEintrag(pid), F.get(pfad(`public/${pid}`))]); if (!e || !v.exists()) return null;
  return { eintrag: e, projekt: { ...pruefe({ ...JSON.parse(v.val()), meta: e.meta }) } };
}
const sortiert = s => werte(s).map(([k, v]) => eintrag(k, v)).sort((a, b) => b.z - a.z);
export const neueste = async () => sortiert(await F.get(F.query(pfad("feed"), F.orderByChild("z"), F.limitToLast(60))));
export const vonCreator = async uid => sortiert(await F.get(F.query(pfad("feed"), F.orderByChild("by"), F.equalTo(uid))));
export const melden = pid => F.set(pfad(`reports/${pid}/${ich.uid}`), Date.now());
export const gemeldet = async () => Promise.all(Object.entries((await F.get(pfad("reports"))).val() || {}).map(async ([pid, l]) => ({ pid, anzahl: Object.keys(l).length, eintrag: await holeEintrag(pid) })));
export const meldungWeg = pid => F.remove(pfad(`reports/${pid}`));

/* ---------- Folgen und Glocke ---------- */
export const folge = (uid, an) => F.set(pfad(`follows/${ich.uid}/${uid}`), an ? F.serverTimestamp() : null);
export const allesGesehen = () => F.set(pfad(`users/${ich.uid}/gesehen`), F.serverTimestamp());
// Meldet cb({ folgt, liste, neu }) bei jeder Änderung: neue Projekte der Creator, denen man folgt
export function glocke(cb) {
  const ab = {}, je = {}; let folgt = {}, gesehen = 0;
  const melden = () => { const l = Object.entries(je).filter(([u]) => folgt[u]).flatMap(([u, e]) => e.filter(x => x.z > folgt[u])).sort((a, b) => b.z - a.z).slice(0, 40).map(e => ({ ...e, neu: e.z > gesehen })); cb({ folgt, liste: l, neu: l.filter(e => e.neu).length }); };
  const aus = [
    F.onValue(pfad(`follows/${ich.uid}`), s => {
      folgt = s.val() || {};
      for (const u in ab) if (!folgt[u]) { ab[u](); delete ab[u]; delete je[u]; }
      for (const u in folgt) if (!ab[u]) ab[u] = F.onValue(F.query(pfad("feed"), F.orderByChild("by"), F.equalTo(u)), q => { je[u] = sortiert(q); melden(); }, () => {});
      melden();
    }, () => {}),
    F.onValue(pfad(`users/${ich.uid}/gesehen`), s => { gesehen = +s.val() || 0; melden(); }, () => {}),
  ];
  return () => { [...aus, ...Object.values(ab)].forEach(f => f()); };
}

/* ---------- Konto löschen ---------- */
export async function kontoLoeschen(pass) {
  const u = auth.currentUser;
  await F.reauthenticateWithCredential(u, F.EmailAuthProvider.credential(u.email, pass));
  const meine = Object.keys((await F.get(pfad(`users/${u.uid}/projects`))).val() || {});
  for (const pid of meine) {
    const m = (await F.get(pfad(`projects/${pid}/meta/owner`)).catch(() => null))?.val();
    if (m === u.uid) { await ziehZurueck(pid).catch(() => {}); await F.remove(pfad(`projects/${pid}`)); } else if (m) await F.remove(pfad(`projects/${pid}/members/${u.uid}`));
  }
  await F.update(pfad(""), { [`users/${u.uid}`]: null, [`follows/${u.uid}`]: null, [`profile/${u.uid}`]: null, [`roles/${u.uid}`]: null });
  await F.deleteUser(u);
}
