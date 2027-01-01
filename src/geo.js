// Geometrie des Rippen-Generators. Alle Maße in mm, z = Höhe, x = Abstand zur Lampenachse.
import Module from './vendor/manifold.js';
import wasm64 from './vendor/manifold-wasm.js';

let M, CS;
export async function init() {
  const wasmBinary = Uint8Array.from(atob(wasm64), c => c.charCodeAt(0));
  M = await Module({ wasmBinary });
  M.setup();
  CS = M.CrossSection;
}

// Feste Schnittstelle zu Sockel und Ring
// ---------- Lampenarten: jede Art steht in einer eigenen Datei unter lampen/ und meldet sich hier an ----------
export const ARTEN = [];
export const registriere = a => { ARTEN.push(a); };
export const art = s => ARTEN.find(a => a.id === s.typ) || ARTEN[0];
export const deck = s => art(s).deck(s);                   // Höhe der Sockeloberkante, Bezug für Ring und Form
export const innen = s => art(s).innen;                    // Innenkante, ab der die Form gezeichnet wird
const klemm = (x, a, b) => Math.min(b, Math.max(a, x));
// Maße der Halter: o = oben (Ring oder Platte), u = unten (Sockeldeck oder Ring). ra Außenradius, ri Öffnung, d Dicke, z Mitte
export function halter(s) {
  const o = { ra: s.oD / 2, d: s.oH, z: deck(s) + s.hoehe + s.oL }, u = haengt(s) ? { ra: s.uD / 2, d: s.uH, z: deck(s) - 2.5 + s.uL } : { ra: s.uD / 2, d: s.uH, z: deck(s) - s.uH / 2 };
  o.ri = klemm(s.oI / 2, 15, o.ra - 2 * s.steck - 1); u.ri = klemm(s.uI / 2, 15, u.ra - 2 * s.steck - 1);
  o.form = s.oForm; u.form = s.uForm;
  for (const h of [o, u]) { h.x = h.ra - 2 * s.steck; h.nut = h.ra - s.steck; h.hub = h.ra + 6; h.m3 = h.ra - 1.5 * s.steck; }   // Innenkante, Schlitzgrund, Außenkante, Schraube. Rippe und Platte greifen je um die Stecktiefe ineinander
  // Lippen über und unter der Platte: so hoch wie die Rippe dort breit ist, mindestens der Mindeststeg. Nur M3 braucht einen höheren Block.
  const v = verbindung(s), m3 = v === 'm3', lippe = h => Math.max(s.lippe, v === 'stift' ? 5 : 2, (s.band - h.d) / 2), lo = lippe(o), lu = lippe(u);
  o.auf = m3 ? klemm(lo, 7, 12) : lo; o.ab = m3 ? Math.max(16, lo) : lo; u.auf = m3 ? klemm(lu, 9, 12) : lu; u.ab = m3 ? Math.max(16, lu) : lu;      // auf: Seite, von der Schraube oder Stift kommt
  for (const h of [o, u]) h.steg = Math.min(h.auf, h.ab); u.frei = Math.max(12, u.auf + 1.5);                // so tief müssen die Schlitze unter das Deck reichen
  o.v = o.z - o.d / 2 - o.ab; o.b = o.z + o.d / 2 + o.auf; u.v = u.z - u.d / 2 - u.auf; u.b = u.z + u.d / 2 + u.ab;     // Block von..bis
  return { o, u, dr: u.ra - 74 };                                                                        // dr: Sockel breiter/schmaler
}
export const birne = s => ({ ...art(s).birne, d: s.birneD, l: s.birneL });       // eingestelltes Leuchtmittel
export const ringMitte = s => halter(s).o.z;
// Verbindung Rippe und Platte: steck (nur Schlitze), klemm (Noppen im Schlitz), stift (Filament 1,75 mm), m3 (Schraube)
export const verbindung = s => haengt(s) ? s.vH : s.vT;
const BOHRUNG = { m3: { platte: 3.6, lippe: 3.4, kern: 2.6 }, stift: { platte: 2.1, lippe: 2.1, kern: 1.9 } };
const kernTiefe = (s, h) => verbindung(s) === 'm3' ? 10.3 : Math.min(h.ab - 1.2, 8);
export const schraube = h => [16, 20, 25, 30].find(l => l >= h.auf + h.d + 5.6) || 30;
export const stift = (s, h) => Math.floor(h.auf + h.d + kernTiefe(s, h));
export const haengt = s => art(s).haengt;                  // Platte mit Fassung oben statt Deck unten
export const gebohrt = s => verbindung(s) in BOHRUNG;     // Schraube oder Stift geht senkrecht durch Rippe und Platte
export const formHoehe = s => s.rahmen;                   // Rahmenhöhe, mittig zwischen den Haltern
export const formUnten = s => (2 * deck(s) - 2.5 + s.hoehe) / 2 + .95 - s.rahmen / 2;
export const zuMM = (s, [u, v]) => [innen(s) + u * s.breite, formUnten(s) + v * formHoehe(s)];
export const vonMM = (s, [x, z]) => [(x - innen(s)) / s.breite, (z - formUnten(s)) / formHoehe(s)];

// ---------- Speicher: WASM-Objekte müssen freigegeben werden ----------
let pool = [];
const t = o => (pool.push(o), o);
function raeumen(behalten = []) { for (const o of pool) if (!behalten.includes(o)) { try { o.delete(); } catch {} } pool = []; }

// ---------- Vorlagen: Punkte [u, v, ecke] ----------
const rad = Math.PI / 180;
export const VORLAGEN = [
  { id: 'tulpe', name: 'Tulpe' }, { id: 'kreis', name: 'Kreis' }, { id: 'rechteck', name: 'Rechteck' },
  { id: 'vieleck', name: 'Vieleck', a: ['Ecken', 3, 12, 6], b: ['Drehung', 0, 100, 0] },
  { id: 'raute', name: 'Raute' }, { id: 'tropfen', name: 'Tropfen' }, { id: 'blatt', name: 'Blatt' },
  { id: 'pilz', name: 'Pilz' }, { id: 'sanduhr', name: 'Sanduhr', b: ['Taille', 10, 80, 45] },
  { id: 'welle', name: 'Welle', a: ['Wellen', 2, 7, 3], b: ['Tiefe', 5, 60, 25] },
  { id: 'stern', name: 'Stern', a: ['Zacken', 4, 16, 9], b: ['Tiefe', 5, 50, 22] },
  { id: 'treppe', name: 'Treppe', a: ['Stufen', 2, 7, 4] }];
