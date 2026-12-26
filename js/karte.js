// Zeichenfläche: Kartenbild, Objekte, Floor-Loot-Stellen und eigene Zeichnungen.
// Weltmaß ist die Spiel-Einheit (1 = 1 cm).
import { EBENEN, GLYPH, RAENGE, farbeVonObjekt } from "./daten.js";
import { entpacke } from "./projekt.js";
const pfade = {};
const pfad = d => pfade[d] ||= new Path2D(d);
const puffer = new WeakMap();
export const FELDFARBE = n => n >= 12 ? "#7a1fa2" : n >= 6 ? "#e02d5c" : n >= 3 ? "#ff9d2e" : "#ffe98a";
export const strecke = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0) / 100;

export class Karte {
  constructor(canvas, karte) {
    this.c = canvas; this.g = canvas.getContext("2d");
    this.sicht = { x: 0, y: 0, s: .001 };  // Bildschirm = Welt * s + x
    this.an = new Set(); this.floor = false; this.namen = true;
    this.formen = []; this.notizen = []; this.live = []; this.entwurf = null; this.spot = null;
    this.w = this.h = 0;
    this.zeigeKarte(karte);
    new ResizeObserver(() => this.groesse()).observe(canvas);
    this.groesse();
  }
  // Andere Insel: Bild, Maße und Objekte austauschen
  zeigeKarte(k, objekte) {
    this.k = k; this.d = { ...k, layers: objekte?.layers || {}, floor: objekte?.floor || [], boden: objekte?.boden || [] };
    this.x0 = k.cx - k.span / 2; this.y0 = k.cy - k.span / 2; this.saum = null; this.spot = null; this.entwurf = null;
    const b = this.bild = new Image(); b.onload = () => this.neu(); b.src = `img/${k.id}.webp`;
    if (this.w) this.alles();
  }
  setzeObjekte(o) { this.d.layers = o.layers; this.d.floor = o.floor; this.d.boden = o.boden || []; this.neu(); }
  groesse() {
    const r = this.c.getBoundingClientRect();
    if (!r.width || !r.height) return;
    const erst = !this.w, mitte = erst ? null : this.welt(this.w / 2, this.h / 2);
    this.w = r.width; this.h = r.height; this.dpr = Math.min(devicePixelRatio || 1, 2);
    this.c.width = Math.round(this.w * this.dpr); this.c.height = Math.round(this.h * this.dpr);
    if (erst) this.alles(); else { this.sicht.x = this.w / 2 - mitte[0] * this.sicht.s; this.sicht.y = this.h / 2 - mitte[1] * this.sicht.s; this.grenzen(); }
    this.neu();
  }
  // Auf die Insel statt auf das ganze Bild zoomen, da ringsum viel Wasser liegt.
  alles() {
    const oben = this.w <= 820 ? 112 : 66; // Platz für die Werkzeugleiste
    const [x, y, w, h] = this.d.box, b = { x, y, w, h };
    const s = Math.min(this.w / b.w, (this.h - oben) / b.h);
    this.sicht = { s, x: this.w / 2 - (b.x + b.w / 2) * s, y: oben + (this.h - oben) / 2 - (b.y + b.h / 2) * s };
    this.grenzen(); this.neu();
  }
  welt(x, y) { const v = this.sicht; return [(x - v.x) / v.s, (y - v.y) / v.s]; }
  schirm(x, y) { const v = this.sicht; return [x * v.s + v.x, y * v.s + v.y]; }
  grenzen() {
    const v = this.sicht, sp = this.d.span;
    const klemm = (o, v0, len) => { const a = v0 * v.s, b = a + sp * v.s, m = len / 2; return Math.min(Math.max(o, m - b), m - a); };
    v.x = klemm(v.x, this.x0, this.w); v.y = klemm(v.y, this.y0, this.h);
  }
  zoom(f, x = this.w / 2, y = this.h / 2) {
    const v = this.sicht, min = Math.min(this.w, this.h) / this.d.span * .9;
    const s = Math.min(Math.max(v.s * f, min), .08), k = s / v.s;
    v.x = x - (x - v.x) * k; v.y = y - (y - v.y) * k; v.s = s;
    this.grenzen(); this.neu();
  }
  schiebe(dx, dy) { this.sicht.x += dx; this.sicht.y += dy; this.grenzen(); this.neu(); }
  hin(x, y, s) {
    const v = this.sicht; v.s = Math.max(v.s, s || 0);
    v.x = this.w / 2 - x * v.s; v.y = this.h / 2 - y * v.s; this.grenzen(); this.neu();
  }
  neu() { if (!this.raf) this.raf = requestAnimationFrame(() => { this.raf = 0; this.male(this.g, this.w, this.h, this.dpr); }); }