const rund = (n, f) => Array.from({ length: n }, (_, i) => f(i / n * 2 * Math.PI, i));
function normiert(p, links = -.12) {     // geschlossene Form auf u = links..1, v = 0..1 strecken
  const x = p.map(q => q[0]), y = p.map(q => q[1]), a = Math.min(...x), b = Math.max(...x), c = Math.min(...y), d = Math.max(...y);
  return p.map(q => [links + (q[0] - a) / (b - a) * (1 - links), (q[1] - c) / (d - c), q[2]]);
}
export function vorlage(id, a, b, bauch = 0) {
  let p, zu = true; const k = b / 100;
  if (id === 'tulpe') {
    zu = false; p = [];
    const s = [124, 286], u = w => [Math.cos(w * rad), Math.sin(w * rad)];
    const bg = [[190, 76, 93, 76, 2], [48, 0, 76, 13, 3], [150, 13, 13, -66, 5]];
    for (const [R, m, w0, w1, n] of bg) {
      const c = [s[0] - (R - 48) * u(m)[0], s[1] - (R - 48) * u(m)[1]];
      for (let i = p.length ? 1 : 0; i <= n; i++) { const q = u(w0 + (w1 - w0) * i / n); p.push([(c[0] + R * q[0] - 54) / 118, (c[1] + R * q[1] - 126) / 211.9, 0]); }
    }
  } else if (id === 'kreis') p = normiert(rund(12, w => [Math.cos(w), Math.sin(w), 0]));
  else if (id === 'rechteck') p = [[-.1, 1, 1], [1, 1, 1], [1, 0, 1], [-.1, 0, 1]];
  else if (id === 'vieleck') p = normiert(rund(a, w => { w += k * 2 * Math.PI / a + (a % 2 ? 0 : Math.PI / a); return [Math.cos(w), Math.sin(w), 1]; }));
  else if (id === 'raute') p = [[-.12, .5, 1], [.44, 1, 1], [1, .5, 1], [.44, 0, 1]];
  else if (id === 'tropfen') { zu = false; p = [[.22, 1, 1], [.36, .84, 0], [.68, .6, 0], [.97, .36, 0], [.94, .14, 0], [.62, .01, 0], [.24, 0, 0]]; }
  else if (id === 'blatt') { zu = false; p = [[.2, .9, 0], [.6, .92, 0], [1, 1, 1], [.93, .7, 0], [.74, .4, 0], [.46, .12, 0], [.24, 0, 0]]; }
  else if (id === 'pilz') { zu = false; p = [[.22, 1, 0], [.6, .95, 0], [.9, .78, 0], [1, .5, 1], [.62, .44, 0], [.44, .26, 0], [.36, 0, 1]]; }
  else if (id === 'sanduhr') { zu = false; p = [[.22, 1, 1], [1, 1, 1], [1 - k * .55, .72, 0], [1 - k, .5, 0], [1 - k * .55, .28, 0], [1, 0, 1], [.22, 0, 1]]; }
  else if (id === 'welle') {
    zu = false; p = [[.22, 1, 1]]; const n = a * 4;
    for (let i = 0; i <= n; i++) { const v = i / n; p.push([1 - k * (1 - Math.cos(2 * Math.PI * a * v + Math.PI)) / 2, 1 - v, i % n ? 0 : 1]); }
    p.push([.22, 0, 1]);
  } else if (id === 'stern') p = normiert(rund(a * 2, (w, i) => { const r = i % 2 ? 1 - k : 1; return [r * Math.cos(w), r * Math.sin(w), 1]; }));
  else if (id === 'treppe') {
    zu = false; p = [];
    for (let i = 0; i < a; i++) { const u = .42 + .58 * (i + 1) / a; p.push([u, 1 - i / a, 1], [u, 1 - (i + 1) / a, 1]); }
  }
  if (bauch) p = p.map(([u, v, e]) => [u, v + bauch / 100 * 1.0 * v * (1 - v), e]);
  return { punkte: p, zu };
}

// ---------- Kurve durch die Punkte (zentripetale Catmull-Rom, an Ecken gebrochen) ----------
function bogen(P, geschlossen, aus) {
  const n = P.length;
  if (n === 2 && !geschlossen) { aus.push(P[0]); return; }
  const g = i => geschlossen ? P[(i + n) % n] : i < 0 ? [2 * P[0][0] - P[1][0], 2 * P[0][1] - P[1][1]] : i >= n ? [2 * P[n - 1][0] - P[n - 2][0], 2 * P[n - 1][1] - P[n - 2][1]] : P[i];
  const L = (a, b, x, y, s) => { const f = (s - x) / (y - x || 1e-9); return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f]; };
  for (let i = 0; i < (geschlossen ? n : n - 1); i++) {
    const p = [g(i - 1), g(i), g(i + 1), g(i + 2)], k = [0];
    for (let j = 1; j < 4; j++) k.push(k[j - 1] + Math.max(1e-3, Math.sqrt(Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]))));
    const m = Math.max(3, Math.min(24, Math.ceil(Math.hypot(p[2][0] - p[1][0], p[2][1] - p[1][1]) / 2.5)));
    for (let j = 0; j < m; j++) {
      const s = k[1] + (k[2] - k[1]) * j / m;
      const a1 = L(p[0], p[1], k[0], k[1], s), a2 = L(p[1], p[2], k[1], k[2], s), a3 = L(p[2], p[3], k[2], k[3], s);
      aus.push(L(L(a1, a2, k[0], k[2], s), L(a2, a3, k[1], k[3], s), k[1], k[2], s));
    }
  }
}
export function kurve(P, zu) {           // P in mm mit Eckmarke; liefert Linienzug
  const n = P.length, aus = [];
  if (zu) {
    const e = P.findIndex(q => q[2]);
    if (e < 0) { bogen(P, true, aus); return aus; }
    P = [...P.slice(e), ...P.slice(0, e), P[e]];
  }
  let a = 0;
  for (let i = 1; i < P.length; i++) if (P[i][2] || i === P.length - 1) { bogen(P.slice(a, i + 1), false, aus); a = i; }
  if (!zu) aus.push(P[n - 1]);
  return aus;
}
const flaeche = p => { let s = 0; for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1]; return s / 2; };
const rechteck = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
const poly = p => t(new CS([flaeche(p) < 0 ? [...p].reverse() : p], 'Positive'));

// ---------- Körper unter dem Deck ----------
// Ein Körper ist ein Außenprofil [[r, z], ...] von oben nach unten. Daraus folgen Freiraum der Rippe, Fadenprüfung und Zeichnung.
export const glatt = l => { const a = []; bogen(l, false, a); a.push(l[l.length - 1]); return a; };
export const radiusBei = (a, z) => {
  if (z >= a[0][1]) return a[0][0]; if (z <= a[a.length - 1][1]) return a[a.length - 1][0];
  for (let i = 1; i < a.length; i++) if (a[i][1] <= z) { const f = (a[i - 1][1] - z) / (a[i - 1][1] - a[i][1] || 1); return a[i - 1][0] + (a[i][0] - a[i - 1][0]) * f; }
};

// ---------- Gravierte Nummern ----------
export const rillenNr = (s, n, i) => s.nVon === 'unten' ? n - i : i + 1;      // Anzeigenummer der Rille mit Index i
// Was steht an Rille nr? Zahl (Rille 1 immer), Strich oder nichts. 0 schaltet ab.
export const marke = (nr, zahl, strich) => zahl && (nr === 1 || nr % zahl === 0) ? 'zahl' : strich && nr % strich === 0 ? 'strich' : '';
// Ziffern als Linienzüge in einem Feld 0,6 breit und 1 hoch
const ZIFFERN = [[[[.3, 0], [.1, .08], [0, .28], [0, .72], [.1, .92], [.3, 1], [.5, .92], [.6, .72], [.6, .28], [.5, .08], [.3, 0]]], [[[.08, .78], [.34, 1], [.34, 0]]], [[[.02, .78], [.12, .94], [.3, 1], [.5, .92], [.57, .74], [.5, .55], [0, 0], [.6, 0]]], [[[.02, .9], [.28, 1], [.5, .92], [.56, .75], [.48, .58], [.24, .53], [.5, .47], [.6, .27], [.5, .07], [.28, 0], [0, .1]]], [[[.44, 0], [.44, 1], [0, .3], [.6, .3]]], [[[.54, 1], [.1, 1], [.05, .55], [.3, .62], [.52, .53], [.6, .32], [.5, .09], [.27, 0], [0, .09]]], [[[.5, .98], [.22, .82], [.03, .5], [.02, .26], [.12, .06], [.3, 0], [.5, .07], [.6, .28], [.5, .5], [.3, .57], [.1, .48], [.02, .3]]], [[[0, 1], [.6, 1], [.22, 0]]], [[[.3, .54], [.1, .63], [.05, .8], [.13, .95], [.3, 1], [.47, .95], [.55, .8], [.5, .63], [.3, .54], [.08, .44], [0, .25], [.1, .06], [.3, 0], [.5, .06], [.6, .25], [.52, .44], [.3, .54]]], [[[.58, .7], [.5, .5], [.3, .43], [.1, .5], [0, .72], [.1, .93], [.3, 1], [.48, .94], [.58, .74], [.57, .5], [.38, .18], [.1, .02]]]];
export const strichbreite = (s, h = s.gH) => Math.max(.5, h * .14);
const tiefe = (s, d) => Math.min(s.gT, d / 4);
// Linienzüge aller Nummern, die auf den Steg unter den Rillen passen; unten = Ansicht von der Rückseite
function nummernStriche(s, K, netto) {
  const h = s.gH, b = strichbreite(s), oben = [], unten = [], belegt = [], ohne = new Set(); let weg = 0, zahl = 0;
  for (let i = 0; i < K.n; i++) {
    const nr = rillenNr(s, K.n, i); if (marke(nr, s.gJe, 0) !== 'zahl') continue; const z = String(nr), w = (z.length * .6 + (z.length - 1) * .24) * h, [nx, nz] = K.nrm[i], ab = s.rTief + .9 + (w + b) / 2, c = [K.p[i][0] - nx * ab, K.p[i][1] - nz * ab];
    const lage = (rx, ry, ux, uy) => (x, y) => [c[0] + rx * x + ux * y, c[1] + ry * x + uy * y], feld = lage(nx, nz, -nz, nx), m = .5, B = (w + b) / 2 + m, H = (h + b) / 2 + Math.min(m, .2), r = poly([feld(-B, -H), feld(B, -H), feld(B, H), feld(-B, H)]);
    if (t(r.intersect(netto)).area() < r.area() - .05 || belegt.slice(-3).some(x => t(x.r.intersect(r)).area() > .05)) { weg++; ohne.add(i); continue; } zahl++; belegt.push({ i, r });
    for (const [ziel, f] of [[oben, nx >= 0 ? [nx, nz] : [-nx, -nz]], [unten, nx <= 0 ? [nx, nz] : [-nx, -nz]]]) { const u = ziel === oben ? [-f[1], f[0]] : [f[1], -f[0]], q = lage(f[0], f[1], u[0], u[1]); [...z].forEach((d, j) => ZIFFERN[+d].forEach(l => ziel.push(l.map(([x, y]) => q((x + j * .84) * h - w / 2, (y - .5) * h))))); }
  }
  let eng = 0; if (s.gStr) for (let i = 0; i < K.n; i++) {          // Striche dazwischen, auch dort, wo eine Zahl keinen Platz hatte
    const nr = rillenNr(s, K.n, i), m = marke(nr, s.gJe, s.gStr); if (!m || (m === 'zahl' && !ohne.has(i))) continue; const [nx, nz] = K.nrm[i], a = s.rTief + .9 + b / 2, p = d => [K.p[i][0] - nx * d, K.p[i][1] - nz * d]; let ok = false;
    for (const L of [s.gSL, s.gSL * .6]) { const e = a + Math.max(.2, L - b), q = b / 2 + .3, A = p(a - b / 2), E = p(e + q), r = poly([[A[0] + nz * q, A[1] - nx * q], [E[0] + nz * q, E[1] - nx * q], [E[0] - nz * q, E[1] + nx * q], [A[0] - nz * q, A[1] + nx * q]]);
      if (t(r.intersect(netto)).area() < r.area() - .05 || belegt.some(x => Math.abs(x.i - i) < 6 && t(x.r.intersect(r)).area() > .05)) continue; for (const l of [oben, unten]) l.push([p(a), p(e)]); ok = true; zahl++; break; }
    if (!ok) eng++;
  }
  return { oben, unten, weg, zahl, eng };
}
const strichFlaeche = (l, b) => { const q = []; for (const z of l) for (let i = 1; i < z.length; i++) { const [a, c] = [z[i - 1], z[i]], d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = -(c[1] - a[1]) / d * .01, y = (c[0] - a[0]) / d * .01; q.push([[a[0] - x, a[1] - y], [c[0] - x, c[1] - y], [c[0] + x, c[1] + y], [a[0] + x, a[1] + y]]); } return t(t(t(new CS(q, 'NonZero')).offset(b / 2 - .01, 'Round', 2, 16)).simplify(.01)); };

// Rippennummern auf Platte, Ring und Sockeldeck: neben jedem Schlitz, an der ersten Stelle, an der sie ganz auf Material liegen
function rippenNummern(s, h, flaeche) {
  const H = s.gRH, b = strichbreite(s, H), striche = []; let weg = 0;
  for (let i = 0; i < s.anzahl; i++) {
    const t0 = String(i + 1), w = (t0.length * .6 + (t0.length - 1) * .24) * H, a = i * 2 * Math.PI / s.anzahl, c = Math.cos(a), si = Math.sin(a), halb = (s.dicke + s.spiel) / 2, m = .45; let ok = null;
    for (const [lang, hoch, quer] of [[w, H, false], [H, w, true]]) for (const seite of [1, -1]) for (const ab of [1.1, 2.5, 4.5]) for (let r = h.ra - 1 - (hoch + b) / 2; r > h.ra - 22 && !ok; r -= 1) {
      const y = seite * (halb + ab + (lang + b) / 2), L = (lang + b) / 2 + m, R = (hoch + b) / 2 + m, feld = poly([[r - R, y - L], [r + R, y - L], [r + R, y + L], [r - R, y + L]].map(([p, q]) => [p * c - q * si, p * si + q * c]));
      if (t(feld.intersect(flaeche)).area() > feld.area() - .03) ok = [r * c - y * si, r * si + y * c, quer];
    }
    if (!ok) { weg++; continue; } const [x, y, quer] = ok, u = quer ? [-si, c] : [-c, -si], f = [u[1], -u[0]];              // von außen lesbar, Fuß der Ziffer zeigt zum Rand
    [...t0].forEach((d, j) => ZIFFERN[+d].forEach(l => striche.push(l.map(([p, q]) => { const g = (p + j * .84) * H - w / 2, v = (q - .5) * H; return [x + f[0] * g + u[0] * v, y + f[1] * g + u[1] * v]; }))));
  }
  return { striche, weg };
}
// Scheibe der Dicke d mit eingravierten Nummern auf der Oberseite
function graviert(s, h, flaeche) {
  const n = s.gRing ? rippenNummern(s, h, flaeche) : { striche: [], weg: 0 }, d = tiefe(s, h.d); let k = t(flaeche.extrude(h.d)); if (n.striche.length) k = t(k.subtract(t(t(strichFlaeche(n.striche, strichbreite(s, s.gRH)).extrude(d + 1)).translate(0, 0, h.d - d)))); return { ...netz(k), nummern: n };
}
const deckFlaeche = (s, H, lu) => { const c = t(t(CS.circle(H.ra, 160)).subtract(t(CS.union([t(CS.circle(s.fassung / 2, 96)), ...schlitze(s, H)])))); return lu ? t(c.subtract(lu)) : c; };
export function deckNummern(s) { try { const H = halter(s).u; return s.gRing && !haengt(s) ? rippenNummern(s, H, deckFlaeche(s, H, lueftung(s, H, t(CS.circle(H.ra, 160))).flaeche)) : { striche: [], weg: 0 }; } finally { raeumen(); } }