  male(g, w, h, dpr) {
    const v = this.sicht;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = "#0b2f63"; g.fillRect(0, 0, w, h);
    if (this.bild.naturalWidth) { this.rand(g, w, h); g.imageSmoothingQuality = "high"; g.drawImage(this.bild, this.x0 * v.s + v.x, this.y0 * v.s + v.y, this.d.span * v.s, this.d.span * v.s); }
    if (this.floor) this.felder(g);
    this.objekte(g, w, h);
    if (this.floor) this.feldZahlen(g);
    if (this.namen) this.orte(g);
    if (this.spot) this.kreisSpot(g);
    for (const f of this.formen) this.form(g, f);
    for (const n of this.notizen) this.notiz(g, n);
    for (const l of this.live) this.mitspieler(g, l);
    if (this.entwurf) this.form(g, this.entwurf, true);
  }
  // Randpixel nach außen ziehen, damit das Kartenbild keine harte Kante hat
  rand(g, w, h) {
    const v = this.sicht, b = this.bild, n = b.naturalWidth, k = this.d.span * v.s, x = this.x0 * v.s + v.x, y = this.y0 * v.s + v.y;
    if (x > 0) g.drawImage(b, 0, 0, 1, n, 0, y, x + 2, k);
    if (x + k < w) g.drawImage(b, n - 1, 0, 1, n, x + k - 2, y, w - x - k + 2, k);
    // Oben und unten weichgezeichnet, sonst entstehen Streifen
    this.saum ||= [0, n - 8].map(q => { const c = document.createElement("canvas"); c.width = 14; c.height = 1; const z = c.getContext("2d"); z.imageSmoothingQuality = "high"; z.drawImage(b, 0, q, n, 8, 0, 0, 14, 1); return c; });
    const saum = (c, o, h1) => { g.drawImage(c, x, o, k, h1); if (x > 0) g.drawImage(c, 0, 0, 1, 1, 0, o, x + 2, h1); if (x + k < w) g.drawImage(c, 13, 0, 1, 1, x + k - 2, o, w - x - k + 2, h1); };
    if (y > 0) saum(this.saum[0], 0, y + 2);
    if (y + k < h) saum(this.saum[1], y + k - 2, h - y - k + 2);
  }
  // Kreis = Stelle, an der der Loot liegt (Größe = wie ungenau der Platz ist). Gestricheltes Feld = Platz unbekannt.
  felder(g) {
    const s = this.sicht.s;
    g.save(); g.setLineDash([5, 5]); g.lineWidth = 1.5; g.strokeStyle = "rgba(255,255,255,.55)";
    if (s > .0045) for (const [x, y, gr] of this.d.floor) { const [a, b] = this.schirm(x, y), k = gr * s; g.strokeRect(a + 2, b + 2, k - 4, k - 4); }
    g.restore(); g.save(); g.lineWidth = 1.5;
    for (const [x, y, r, n] of this.d.boden) {
      const [a, b] = this.schirm(x, y), k = Math.max(4, r * s);
      if (a < -k || b < -k || a > this.w + k || b > this.h + k) continue;
      g.beginPath(); g.arc(a, b, k, 0, 7); g.fillStyle = g.strokeStyle = FELDFARBE(n);
      g.globalAlpha = k > 9 ? .38 : .75; g.fill(); g.globalAlpha = .95; g.stroke();
    }
    g.restore();
  }
  feldZahlen(g) {
    const s = this.sicht.s;
    if (s > .0045) for (const [x, y, , n] of this.d.floor) { const [a, b] = this.schirm(x, y); this.schrift(g, "? " + n, a + 20, b + 15, 13); }
    for (const [x, y, r, n] of this.d.boden) if (r * s > 11) { const [a, b] = this.schirm(x, y); this.schrift(g, String(n), a, b, Math.min(20, r * s * .8)); }
  }
  // Weit weg nur Punkte, näher dran die Bilder aus dem Spiel.
  fern() { return this.sicht.s < .0062; }
  radius() { return this.fern() ? Math.min(4.4, Math.max(2.4, this.sicht.s * 1100)) : Math.min(15, this.sicht.s * 1500); }
  objekte(g, w, h) {
    const r = this.radius(), fern = this.fern(), L = this.d.layers, n = k => (L[k] || []).length;
    // Häufiges zuerst, damit seltene Objekte obenauf liegen
    for (const k of Object.keys(EBENEN).sort((a, b) => n(b) - n(a))) {
      if (!this.an.has(k) || !n(k)) continue;
      const mitBild = !fern || n(k) <= 12, rr = fern && mitBild ? 8.5 : r;
      for (const [x, y] of L[k]) {
        const [a, c] = this.schirm(x, y);
        if (a < -20 || c < -20 || a > w + 20 || c > h + 20) continue;
        if (mitBild && rr > 6) this.plakette(g, k, a, c, rr); else {
          g.beginPath(); g.arc(a, c, Math.min(rr, 6) * (n(k) <= 60 ? 1.3 : 1), 0, 7); g.fillStyle = EBENEN[k].f; g.fill(); g.lineWidth = 1.2; g.strokeStyle = "#12151c"; g.stroke();
        }
      }
    }
  }
  // Einheitliches Symbol: dunkle runde Plakette, Glyphe und Ring in der Farbe des Objekts
  plakette(g, k, x, y, r, ring = farbeVonObjekt(k)) {
    g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = "#171b24"; g.fill(); g.lineWidth = Math.max(1.3, r * .13); g.strokeStyle = ring; g.stroke();
    this.glyph(g, k, x, y, r * 1.3, farbeVonObjekt(k));
  }
  glyph(g, n, x, y, gr, farbe) { g.save(); g.translate(x - gr / 2, y - gr / 2); g.scale(gr / 24, gr / 24); g.fillStyle = farbe; g.fill(pfad(GLYPH[n]), "evenodd"); g.restore(); }
  schrift(g, t, x, y, px, farbe = "#fff") {
    g.font = `700 ${px}px "Barlow Condensed"`; g.textAlign = "center"; g.textBaseline = "middle"; g.lineJoin = "round";
    g.lineWidth = Math.max(3, px * .24); g.strokeStyle = farbe === "#12151c" ? "#fff" : "#12151c"; g.strokeText(t, x, y); g.fillStyle = farbe; g.fillText(t, x, y);
  }
  orte(g) {
    const s = this.sicht.s;
    for (const [n, x, y, gross] of this.d.pois) {
      if (!gross && s < .006) continue;
      const [a, b] = this.schirm(x, y);
      this.schrift(g, n, a, b, gross ? Math.min(24, Math.max(13, s * 4800)) : 14);
    }
  }
  kreisSpot(g) {
    const [a, b] = this.schirm(this.spot.x, this.spot.y), r = this.spot.r * 100 * this.sicht.s;
    g.beginPath(); g.arc(a, b, r, 0, 7); g.fillStyle = "#ffffff2e"; g.fill();
    g.lineWidth = 5; g.strokeStyle = "#12151c"; g.stroke(); g.lineWidth = 2.5; g.strokeStyle = "#fff"; g.stroke();
    g.beginPath(); g.arc(a, b, 3.5, 0, 7); g.fillStyle = "#fff"; g.fill(); g.lineWidth = 1.5; g.strokeStyle = "#12151c"; g.stroke();
  }
  punkte(f) { if (Array.isArray(f.p)) return f.p; let p = puffer.get(f); if (!p) puffer.set(f, p = entpacke(f.p)); return p; }
  form(g, f, entwurf) {
    const welt = this.punkte(f), p = welt.map(q => this.schirm(q[0], q[1]));
    if (!p.length) return;
    g.lineCap = g.lineJoin = "round";
    const rand = f.c === "#12151c" ? "#fff" : "#12151c";
    const strich = (mach, d = 4) => { g.beginPath(); mach(); g.lineWidth = d + 3; g.strokeStyle = rand; g.stroke(); g.lineWidth = d; g.strokeStyle = f.c; g.stroke(); };
    const zug = () => p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q));
    if (f.t === "stift") strich(zug);
    if (f.t === "route") {
      strich(zug);
      for (const q of p) { g.beginPath(); g.arc(...q, 5, 0, 7); g.fillStyle = f.c; g.fill(); g.lineWidth = 2; g.strokeStyle = rand; g.stroke(); }
      if (p.length > 1) this.schrift(g, Math.round(strecke(welt)) + " m", p.at(-1)[0], p.at(-1)[1] - 17, 17);
    }
    if (f.t === "pfeil" && p.length > 1) {
      const [a, b] = [p[0], p.at(-1)], w = Math.atan2(b[1] - a[1], b[0] - a[0]);
      strich(() => { g.moveTo(...a); g.lineTo(...b); for (const o of [2.55, -2.55]) { g.moveTo(...b); g.lineTo(b[0] + 17 * Math.cos(w + o), b[1] + 17 * Math.sin(w + o)); } }, 5);
    }
    if (f.t === "kreis" && p.length > 1) {
      const r = Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]);
      strich(() => g.arc(...p[0], r, 0, 7));
      g.globalAlpha = .16; g.fillStyle = f.c; g.fill(); g.globalAlpha = 1;
      if (entwurf) this.schrift(g, Math.round(strecke(welt)) + " m Radius", p[0][0], p[0][1], 17);
    }
    if (f.t === "text") this.schrift(g, f.x || "", ...p[0], 21, f.c);
    if (f.t === "objekt") { g.beginPath(); g.arc(...p[0], 18.5, 0, 7); g.fillStyle = rand; g.fill(); this.plakette(g, f.m, ...p[0], 16, f.c); }
    if (f.t === "marker") {
      const [x, y] = p[0];
      // Pin mit Spitze genau auf dem Punkt
      const pin = () => { g.beginPath(); g.moveTo(x, y); g.lineTo(x - 6, y - 9); g.lineTo(x + 6, y - 9); g.closePath(); g.roundRect(x - 16, y - 40, 32, 32, 8); };
      pin(); g.lineWidth = 3.5; g.strokeStyle = rand; g.stroke(); g.fillStyle = f.c; g.fill();
      if (GLYPH[f.m]) this.glyph(g, f.m, x, y - 24, 20, rand);
      else { g.font = "600 21px Barlow"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = rand; g.fillText(f.m, x, y - 23); }
    }
    if (f.x && f.t !== "text") {
      const [x, y] = f.t === "marker" || f.t === "objekt" ? [p[0][0], p[0][1] + (f.t === "marker" ? 13 : 30)] : f.t === "kreis" ? [p[0][0], p[0][1]] : p[Math.floor(p.length / 2)];
      this.schild(g, f.x, x, y, f.c);
    }
  }
  // Beschriftung auf dunklem Streifen, bei Bedarf in mehreren Zeilen
  schild(g, t, x, y, farbe) {
    g.font = '600 15px Barlow'; g.textAlign = "left"; g.textBaseline = "middle";
    const z = [""]; for (const w of t.split(/\s+/)) { const v = (z.at(-1) + " " + w).trim(); if (g.measureText(v).width > 190 && z.at(-1)) z.push(w); else z[z.length - 1] = v; }
    const b = Math.max(...z.map(q => g.measureText(q).width)) + 16, h = z.length * 19 + 8;
    g.fillStyle = "#12151ceb"; g.beginPath(); g.roundRect(x - b / 2, y - h / 2, b, h, 6); g.fill();
    g.fillStyle = "#fff"; z.forEach((q, i) => g.fillText(q, x - b / 2 + 8, y - h / 2 + 14 + i * 19));
  }
  notiz(g, n) {
    const [x, y] = this.schirm(...n.ort);
    g.globalAlpha = n.ok ? .6 : 1;
    // Sprechblase, damit man sie nicht mit Markern verwechselt
    g.beginPath(); g.moveTo(x, y); g.lineTo(x - 9, y - 11); g.lineTo(x + 3, y - 11); g.closePath(); g.roundRect(x - 13, y - 36, 28, 26, 7);
    g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "#fff"; g.stroke(); g.fillStyle = "#171b24"; g.fill();
    g.font = "600 16px Barlow"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = "#fff"; g.fillText(n.nr, x + 1, y - 22);
    g.globalAlpha = 1;
  }
  // Zeiger und halbfertiger Strich der anderen im Team
  mitspieler(g, l) {
    if (l.form) this.form(g, l.form);
    if (!l.ort) return;
    const [x, y] = this.schirm(...l.ort);
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + 4, y + 18); g.lineTo(x + 8, y + 11); g.lineTo(x + 16, y + 10); g.closePath(); g.lineJoin = "round"; g.lineWidth = 4; g.strokeStyle = "#12151c"; g.stroke(); g.fillStyle = l.c; g.fill();
    // Rang steht auch hier vor dem Namen
    const rang = RAENGE[l.rang]; g.font = "600 13px Barlow"; g.textAlign = "left"; g.textBaseline = "middle";
    const rb = rang ? g.measureText(rang[0]).width + 12 : 0, b = g.measureText(l.n).width + 14;
    g.beginPath(); g.roundRect(x + 13, y + 13, rb + b, 21, 6); g.fillStyle = l.c; g.fill();
    if (rang) { g.beginPath(); g.roundRect(x + 15, y + 15, rb, 17, 4); g.fillStyle = "#171b24"; g.fill(); g.fillStyle = rang[2]; g.fillText(rang[0], x + 21, y + 24); }
    g.fillStyle = "#12151c"; g.fillText(l.n, x + 20 + rb, y + 24);
  }
  // Oberstes sichtbares Objekt unter dem Finger
  treffer(x, y, tol) {
    let best = null, bd = Math.max(tol, this.radius() + 3);
    for (const k of this.an) for (const o of this.d.layers[k] || []) {
      const [a, b] = this.schirm(o[0], o[1]), d = Math.hypot(a - x, b - y);
      if (d < bd) { bd = d; best = { k, o }; }
    }
    return best;
  }
  formBei(x, y, tol = 14) {
    const seg = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy); };
    for (let i = this.formen.length - 1; i >= 0; i--) {
      const f = this.formen[i], p = this.punkte(f).map(q => this.schirm(...q));
      let d;
      if (f.t === "marker") d = Math.hypot(p[0][0] - x, p[0][1] - 24 - y) - 16;
      else if (f.t === "objekt") d = Math.hypot(p[0][0] - x, p[0][1] - y) - 16;
      else if (f.t === "text") d = Math.max(Math.abs(p[0][0] - x) - f.x.length * 5, Math.abs(p[0][1] - y) - 10);
      else if (f.t === "kreis") d = Math.abs(Math.hypot(p[0][0] - x, p[0][1] - y) - Math.hypot(p[1][0] - p[0][0], p[1][1] - p[0][1]));
      else d = Math.min(...p.slice(1).map((q, j) => seg(p[j], q)));
      if (d < tol) return f;
    }
    return null;
  }
  notizBei(x, y, tol = 12) { return this.notizen.find(n => { const [a, b] = this.schirm(...n.ort); return Math.abs(a - x) < 14 + tol / 2 && Math.abs(b - 22 - y) < 16 + tol / 2; }); }
  // Ganze Karte als eigenes Bild, unabhängig vom aktuellen Ausschnitt
  png(kante = 2400) {
    const c = document.createElement("canvas"); c.width = c.height = kante;
    const alt = this.sicht, spot = this.spot, live = this.live; this.spot = null; this.live = [];
    const logisch = 1200, [bx, by, bw, bh] = this.d.box, s = logisch / Math.max(bw, bh) / 1.04;
    this.sicht = { s, x: logisch / 2 - (bx + bw / 2) * s, y: logisch / 2 - (by + bh / 2) * s };
    this.male(c.getContext("2d"), logisch, logisch, kante / logisch);
    this.sicht = alt; this.spot = spot; this.live = live;
    return new Promise(r => c.toBlob(r, "image/png"));
  }
}