// ---------- Rippe ----------
export function rippe(s) {
  const W = [], { o, u } = halter(s), A0 = art(s), D0 = deck(s), oben = o.b, unten = u.v;
  const linie = k => z => z <= u.b ? u[k] : z >= o.v ? o[k] : u[k] + (o[k] - u[k]) * (z - u.b) / (o.v - u.b);   // Kante zwischen den Haltern
  const xi = linie('x'), xh = linie('hub');
  const P = s.punkte.map(p => [...zuMM(s, p), p[2]]);
  let z = kurve(P, s.zu);
  if (!s.zu) z = [[innen(s) - 40, P[0][1]], ...z, [innen(s) - 40, P[P.length - 1][1]]];
  let form = t(new CS([z], 'NonZero'));
  if (s.ecken > 0) {
    const r = s.ecken, o = (c, d) => t(c.offset(d, 'Round', 2, 64));
    form = o(o(o(o(form, -r), r), r), -r);
  }
  // Freihalten: Lampeninneres, Sockel, Tischfläche
  form = t(form.subtract(poly([[-400, -500], [u.x, -500], [u.x, u.b], [o.x, o.v], [o.x, 900], [-400, 900]])));
  if (!haengt(s)) {
    const k = A0.koerper(s).filter(p => p[1] < D0 - s.uH - u.frei), e = k[k.length - 1];
    form = t(form.subtract(poly([[0, D0 - s.uH - u.frei], [u.ra + 3.6, D0 - s.uH - u.frei], ...k.map(p => [p[0] + 1.6, p[1]]), [e[0] + 1.6, e[1] - (A0.frei ? 0 : 20)], [0, e[1] - (A0.frei ? 0 : 20)]])));
    if (!A0.frei) form = t(form.subtract(poly(rechteck(-400, -500, 900, 2))));       // Tischfläche
  }
  if (gebohrt(s)) form = t(form.subtract(t(poly(rechteck(-400, oben, o.m3 + 4.5, 900)).add(poly(rechteck(-400, -500, u.m3 + 4.5, unten))))));   // Platz für den Schraubendreher
  const rumpf = (a, b) => [[a(unten), unten], [b(unten), unten], [b(u.b), u.b], [b(o.v), o.v], [b(oben), oben], [a(oben), oben], [a(o.v), o.v], [a(u.b), u.b]], hub = poly(rumpf(xi, xh));
  let voll = t(hub.add(form));
  const teile = voll.decompose().map(t);
  if (teile.length > 1) { W.push('lose'); voll = teile.reduce((a, b) => (t(b.intersect(hub)).area() > t(a.intersect(hub)).area() ? b : a)); }
  voll = t(voll.simplify(.02));

  // Kerbenweg: längstes Stück der Außenkontur jenseits des Startradius, von oben nach unten
  const kontur = voll.toPolygons().reduce((a, b) => Math.abs(flaeche(b)) > Math.abs(flaeche(a)) ? b : a);
  const C = flaeche(kontur) > 0 ? [...kontur].reverse() : kontur;
  let bester = null, frei = null;
  for (let xs = .5; xs <= 60; xs += 3) {
    const k = kerben(s, C, xs, xh); if (!k) break;
    k.stoss = kollision(s, k);
    if (!bester || k.stoss < bester.stoss) bester = k;
    if (!k.stoss) { frei = k; break; }
  }
  const K = frei || bester || { n: 0, p: [], nrm: [], xs: 0, teilung: 0, stoss: 0, schlupf: [], laenge: 0, minR: 99, faden: [] };

  // Fenster, Aussparung am Spant, Steckschlitze, Kerben
  let netto = voll;
  const minus = [];
  minus.push(poly([[u.x - 9, u.b - 8], [u.x, u.b - 8], [u.x + 8, u.b], [o.x + 8, o.v], [o.x, o.v + 8], [o.x - 9, o.v + 8]]));
  if (s.fenster) {
    let f;
    if (s.strebe) f = t(t(voll.offset(-s.band, 'Round', 2, 48)).intersect(poly([[xi(0) + 24, 0], [900, 0], [900, 900], [xi(900) + 24, 900], [o.x + 24, o.v], [u.x + 24, u.b]])));
    else {                                                        // offene Rippe: Bogen von Halter zu Halter, innen frei
      f = t(t(t(voll.add(poly(rumpf(() => -300, xh)))).offset(-s.band, 'Round', 2, 48)).intersect(poly(rechteck(-100, 0, 900, 900))));
      // Halterblöcke stehen lassen, bis sie sicher am Bogen hängen (auch wenn ein Ring gegenüber der Form versetzt ist)
      const fo = formUnten(s) + formHoehe(s) - s.band, fu = formUnten(s) + s.band;
      f = t(f.subtract(t(poly(rechteck(-400, -500, u.hub - 6, Math.max(u.b, Math.min(fu, o.v - 20)))).add(poly(rechteck(-400, Math.min(o.v, Math.max(fo, u.b + 20)), o.hub - 6, 900))))));
    }
    f = t(t(f.offset(-1.8, 'Round', 2, 24)).offset(1.8, 'Round', 2, 24));
    if (!f.isEmpty()) minus.push(f);
  }
  // Aufnahmen an den Haltern weich ausformen: Ecken runden, Übergänge zum Bogen auskehlen
  {
    const A = t(netto.subtract(t(CS.union(minus)))), off = (c, d) => t(c.offset(d, 'Round', 2, 64)), ganz = c => c.decompose().map(t).filter(x => x.area() > 12).length < 2;
    const zone = b => { const z = rumpf(() => -50, k => xh(k) + b); z[0][1] = z[1][1] = -500; z[4][1] = z[5][1] = 900; return poly(z); };
    const z0 = zone(0), z1 = zone(26); let B = A;
    // Kehlen nur dort füllen, wo sie ganz im Bereich der Aufnahme liegen
    const kehlen = t(t(off(off(A, 9), -9).intersect(voll)).subtract(A)).decompose().map(t).filter(k => k.area() > .05 && t(k.subtract(z1)).area() < .01);
    const C1 = kehlen.length ? t(A.add(t(CS.union(kehlen.map(k => off(k, .02)))))) : A;
    const soll = t(C1.intersect(z0)).area();                         // schmale Blöcke nur so weit runden, dass die Aufnahme stehen bleibt
    for (const R of [7, 5, 3, 2]) { if (2 * R > Math.min(oben - o.v, u.b - unten) - .5) continue; const D = t(t(C1.subtract(z0)).add(t(off(off(C1, -R), R).intersect(off(z0, .01))))); if (ganz(D) && t(D.intersect(z0)).area() > soll * .85) { B = D; break; } }
    if (gebohrt(s)) B = t(B.subtract(t(poly(rechteck(-400, oben, o.m3 + 4, 900)).add(poly(rechteck(-400, -500, u.m3 + 4, unten))))));
    B = t(B.simplify(.03));
    netto = B; minus.length = 0;
  }
  for (const h of [u, o]) minus.push(poly(rechteck(h.x - 10, h.z - (h.d + s.spiel) / 2, h.nut, h.z + (h.d + s.spiel) / 2)));
  const { profil, kt } = rillenProfil(s), kb = s.kordel + s.kBreit, rillen = [], schnitt = [...profil, ...profil.slice(0, -1).reverse().map(([a, b]) => [a, -b])];
  K.p.forEach((q, i) => { const [nx, nz] = K.nrm[i]; rillen.push(poly(schnitt.map(([a, b]) => [q[0] - nx * a - nz * b, q[1] - nz * a + nx * b]))); }); minus.push(...rillen);
  netto = t(netto.subtract(t(CS.union(minus))));
  if (verbindung(s) === 'klemm') {                                    // Noppen an beiden Schlitzflanken, zusammen 0,2 mm Übermaß
    const p = s.spiel / 2 + .1, n = []; for (const h of [u, o]) for (const x of [h.m3 - .2 * s.steck, h.m3 + .22 * s.steck]) for (const v of [-1, 1]) n.push(t(t(CS.circle(.9, 24)).translate(x, h.z + v * ((h.d + s.spiel) / 2 + .9 - p))));
    netto = t(netto.add(t(CS.union(n))));
  }
  const st = netto.decompose().map(t);
  if (st.length > 1) netto = st.reduce((a, b) => b.area() > a.area() ? b : a);
  if (st.filter(x => x.area() > 12).length > 1) W.push('zerteilt');
  netto = t(netto.simplify(.01));
  const polys = netto.toPolygons().map(p => p.map(q => [q[0], q[1]])), A = netto.area(), umriss = C.map(q => [q[0], q[1]]);
  // Für die Festigkeit: Die Zähne zwischen den Rillen tragen nicht mit, es zählt nur der durchgehende Querschnitt darunter
  let trag = polys; if (rillen.length > 1) { const g = Math.min((K.teilung - kb) / 2 + .2, kt), R = t(t(t(CS.union(rillen)).offset(g, 'Miter', 2, 16)).offset(-g, 'Miter', 2, 16)), x = t(netto.subtract(R)).decompose().map(t); if (x.length) trag = x.reduce((a, b) => b.area() > a.area() ? b : a).toPolygons().map(p => p.map(q => [q[0], q[1]])); }
  let flach = t(netto.extrude(s.dicke));
  if (gebohrt(s) && s.dicke >= BOHRUNG[verbindung(s)].lippe + .8) {                            // oben von oben, unten von unten: Durchgang in der Lippe, Kernloch dahinter
    const q = BOHRUNG[verbindung(s)], to = kernTiefe(s, o), tu = kernTiefe(s, u);
    const loch = (x, y0, y1, d) => t(t(t(M.Manifold.cylinder(y1 - y0, d / 2, d / 2, 24)).rotate(-90, 0, 0)).translate(x, y0, s.dicke / 2));
    flach = t(flach.subtract(t(M.Manifold.union([loch(o.m3, o.z, oben + 1, q.lippe), loch(o.m3, o.z - o.d / 2 - to, o.z, q.kern), loch(u.m3, unten - 1, u.z, q.lippe), loch(u.m3, u.z, u.z + u.d / 2 + tu, q.kern)]))));
  }
  let nummern = null;
  if (s.gAn && K.n) {
    nummern = nummernStriche(s, K, netto); const b = strichbreite(s), d = tiefe(s, s.dicke), weg = [];
    if (nummern.oben.length) { weg.push(t(t(strichFlaeche(nummern.oben, b).extrude(d + 1)).translate(0, 0, s.dicke - d))); if (s.gSeite === 'beide') weg.push(t(t(strichFlaeche(nummern.unten, b).extrude(d + 1)).translate(0, 0, -1))); flach = t(flach.subtract(t(M.Manifold.union(weg)))); }
  }
  const mesh = netz(flach);
  const cz = schwerpunkt(polys);
  raeumen();
  return { polys, trag, nummern, umriss, mesh, flaeche: A, sz: cz, K, W };
}
const schwerpunkt = ps => { let A = 0, Z = 0; for (const p of ps) for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const c = p[j][0] * p[i][1] - p[i][0] * p[j][1]; A += c / 2; Z += (p[j][1] + p[i][1]) * c / 6; } return Z / A; };

// Querschnitt einer Rille als halbes Profil [Tiefe, halbe Breite] von außen bis zum Grund. lage: Tiefe der Kordelmitte, eng: engste Stelle
export function rillenProfil(s) {
  const r = (s.kordel + s.kBreit) / 2, kt = Math.max(s.rTief, r + .05), rn = klemm(s.kordel * (1 - s.zwick / 100) / 2, .2, r), h = Math.min(s.hals, kt - r), p = []; let lage = kt - s.kordel / 2, eng = r, grund = r;
  if (s.rForm === 'engpass' && h > .15) { p.push([-2.2, r]); for (let i = 0; i <= 10; i++) p.push([h * i / 10, rn + (r - rn) * (i / 5 - 1) ** 2]); eng = rn; }       // runde Nasen an beiden Flanken
  else if (s.rForm === 'klemm') { p.push([-2.2, r]); const e = Math.min(1, kt - rn); for (let i = 0; i <= 6; i++) p.push([e * i / 6, rn + (r - rn) * (1 - i / 6) ** 2]); eng = grund = rn; }      // Einlauf, dann durchgehend eng
  else if (s.rForm === 'keil') { p.push([-2.2, r], [0, r]); eng = grund = rn; if (r - rn > .01) lage = Math.min(lage, Math.max(0, (kt - rn) * (r - s.kordel * .46) / (r - rn))); }                       // liegt dort, wo die Flanken greifen
  else p.push([-2.2, r]);
  for (let j = 0; j <= 6; j++) { const w = Math.PI / 2 * j / 6; p.push([kt - grund + grund * Math.sin(w), j === 6 ? 0 : grund * Math.cos(w)]); }
  return { profil: p, kt, lage, eng: 2 * eng, hals: h };
}
function kerben(s, C, xs, xh) {
  // zusammenhängende Läufe außerhalb der Halterlinie, um xs abgerückt
  const f = q => q[0] - xh(q[1]) - xs;
  const n = C.length; let st = C.findIndex(q => f(q) < 0); if (st < 0) return null;
  let lauf = null, best = null, bl = 0; const ende = () => { if (lauf) { let l = 0; for (let i = 1; i < lauf.length; i++) l += Math.hypot(lauf[i][0] - lauf[i - 1][0], lauf[i][1] - lauf[i - 1][1]); if (l > bl) { bl = l; best = lauf; } lauf = null; } };
  for (let i = 1; i <= n; i++) {
    const a = C[(st + i - 1) % n], b = C[(st + i) % n], ai = f(a) >= 0, bi = f(b) >= 0;
    const x = () => { const g = f(a) / (f(a) - f(b)); return [a[0] + (b[0] - a[0]) * g, a[1] + (b[1] - a[1]) * g]; };
    if (!ai && bi) lauf = [x(), [b[0], b[1]]]; else if (ai && bi) lauf?.push([b[0], b[1]]); else if (ai && !bi) { lauf?.push(x()); ende(); }
  }
  ende(); if (!best || bl < 40) return null;
  const S = [0]; for (let i = 1; i < best.length; i++) S.push(S[i - 1] + Math.hypot(best[i][0] - best[i - 1][0], best[i][1] - best[i - 1][1]));
  const an = d => { d = Math.max(0, Math.min(bl, d)); let i = 1; while (i < S.length - 1 && S[i] < d) i++; const f = (d - S[i - 1]) / (S[i] - S[i - 1] || 1); return [best[i - 1][0] + (best[i][0] - best[i - 1][0]) * f, best[i - 1][1] + (best[i][1] - best[i - 1][1]) * f]; };
  const rand = s.kRand, min = s.kordel + s.kBreit + 1.2, N = Math.max(2, Math.min(s.kerben, Math.floor((bl - 2 * rand) / min) + 1)), g = (bl - 2 * rand) / (N - 1), p = [], nrm = [];
  for (let i = 0; i < N; i++) {
    const d = rand + i * g, a = an(d - 1.2), b = an(d + 1.2), l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    p.push(an(d)); nrm.push([-(b[1] - a[1]) / l, (b[0] - a[0]) / l]);
  }
  const tief = rillenProfil(s).lage;                                                                 // Lage der Kordelmitte
  const F = p.map((q, i) => [q[0] - nrm[i][0] * tief, q[1] - nrm[i][1] * tief]);
  const k = { n: N, p, nrm, xs, teilung: g, F };
  k.nach = i => s.muster === 'kreuz' ? N - 1 - i : s.muster === 'parallel' ? i : (i + Math.round(s.versatz / 100 * N)) % N;
  k.von = i => s.muster === 'kreuz' ? N - 1 - i : s.muster === 'parallel' ? i : (i - Math.round(s.versatz / 100 * N) % N + N) % N;
  const al = 2 * Math.PI / s.anzahl, c = Math.cos(al), si = Math.sin(al);
  k.schlupf = F.map((a, i) => {                                   // zieht der Faden aus der Kerbe?
    let fx = 0, fz = 0;
    for (const j of [k.nach(i), k.von(i)]) { const b = F[j], d = [b[0] * c - a[0], b[0] * si, b[1] - a[1]], l = Math.hypot(...d); fx += d[0] / l; fz += d[2] / l; }
    const l = Math.hypot(fx, fz) || 1; return (fx * nrm[i][0] + fz * nrm[i][1]) / l > .25;
  });
  k.laenge = 0; for (let i = 0; i < N; i++) { const [a, b] = feld(s, k, i); k.laenge += Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) + s.dicke + 1; }
  k.laenge *= s.anzahl / 1000;
  return k;
}
// Reihenfolge beim Wickeln: Liste aller Fadenstücke, jeweils von einer Rippe zur nächsten.
// Eine Kordel läuft, bis sie an Rippe 1 wieder in ihrer Startkerbe ankommt, und rückt dann eine Kerbe weiter.
export function wickelfolge(s, k) {
  const N = k.n, n = s.anzahl, schritte = [], fertig = new Uint8Array(N); let runde = 0;
  const zwei = s.muster === 'kreuz' && n % 2 === 0, starts = [];
  if (zwei) for (let i = 0; i < N / 2; i++) { starts.push([i, 0]); if (N - 1 - i > i) starts.push([N - 1 - i, 1]); }     // Kordel A von oben, B von unten, abwechselnd zur Mitte
  else for (let i = 0; i < N; i++) starts.push([i, 0]);
  for (const [st, kordel] of starts) {
    if (fertig[st]) continue; let q = st;
    do { fertig[q] = 1; runde++; for (let r = 0; r < n; r++) { const z = k.nach(q); schritte.push({ rippe: r, von: q, nach: z, ziel: (r + 1) % n, runde, kordel, start: r === 0 && q === st }); q = z; } } while (q !== st && !fertig[q]);
  }
  const L = Array.from({ length: N }, (_, i) => { const [a, b] = feld(s, k, i); return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) + s.dicke + 1; }), je = [0, 0];
  let g = 0; for (const x of schritte) { je[x.kordel] += L[x.von] / 1000; x.meter = je[x.kordel]; x.stueck = L[x.von] / 1000; g += L[x.von] / 1000; x.gesamt = g; }
  return { schritte, runden: runde, kordeln: zwei && N > 1 ? 2 : 1, je };
}
export function feld(s, k, i) {          // Fadenstück von Rippe 0 zu Rippe 1, Weltkoordinaten
  const w = 2 * Math.PI / s.anzahl, a = k.F[i], b = k.F[k.nach(i)], h = s.dicke / 2 + .4;
  return [[a[0], h, a[1]], [b[0] * Math.cos(w) + h * Math.sin(w), b[0] * Math.sin(w) - h * Math.cos(w), b[1]]];
}
export function fadenlast(s, k) {         // Kraft je Kerbe bei 1 N Fadenzug: [x, z, Fx, Fz]
  const w = 2 * Math.PI / s.anzahl, c = Math.cos(w), si = Math.sin(w);
  return k.F.map((a, i) => { let x = 0, z = 0; for (const j of [k.nach(i), k.von(i)]) { const b = k.F[j], d = [b[0] * c - a[0], b[0] * si, b[1] - a[1]], l = Math.hypot(...d); x += d[0] / l; z += d[2] / l; } return [a[0], a[1], x, z]; });
}
function kollision(s, k) {
  let n = 0; const { o, u } = halter(s), rm = o.z, D0 = deck(s), lb = s.birneL, koerper = haengt(s) ? null : art(s).koerper(s); k.minR = 999;
  for (let i = 0; i < k.n; i++) {
    const [a, b] = feld(s, k, i); let hit = false;
    for (let j = 0; j <= 60; j++) {
      const f = j / 60, r = Math.hypot(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f), z = a[2] + (b[2] - a[2]) * f;
      if (haengt(s) ? z > rm - lb && z < rm : z > D0 && z < D0 + lb) k.minR = Math.min(k.minR, r);
      if ((Math.abs(z - rm) < o.d / 2 + 1.1 && r < o.ra + 1.2) || (haengt(s) ? Math.abs(z - u.z) < u.d / 2 + 1.1 && r < u.ra + 1.2 : z < D0 + 1.5 && z > koerper[koerper.length - 1][1] - 2 && r < radiusBei(koerper, z) + 1.2)) hit = true;
    }
    if (hit) n++;
  }
  return n;
}
function netz(m) {
  if (m.status && m.status() !== 'NoError' && m.status()?.value) throw Error('Netzfehler');
  const g = m.getMesh(), v = new Float32Array(g.numVert * 3);
  for (let i = 0; i < g.numVert; i++) for (let j = 0; j < 3; j++) v[i * 3 + j] = g.vertProperties[i * g.numProp + j];
  return { v, i: new Uint32Array(g.triVerts), vol: m.volume(), haut: m.surfaceArea() };
}

// ---------- Halter ----------
const drehen = (o, w) => t(o.rotate(0, 0, w * 180 / Math.PI));
function scheibe2d(s, h, kern) {        // Außenkontur: rund, mit Ecken an den Rippen oder als Stern mit Armen
  if (h.form !== 'eckig' && h.form !== 'stern') return t(CS.circle(h.ra, 160));
  const w = Math.PI * 2 / s.anzahl, b = (s.dicke + s.spiel) / 2 + 5, p = [], arm = [];
  for (let i = 0; i < s.anzahl; i++) { const e = [-b, b].map(y => [h.ra * Math.cos(i * w) - y * Math.sin(i * w), h.ra * Math.sin(i * w) + y * Math.cos(i * w)]); p.push(...e); arm.push(t(CS.hull([[[-b * Math.sin(i * w), b * Math.cos(i * w)], [b * Math.sin(i * w), -b * Math.cos(i * w)], ...e]]))); }
  const k = t(CS.circle(kern, 160)); if (h.form === 'eckig') return t(t(CS.hull([p])).add(k));
  const off = (c, d) => t(c.offset(d, 'Round', 2, 64)), roh = t(k.add(t(CS.union(arm)))); return t(t(off(off(roh, 8), -8).add(roh)).simplify(.02));
}
// ---------- Lüftungsbild ----------
export const LOCHFORMEN = [['lang', 'Langloch'], ['rund', 'Rund'], ['keil', 'Keil'], ['tropfen', 'Tropfen'], ['bogen', 'Bogen'], ['rechteck', 'Rechteck'], ['raute', 'Raute'], ['sechseck', 'Sechseck'], ['keine', 'Keine']];
export function winkel(s, rm) {          // Mittenwinkel aller Löcher einer Reihe in Grad
  const pk = Math.round(s.lPaket), da = s.lEinheit === 'mm' ? s.lPmm / rm * 180 / Math.PI : s.lPgrad, g = []; let schritt;
  if (s.lTeilung === 'feld') { const f = 360 / s.anzahl, m = Math.round(s.lProFeld); schritt = s.lGrad; for (let i = 0; i < s.anzahl; i++) for (let j = 0; j < m; j++) g.push((i + .5) * f + (j - (m - 1) / 2) * s.lGrad); }
  else { schritt = s.lTeilung === 'grad' ? s.lGrad : 360 / Math.round(s.lAnzahl); const n = Math.min(Math.round(s.lAnzahl), Math.floor(360 / schritt + 1e-6)); for (let i = 0; i < n; i++) g.push(i * schritt); }
  return { w: g.flatMap(a => Array.from({ length: pk }, (_, j) => a + s.lDreh + (j - (pk - 1) / 2) * da)), schritt, da, gruppen: g.length };
}
// Stege fest: verteilt in einem Block (Rippenfeld oder Teilung) m Pakete zu p Löchern, sodass jeder Steg sein Maß behält.
// Liefert je Loch [Mitte, Steglinie links, halber Steg links, Steglinie rechts, halber Steg rechts] in rad und die Lochbreite bei Radius r
function stegteilung(block, m, p, r, E, U, P) {
  const n = m * p, B = (block * r - E - (m - 1) * U - m * (p - 1) * P) / n, l = []; if (B < 1.5) return { B, l };
  let x = E / 2, li = 0, hl = E / 2;
  for (let i = 0; i < n; i++) { const g = i === n - 1 ? E : (i + 1) % p ? P : U, re = i === n - 1 ? block : (x + B + g / 2) / r; l.push([(x + B / 2) / r, li, hl, re, g / 2]); li = re; hl = g / 2; x += B + g; }
  return { B, l };
}
function lueftung(s, h, aussen) {        // liefert Lochfläche und Angaben dazu
  const r0 = s.fassung / 2 + s.lInnen, r1 = h.ra - s.lAussen, R = Math.round(s.lReihen), fest_ = s.lMass === 'steg', rs = fest_ && s.lGleich ? s.lStegU : s.lSteg, L = (r1 - r0 - (R - 1) * rs) / R, info = { zahl: 0, beschnitten: 0, platz: L };
  if (s.lForm === 'keine' || L < 1.5) return { flaeche: null, info };
  const off = (c, d) => t(c.offset(d, 'Round', 2, 32)), alle = [];
  for (let k = 0; k < R; k++) {
    const a = r0 + k * (L + rs), b = a + L, m = (a + b) / 2, kreis = (x, d) => t(t(CS.circle(d / 2, 40)).translate(x, 0));
    const loch = B => { let c;
    if (s.lForm === 'rund') c = kreis(m, Math.min(B, L));
    else if (s.lForm === 'sechseck') { const d = Math.min(B, L) / 2; c = poly(rund(6, w => [m + d * Math.cos(w), d * Math.sin(w)])); }
    else if (s.lForm === 'lang') { const d = Math.min(B, L); c = B > L ? t(CS.hull([t(kreis(m, d).translate(0, (B - d) / 2)), t(kreis(m, d).translate(0, (d - B) / 2))])) : t(CS.hull([kreis(a + d / 2, d), kreis(b - d / 2, d)])); }
    else if (s.lForm === 'tropfen') { const d = Math.min(B, L * .9), e = Math.max(1.2, d * .25); c = t(CS.hull([kreis(a + e / 2, e), kreis(b - d / 2, d)])); }
    else if (s.lForm === 'raute') c = poly([[a, 0], [m, -B / 2], [b, 0], [m, B / 2]]);
    else if (s.lForm === 'rechteck') c = poly(rechteck(a, -B / 2, b, B / 2));
    else { const p = [], q = [], w = s.lForm === 'bogen' ? B / m : B / b; for (let i = 0; i <= 16; i++) { const x = (i / 16 - .5) * w; p.push([b * Math.cos(x), b * Math.sin(x)]); q.push([a * Math.cos(x), a * Math.sin(x)]); } c = poly([...p, ...q.reverse()]); }
    if (['raute', 'rechteck', 'keil', 'bogen', 'sechseck'].includes(s.lForm)) { const e = Math.min(1, L / 6, B / 6); c = off(off(c, -e), e); }
      return c; };
    if (fest_) {
      const feld = s.lTeilung === 'feld', p = Math.round(s.lPaket), U = s.lStegU, P = s.lGleich ? U : s.lStegP; let E = U, block, M = 1, start;
      if (feld) {
        block = 2 * Math.PI / s.anzahl; M = Math.round(s.lProFeld) + (s.lVersetzt && k % 2 ? 1 : 0); E = s.lGleich ? U : s.lStegR; start = Array.from({ length: s.anzahl }, (_, i) => i * block);
        const min = s.dicke + s.spiel + 7.4; if (b > (gebohrt(s) ? h.m3 - 5 : h.nut - 4) && E < min) { E = min; info.rippensteg = min; }      // sonst würden die Löcher an den Rippen schief gekürzt
      } else { const { schritt, gruppen } = winkel({ ...s, lPaket: 1 }, m); block = schritt * rad; start = Array.from({ length: gruppen }, (_, i) => (i * schritt + s.lDreh + (s.lVersetzt && k % 2 ? schritt / 2 : 0)) * rad - block / 2); }
      const sektor = s.lForm === 'bogen' || s.lForm === 'keil'; let q = stegteilung(block, M, p, m, E, U, P);
      if (!sektor) for (let i = 0; i < 12; i++) { const d = Math.min(q.B, L); q = stegteilung(block, M, p, s.lForm === 'rechteck' ? a : s.lForm === 'lang' ? (q.B > L ? m : a + d / 2) : s.lForm === 'tropfen' ? b - d / 2 : m, E, U, P); }
      info.breite = Math.min(info.breite ?? 999, q.B); if (q.B < 1.5) { info.eng = true; continue; }
      const teil = sektor ? null : loch(q.B);
      for (const [mitte, li, hl, re, hr] of q.l) {
        let c = teil, dreh = mitte;
        if (sektor) {
          const pt = (R, w) => [R * Math.cos(w), R * Math.sin(w)], bg = (R, i) => { const u = li + Math.asin(Math.min(1, hl / R)), v = re - Math.asin(Math.min(1, hr / R)); return pt(R, u + (v - u) * i / 20 - mitte); };
          c = poly([...Array.from({ length: 21 }, (_, i) => bg(b, i)), ...Array.from({ length: 21 }, (_, i) => bg(a, 20 - i))]); const e = Math.min(1, L / 6, q.B / 6); c = off(off(c, -e), e);
        }
        for (const x of start) alle.push(t(c.rotate((x + dreh) / rad)));
      }
      continue;
    }
    const c = loch(Math.min(s.lBreite, 2 * b * .9));
    const { w, schritt } = winkel(s, m), v = s.lVersetzt && k % 2 ? schritt / 2 : 0;
    for (const x of w) alle.push(t(c.rotate(x + v)));
  }
  // Freihalten: Außenrand, Fassung, Steckschlitze und Schrauben der Rippen
  if (!alle.length) return { flaeche: null, info };
  const fest = [t(CS.circle(s.fassung / 2 + Math.min(3, s.lInnen), 96))], b = (s.dicke + s.spiel) / 2 + 3.5;
  for (let i = 0; i < s.anzahl; i++) fest.push(t(poly(rechteck(gebohrt(s) ? h.m3 - 5 : h.nut - 4, -b, h.ra + 9, b)).rotate(i * 360 / s.anzahl)));
  const frei = t(off(aussen, -Math.max(haengt(s) ? 3 : 8, Math.min(s.lAussen, 8)) + .15).subtract(t(CS.union(fest))));
  const gut = []; for (const c of alle) { let d = t(c.intersect(frei)); const A = c.area(); if (d.area() < A - .05) { info.beschnitten++; d = off(off(d, -.7), .7); } if (d.area() > 3) { gut.push(d); info.zahl++; } }
  return { flaeche: gut.length ? t(t(CS.union(gut)).simplify(.01)) : null, info };
}
export function lochbild(s) {            // Draufsicht und Tragfähigkeit der Platte bzw. des Sockeldecks
  const H = halter(s), h = haengt(s) ? H.o : H.u, A = haengt(s) ? scheibe2d(s, h, h.nut - 1) : t(CS.circle(h.ra + 2, 160)), { flaeche, info } = lueftung(s, h, A);
  let c = t(A.subtract(t(CS.union([t(CS.circle(s.fassung / 2, 96)), ...schlitze(s, h)])))); if (flaeche) c = t(c.subtract(flaeche));
  const st = c.decompose().map(t).filter(x => x.area() > 1); info.zerfallen = st.length > 1;
  const auf = t(t(c.offset(-1.2, 'Round', 2, 24)).offset(1.21, 'Round', 2, 24)); info.duenn = t(c.subtract(auf)).decompose().map(t).filter(x => x.area() > 2.5).length;
  // Biegung zwischen Fassung und Rippen: ungünstigster Kreis, Hebel geteilt durch verbleibende Stegbreite
  info.k = 0; for (let r = s.fassung / 2 + 1; r < h.nut - 2; r += 2) { const b = t(c.intersect(t(t(CS.circle(r + .5, 120)).subtract(t(CS.circle(r - .5, 120)))))).area(); info.k = Math.max(info.k, (h.nut - r) / Math.max(b, .01)); }
  info.offen = flaeche ? flaeche.area() : 0; info.polys = c.toPolygons().map(p => p.map(q => [q[0], q[1]])); info.ra = h.ra; raeumen(); return info;
}
function schlitze(s, h) {
  const l = [], b = s.dicke + s.spiel;
  for (let i = 0; i < s.anzahl; i++) { const w = i * 360 / s.anzahl; l.push(t(poly(rechteck(h.nut - .2, -b / 2, h.ra + 30, b / 2)).rotate(w))); if (gebohrt(s)) l.push(t(t(t(CS.circle(BOHRUNG[verbindung(s)].platte / 2, 24)).translate(h.m3, 0)).rotate(w))); }
  return l;
}
export function platte(s) {              // Halteplatte der Hängelampe: trägt Fassung und Rippen
  const { o } = halter(s), A = scheibe2d(s, o, o.nut - 1), l = lueftung(s, o, A).flaeche, weg = [t(CS.circle(s.fassung / 2, 96)), ...schlitze(s, o)]; if (l) weg.push(l);
  const e = graviert(s, o, t(t(A.subtract(t(CS.union(weg)))).simplify(.01))); raeumen(); return e;
}
export function ring(s) {                // offener Ring: Tischlampe oben, Hängelampe unten
  const H = halter(s), h = haengt(s) ? H.u : H.o;
  const e = graviert(s, h, t(scheibe2d(s, h, Math.max(h.ri + 9, h.nut + 2)).subtract(t(CS.union([t(CS.circle(h.ri, 128)), ...schlitze(s, h)]))))); raeumen(); return e;
}
// ---------- Baukasten für eigene Teile der Lampenarten ----------
// bauen(k => ...) liefert ein fertiges Netz. k enthält die Werkzeuge, Zwischenkörper werden automatisch freigegeben.
export function bauen(f) { try { const k = t(f(KASTEN).simplify(.004)), l = k.decompose().map(t), g = l.filter(x => x.volume() > 2); return netz(l.length > g.length && g.length ? t(M.Manifold.union(g)) : k); }       // hauchdünne Reste aus deckungsgleichen Flächen weglassen
  finally { raeumen(); } }
export function volumen(f) { try { return f(KASTEN).volume(); } finally { raeumen(); } }
const KASTEN = {
  dreh: (p, n = 160) => t(poly(p).revolve(n)),                                                       // Profil [[r, z], ...] um die Achse drehen
  quader: (x0, x1, y0, y1, z0, z1) => t(t(M.Manifold.cube([x1 - x0, y1 - y0, z1 - z0])).translate(x0, y0, z0)),
  zylinder: (d, z0, z1, x = 0, y = 0) => t(t(M.Manifold.cylinder(z1 - z0, d / 2, d / 2, d > 12 ? 96 : 24)).translate(x, y, z0)),
  quer: (d, r0, r1, z, w) => drehen(t(t(t(M.Manifold.cylinder(r1 - r0, d / 2, d / 2, 24)).rotate(0, 90, 0)).translate(r0, 0, z)), w),     // radiale Bohrung, Winkel in rad
  radial: (p, r0, r1) => t(t(poly(p).extrude(r1 - r0)).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, r0, 0, 0, 1])),                    // Umriss [[y, z], ...] nach außen ziehen
  laengs: (p, b) => t(t(poly(p).extrude(b)).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, -b / 2, 0, 0, 1])),                           // Umriss [[y, z], ...] in x-Richtung, mittig
  drehen, ring: (o, n, start = 0) => Array.from({ length: n }, (_, i) => drehen(o, start + i * 2 * Math.PI / n)),
  plus: l => t(M.Manifold.union(l)), minus: (a, l) => t(a.subtract(t(M.Manifold.union(l)))),
  huelle: l => t(M.Manifold.hull(l)),
  // Platz für die Rippen: Schlitz durch das Deck und Freiraum für den Steg darunter
  schlitze(s) { const H = halter(s).u, D = deck(s), b = s.dicke + s.spiel; return [...KASTEN.ring(KASTEN.quader(H.nut - .2, H.nut + 60, -b / 2, b / 2, D - s.uH - H.frei, D + 3), s.anzahl), ...KASTEN.ring(KASTEN.quader(H.x - 1, H.nut + 1, -b / 2, b / 2, D - s.uH - H.frei, D - s.uH - .01), s.anzahl)]; },
  // Deck ausarbeiten: Rippenschlitze, Fassung, Lüftung, Schrauben. Gehört in jede Art mit Fassung unten.
  deck(s) {
    const H = halter(s).u, D = deck(s), l = [], lu = lueftung(s, H, t(CS.circle(H.ra, 160))).flaeche;
    l.push(...KASTEN.schlitze(s), KASTEN.zylinder(s.fassung, D - s.uH - 7, D + 8));
    if (lu) l.push(t(t(lu.extrude(s.uH + 15)).translate(0, 0, D - s.uH - 7))); if (gebohrt(s)) l.push(...KASTEN.ring(KASTEN.zylinder(BOHRUNG[verbindung(s)].platte, D - s.uH - 7, D + 8, H.m3), s.anzahl));
    if (s.gRing) { const n = rippenNummern(s, H, deckFlaeche(s, H, lu)), d = tiefe(s, s.uH); if (n.striche.length) l.push(t(t(strichFlaeche(n.striche, strichbreite(s, s.gRH)).extrude(d + 1)).translate(0, 0, D - d))); } return l;
  },
  // Deck auf die eingestellte Dicke bringen (die Körper sind mit 5 mm gezeichnet)
  decke: s => s.uH > 5 ? [KASTEN.zylinder(2 * halter(s).u.ra - 4, deck(s) - s.uH, deck(s) - .5)] : [],
  // Kabeldurchführung durch eine Wand hinten (+y) mit verrundeten Mündungen; ya außen, yi innen
  kabel(kd, ya, yi, R = 1.5) {
    const scheibe = (y0, y1, d) => t(t(t(t(CS.square([kd - 5, 2 * (kd + 1) - 5], true)).offset(2.5 + d, 'Round', 2, 40)).extrude(y1 - y0)).transform([1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, y1, 0, 1]));
    const auf = d => R - Math.sqrt(Math.max(0, R * R - (R - d) ** 2)), l = [scheibe(yi - 17, ya + 16, 0), scheibe(ya, ya + 16, R), scheibe(yi - 17, yi, R)], e = .004;
    for (let i = 0; i < 6; i++) { const a = i / 6 * R, c = (i + 1) / 6 * R; l.push(t(M.Manifold.hull([scheibe(ya - a, ya - a + e, auf(a)), scheibe(ya - c, ya - c + e, auf(c))])), t(M.Manifold.hull([scheibe(yi + a - e, yi + a, auf(a)), scheibe(yi + c - e, yi + c, auf(c))]))); }
    return l;
  }
};

// Passprobe: links ein Stück Ring mit Schlitzen, rechts ein Stück Rippe mit Steckschlitzen, je fünf Spielmaße.
// Die Kerben am Rand zählen mit: 1 Kerbe = 0,2 mm Spiel, 5 Kerben = 0,6 mm.
export const PROBE = [.2, .3, .4, .5, .6];
export const passprobe = s => bauen(k => {
  const d = halter(s).o.d, T = s.steck, teil = (x0, dick, breite) => { const t0 = breite + 12, B = 5 * t0 + 6, l = [];
    PROBE.forEach((sp, i) => { const m = x0 + 6 + breite / 2 + i * t0 + 3, b = breite + sp; l.push(k.quader(m - b / 2, m + b / 2, T + 2, 2 * T + 20, -1, dick + 1)); for (let j = 0; j <= i; j++) { const x = m + (j - i / 2) * 2.6; l.push(k.quader(x - .6, x + .6, -1, 1.6, -1, dick + 1)); } });
    return [k.minus(k.quader(x0, x0 + B, 0, 2 * T + 4, 0, dick), l), B]; };
  const [a, B] = teil(0, d, s.dicke), [b] = teil(0, s.dicke, d); return k.plus([a, b.translate(0, 2 * T + 12, 0)]);
});

// ---------- Export ----------
export function stl(mesh, kopf, f = p => p) {
  const n = mesh.i.length / 3, b = new ArrayBuffer(84 + n * 50), d = new DataView(b);
  for (let i = 0; i < Math.min(79, kopf.length); i++) d.setUint8(i, kopf.charCodeAt(i) & 127);
  d.setUint32(80, n, true); let o = 84;
  for (let k = 0; k < n; k++) {
    const p = [0, 1, 2].map(j => { const q = mesh.i[k * 3 + j] * 3; return f([mesh.v[q], mesh.v[q + 1], mesh.v[q + 2]]); });
    const u = p[1].map((x, j) => x - p[0][j]), v = p[2].map((x, j) => x - p[0][j]), c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c) || 1;
    for (const x of [c.map(x => x / l), ...p].flat()) { d.setFloat32(o, x, true); o += 4; }
    o += 2;
  }
  return new Uint8Array(b);
}
export const kopfueber = h => ([x, y, z]) => [x, -y, h - z];          // Teil zum Drucken umdrehen, Oberkante h kommt aufs Bett
export function dxf(polys, striche = []) {        // Umriss auf Ebene RIPPE, Nummern als offene Linien auf Ebene NUMMERN
  let a = '0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1009\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n';
  for (const p of polys) { a += '0\nPOLYLINE\n8\nRIPPE\n66\n1\n70\n1\n10\n0\n20\n0\n30\n0\n'; for (const q of p) a += `0\nVERTEX\n8\nRIPPE\n10\n${q[0].toFixed(4)}\n20\n${q[1].toFixed(4)}\n30\n0\n`; a += '0\nSEQEND\n8\nRIPPE\n'; }
  for (const p of striche) { a += '0\nPOLYLINE\n8\nNUMMERN\n66\n1\n70\n0\n10\n0\n20\n0\n30\n0\n'; for (const q of p) a += `0\nVERTEX\n8\nNUMMERN\n10\n${q[0].toFixed(4)}\n20\n${q[1].toFixed(4)}\n30\n0\n`; a += '0\nSEQEND\n8\nNUMMERN\n'; }
  return a + '0\nENDSEC\n0\nEOF\n';
}
export function zip(dateien) {           // ohne Kompression
  const T = new Uint32Array(256).map((_, i) => { for (let k = 0; k < 8; k++) i = i & 1 ? 0xEDB88320 ^ i >>> 1 : i >>> 1; return i; });
  const crc = d => { let c = ~0; for (const x of d) c = T[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0; };
  const enc = new TextEncoder(), teile = [], mitte = []; let off = 0;
  const kopf = (sig, felder) => { const u = new Uint8Array(4 + felder.reduce((a, f) => a + f[0], 0)), v = new DataView(u.buffer); v.setUint32(0, sig, true); let o = 4; for (const [n, x] of felder) { n === 2 ? v.setUint16(o, x, true) : v.setUint32(o, x, true); o += n; } return u; };
  for (const [name, inhalt] of dateien) {
    const d = typeof inhalt === 'string' ? enc.encode(inhalt) : inhalt, nm = enc.encode(name), c = crc(d);
    const g = [[2, 20], [2, 2048], [2, 0], [2, 0], [2, 0x5C21], [4, c], [4, d.length], [4, d.length], [2, nm.length], [2, 0]];
    teile.push(kopf(0x04034b50, g), nm, d);
    mitte.push(kopf(0x02014b50, [[2, 20], ...g, [2, 0], [2, 0], [2, 0], [4, 0], [4, off]]), nm);
    off += 30 + nm.length + d.length;
  }
  const ml = mitte.reduce((a, b) => a + b.length, 0);
  const alle = [...teile, ...mitte, kopf(0x06054b50, [[2, 0], [2, 0], [2, dateien.length], [2, dateien.length], [4, ml], [4, off], [2, 0]])];
  const z = new Uint8Array(alle.reduce((a, b) => a + b.length, 0)); let o = 0; for (const a of alle) { z.set(a, o); o += a.length; } return z;
}
// passt die flach liegende Rippe aufs Bett?
export function passt(u, bx, by) {
  for (let w = 0; w < 180; w += 3) { const c = Math.cos(w * rad), s = Math.sin(w * rad); let a = 1e9, b = -1e9, d = 1e9, e = -1e9; for (const q of u) { const x = q[0] * c - q[1] * s, y = q[0] * s + q[1] * c; a = Math.min(a, x); b = Math.max(b, x); d = Math.min(d, y); e = Math.max(e, y); } if (b - a < bx - 6 && e - d < by - 6) return true; }
  return false;
}
