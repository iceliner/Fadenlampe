// Technische Zeichnung als SVG, Blatt A3 quer in mm: Schnitt, Draufsicht, zwei Einzelheiten, Isometrie, Textblock
import * as G from './geo.js';
import { birnenPfad } from './bild.js';

// Netz mit einer Ebene schneiden: achse 1 = senkrechter Schnitt (y = wert), achse 2 = waagrechter Schnitt (z = wert). Liefert geschlossene Linienzüge
export function schneide(m, achse, wert, dz = 0) {
  const n = m.v.length / 3, h = i => m.v[i * 3 + achse] - wert, nb = new Map(), ort = new Map(), b = achse === 1 ? 2 : 1;
  const kante = (i, j) => { if (i > j) [i, j] = [j, i]; const k = i * n + j; if (!ort.has(k)) { const f = h(i) / (h(i) - h(j)); ort.set(k, [m.v[i * 3] + (m.v[j * 3] - m.v[i * 3]) * f, m.v[i * 3 + b] + (m.v[j * 3 + b] - m.v[i * 3 + b]) * f + (achse === 1 ? dz : 0)]); } return k; };
  for (let t = 0; t < m.i.length; t += 3) {
    const e = [m.i[t], m.i[t + 1], m.i[t + 2]], s = e.map(i => h(i) > 0), k = []; for (let j = 0; j < 3; j++) if (s[j] !== s[(j + 1) % 3]) k.push(kante(e[j], e[(j + 1) % 3]));
    if (k.length === 2) { (nb.get(k[0]) || nb.set(k[0], []).get(k[0])).push(k[1]); (nb.get(k[1]) || nb.set(k[1], []).get(k[1])).push(k[0]); }
  }
  const l = [], weg = new Set(); for (const st of nb.keys()) { if (weg.has(st)) continue; const p = []; let k = st; while (k !== undefined && !weg.has(k)) { weg.add(k); p.push(ort.get(k)); k = nb.get(k).find(x => !weg.has(x)); } if (p.length > 2) l.push(p); } return l;
}
const STUFEN = [.1, .2, .5, 1, 2, 2.5, 5, 10, 20, 25, 50], masstab = m => m >= 1 ? `1:${String(m).replace('.', ',')}` : `${Math.round(1 / m)}:1`, passend = f => STUFEN.find(m => m >= f) || 50;
const esc = t => String(t).replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]);

// d: { erg, teile, zahlen: [[Name, Wert]], name, stand, datum, bild (Daten-URL der Isometrie), kiste: [Breite, Höhe] }
export function zeichnung(s, { erg, teile, zahlen = [], name = '', stand = 1, datum = '', bild = '' }) {
  const A = G.art(s), hg = A.haengt, { o, u } = G.halter(s), D = G.deck(s), sze = A.szene(s), K = erg.K, de = (x, n = 1) => (Math.round(x * 10 ** n) / 10 ** n).toLocaleString('de-DE', { maximumFractionDigits: n });
  const T = [], f1 = x => x.toFixed(2), ln = (x0, y0, x1, y1, w = .18, e = '') => T.push(`<path d="M${f1(x0)} ${f1(y0)}L${f1(x1)} ${f1(y1)}" stroke-width="${w}" ${e}/>`);
  const txt = (x, y, t, g = 3.2, e = '') => T.push(`<text x="${f1(x)}" y="${f1(y)}" font-size="${g}" ${e}>${esc(t)}</text>`), pf = (x, y, w) => T.push(`<path d="M0 0L2.6 -.45V.45Z" transform="translate(${f1(x)} ${f1(y)}) rotate(${w})" fill="#000" stroke="none"/>`);
  const pfad = (l, f) => l.map(p => 'M' + p.map(q => f(q).map(f1).join(' ')).join('L') + 'Z').join('');
  // Bemaßung: waagrecht bei Höhe y, senkrecht bei x. h0/h1: Anfang der Hilfslinien
  const quer = (x0, x1, y, t, h0, h1 = h0) => { if (x0 > x1) [x0, x1, h0, h1] = [x1, x0, h1, h0]; const v = y > h0 ? 1 : -1, eng = x1 - x0 < Math.max(7, t.length * 1.75 + 1); if (h0 != null) { ln(x0, h0 + v, x0, y + v * 1.2); ln(x1, h1 + v, x1, y + v * 1.2); } if (x1 - x0 < 7) { ln(x0 - 5, y, x1 + 5 + (eng ? t.length * 1.7 : 0), y); pf(x0, y, 180); pf(x1, y, 0); } else { ln(x0, y, x1 + (eng ? t.length * 1.7 + 2 : 0), y); pf(x0, y, 0); pf(x1, y, 180); } if (eng) txt(x1 + (x1 - x0 < 7 ? 3.4 : 1.2), y - .9, t); else txt((x0 + x1) / 2, y - .9, t, 3.2, 'text-anchor="middle"'); };
  const hoch = (y0, y1, x, t, h0, h1 = h0) => { if (y0 > y1) [y0, y1, h0, h1] = [y1, y0, h1, h0]; const v = x > h0 ? 1 : -1, l = t.length * 1.7, eng = y1 - y0 < Math.max(7, l + 1); if (h0 != null) { ln(h0 + v, y0, x + v * 1.2, y0); ln(h1 + v, y1, x + v * 1.2, y1); } if (y1 - y0 < 7) { ln(x, y0 - 5 - (eng ? l : 0), x, y1 + 5); pf(x, y0, -90); pf(x, y1, 90); } else { ln(x, y0 - (eng ? l + 2 : 0), x, y1); pf(x, y0, 90); pf(x, y1, -90); } const ty = eng ? y0 - l / 2 - (y1 - y0 < 7 ? 3.4 : 1.2) : (y0 + y1) / 2; T.push(`<text transform="translate(${f1(x - .9)} ${f1(ty)}) rotate(-90)" font-size="3.2" text-anchor="middle">${esc(t)}</text>`); };
  const titel = (x, y, a, m) => { txt(x, y, a, 4.2, 'font-weight="600"'); if (m) txt(x + a.length * 2.35 + 3, y, m, 3.4); };

  // ---------- Schnitt A–A ----------
  const aus = erg.umriss, xm = Math.max(o.hub, u.hub, A.fuss ? A.fuss(s) : 0, ...aus.map(p => p[0])), zs = aus.map(p => p[1]), so = Math.max(o.b, ...zs), su = Math.min(u.v, ...zs), zo = so + (hg ? 46 : 0), zu = hg ? su : Math.min(su, sze.boden);
  const M = passend(Math.max((2 * xm) / 176, (zo - zu) / 232)), cx = 24 + Math.max(100, 12 + xm / M), yb = 24 + 232 / 2 + (zo - zu) / M / 2, P = p => [cx + p[0] / M, yb - (p[1] - zu) / M], Pl = p => [cx - p[0] / M, yb - (p[1] - zu) / M], X = x => cx + x / M, Y = z => yb - (z - zu) / M;
  titel(24, 17, 'Schnitt A–A', masstab(M));
  const mesh = [{ m: teile.ring, z: (hg ? u : o).z - (hg ? u : o).d / 2, h: 'h1' }, ...teile.liste.filter(q => !q.y).map((q, i) => ({ m: q.mesh, z: q.z, h: i ? 'h1' : 'h2' }))], ungerade = s.anzahl % 2 === 1, sch = mesh.map(q => ({ ...q, l: schneide(q.m, 1, .0137, q.z) }));
  if (!hg) { const R = u.ra + 2, l = A.bild?.(s), z = [[-R, D], [R, D], ...A.koerper(s)]; for (const q of l || [[...z, ...A.koerper(s).map(p => [-p[0], p[1]]).reverse()]]) T.push(`<path d="${pfad([q], P)}" fill="none" stroke-width=".18"/>`); }      // sichtbare Kanten hinter dem Schnitt
  for (const q of sch) {
    const teil = f => `<path d="${pfad(q.l, f)}" fill="url(#${q.h})" stroke-width=".35" fill-rule="evenodd"/>`;
    T.push(ungerade ? `<g clip-path="url(#rechts)">${teil(P)}</g><g clip-path="url(#links)">${teil(Pl)}</g>` : teil(P));
  }
  if (sze.rohr) for (const v of [1, -1]) T.push(`<path d="M${f1(X(v * sze.rohr.d / 2))} ${f1(Y(sze.rohr.z0))}V${f1(Y(sze.rohr.z1))}H${f1(X(v * (sze.rohr.d / 2 - s.rohrW)))}V${f1(Y(sze.rohr.z0))}Z" fill="#555" stroke-width=".2"/>`);
  for (const f of [P, Pl]) T.push(`<path d="${pfad(erg.polys, f)}" fill="#fff" fill-opacity=".93" fill-rule="evenodd" stroke-width=".5"/>`);      // Rippen nach Norm nicht schraffiert
  T.push(`<path transform="translate(${f1(cx)} ${f1(Y(hg ? o.z : D))}) scale(${1 / M} ${(hg ? -1 : 1) / M})" d="${birnenPfad(s.birneD, s.birneL)}" fill="none" stroke-width="${.2 * M}" stroke-dasharray="${5 * M} ${1 * M} ${1 * M} ${1 * M}"/>`);
  ln(cx, Y(zo) - 5, cx, yb + 5, .18, 'stroke-dasharray="7 1.2 1.2 1.2"'); if (!hg) ln(X(-xm) - 4, yb, X(xm) + 4, yb, .35);
  const xr = X(xm), breit = Math.max(...aus.map(p => p[0])), zb = aus.reduce((a, p) => p[0] > a[0] ? p : a)[1];
  if (o.z - o.d / 2 - u.z - u.d / 2 > 5) hoch(Y(u.z + u.d / 2), Y(o.z - o.d / 2), xr + 8, de(o.z - o.d / 2 - u.z - u.d / 2), X(u.hub), X(o.hub));
  hoch(Y(su), Y(so), xr + 16, de(so - su), X(breit * .8)); if (!hg) { hoch(yb, Y(so), xr + 24, de(so - zu), X(xm), X(o.hub)); hoch(yb, Y(D), X(-xm) - 6, de(D - zu), X(-u.ra), X(-u.ra)); }
  quer(X(-breit), X(breit), yb + 9, 'Ø ' + de(2 * breit), Y(zb), Y(zb));
  if (!hg && A.fuss) { const r = Math.max(...A.koerper(s).slice(-1).map(p => p[0]), sze.rohr ? A.fuss(s) : 0); quer(X(-r), X(r), yb + 16, 'Ø ' + de(2 * r), yb); }
  const yt = Y(hg ? so + 4 : so); quer(X(-o.ra), X(o.ra), yt - 6, 'Ø ' + de(2 * o.ra), Y(o.z + o.d / 2)); if (!hg) quer(X(-o.ri), X(o.ri), yt - 1.2, 'Ø ' + de(2 * o.ri), Y(o.z + o.d / 2)); else quer(X(-u.ri), X(u.ri), yb + 16, 'Ø ' + de(2 * u.ri), Y(u.z));
  quer(X(-breit), X(-breit + s.band), Y(zb), de(s.band), null);
  T.push(`<circle cx="${f1(X(o.nut))}" cy="${f1(Y(o.z))}" r="${f1(Math.max(4, 17 / M))}" fill="none" stroke-width=".25"/>`); txt(X(o.nut) + Math.max(4, 17 / M) * .75 + .6, Y(o.z) - Math.max(4, 17 / M) * .8, 'X', 4.2, 'font-weight="600"');
  if (K.n) { const i = Math.floor(K.n * .4), q = P(K.p[i]); T.push(`<circle cx="${f1(q[0])}" cy="${f1(q[1])}" r="3" fill="none" stroke-width=".25"/>`); txt(q[0] + 2.6, q[1] - 2.4, 'Y', 4.2, 'font-weight="600"'); }

  // ---------- Draufsicht ----------
  const M2 = passend(2 * Math.max(breit, o.ra) / 71), ax = 292, ay = 62, O = ([x, y]) => [ax + x / M2, ay - y / M2], obenT = hg ? sch[1] : sch[0]; titel(250, 17, 'Draufsicht', masstab(M2));
  if (!hg) { const R = Math.max(...A.koerper(s).map(p => p[0]), A.fuss ? A.fuss(s) : 0); T.push(`<circle cx="${ax}" cy="${ay}" r="${f1(R / M2)}" fill="none" stroke-width=".2"/>`); }
  T.push(`<path d="${pfad(schneide(obenT.m, 2, o.d * .5 + .0137), O)}" fill="url(#h1)" fill-rule="evenodd" stroke-width=".3"/>`);
  const innenK = Math.min(...erg.polys.flat().map(p => p[0])), w0 = 2 * Math.PI / s.anzahl;
  for (let i = 0; i < s.anzahl; i++) { const c = Math.cos(i * w0), q = Math.sin(i * w0), e = s.dicke / 2; T.push(`<path d="${pfad([[[innenK, -e], [breit, -e], [breit, e], [innenK, e]].map(([x, y]) => [x * c - y * q, x * q + y * c])], O)}" fill="#fff" stroke-width=".35"/>`); const [tx, ty] = O([(breit + 4.2 * M2) * c, (breit + 4.2 * M2) * q]); txt(tx, ty + 1, i + 1, 2.8, 'text-anchor="middle"'); }
  ln(ax - breit / M2 - 6.5, ay, ax + breit / M2 + 6.5, ay, .18, 'stroke-dasharray="7 1.2 1.2 1.2"'); ln(ax, ay - breit / M2 - 3, ax, ay + breit / M2 + 3, .18, 'stroke-dasharray="7 1.2 1.2 1.2"');
  for (const v of [-1, 1]) { const x = ax + v * (breit / M2 + 6.5); ln(x, ay - 1, x, ay + 4, .5); pf(x, ay + 4, -90); txt(x + (v < 0 ? -3.2 : .8), ay + 3.5, 'A', 4, 'font-weight="600"'); }
  { const r = breit / M2 * .62, a = w0; T.push(`<path d="M${f1(ax + r)} ${ay}A${f1(r)} ${f1(r)} 0 0 0 ${f1(ax + r * Math.cos(a))} ${f1(ay - r * Math.sin(a))}" fill="none" stroke-width=".18"/>`); txt(ax + (r + 1.5) * Math.cos(a / 2), ay - (r + 1.5) * Math.sin(a / 2) + 1, de(360 / s.anzahl, 2) + '°', 3); txt(ax, ay + breit / M2 + 8.5, `${s.anzahl} Rippen, ${de(s.dicke)} dick`, 3.2, 'text-anchor="middle"'); }

  // ---------- Isometrie ----------
  titel(340, 17, 'Isometrie'); if (bild) T.push(`<image x="339" y="20" width="69" height="88" href="${bild}" preserveAspectRatio="xMidYMid meet"/>`); else txt(373, 62, '3D-Ansicht öffnen', 3.2, 'text-anchor="middle" fill="#777"');

  // ---------- Einzelheit X: Verbindung ----------
  {
    const x0 = o.x - 7, x1 = o.hub + 8, z0 = o.v - 5, z1 = o.b + 5, m = passend(Math.max((x1 - x0) / 56, (z1 - z0) / 62)), bx = 262, by = 124 + 66 / 2 + (z1 - z0) / m / 2, Q = p => [bx + (p[0] - x0) / m, by - (p[1] - z0) / m], qx = x => bx + (x - x0) / m, qy = z => by - (z - z0) / m, B = (x1 - x0) / m, H = (z1 - z0) / m;
    titel(250, 120, 'Einzelheit X', masstab(m)); T.push(`<clipPath id="cx"><path d="M${f1(bx)} ${f1(by - H)}h${f1(B)}v${f1(H)}h${f1(-B)}Z"/></clipPath><g clip-path="url(#cx)"><path d="${pfad(erg.polys, Q)}" fill="#fff" fill-rule="evenodd" stroke-width=".5"/><path d="${pfad(obenT.l, Q)}" fill="url(#h1)" fill-rule="evenodd" stroke-width=".35"/>`);
    if (G.gebohrt(s)) T.push(`<path d="M${f1(qx(o.m3))} ${f1(by - H)}V${f1(qy(o.z - o.d / 2 - Math.min(o.ab - 1, 10)))}" stroke-width=".18" stroke-dasharray="5 1 1 1"/>`);
    T.push(`</g><path d="M${f1(bx)} ${f1(by - H)}h${f1(B)}v${f1(H)}h${f1(-B)}Z" fill="none" stroke-width=".13" stroke-dasharray="2 1"/>`);
    const sw = o.d + s.spiel; quer(qx(o.x), qx(o.nut), by + 5, de(s.steck), qy(o.v), qy(o.z - sw / 2)); quer(qx(o.nut), qx(o.ra), by + 12, de(s.steck), qy(o.z), qy(o.z));
    hoch(qy(o.z - sw / 2), qy(o.z + sw / 2), bx - 5, de(sw, 2), qx(o.x)); hoch(qy(o.z + sw / 2), qy(o.b), bx + B + 11, de(o.b - o.z - sw / 2), qx(o.nut), qx(o.nut)); hoch(qy(o.v), qy(o.z - sw / 2), bx + B + 5, de(o.z - sw / 2 - o.v), qx(o.nut), qx(o.nut));
    txt(250, by + 18.5, `Platte ${de(o.d)} dick, Schlitz in der Platte ${de(s.dicke + s.spiel, 2)} breit`, 3);
  }
  // ---------- Einzelheit Y: Rille ----------
  {
    const q = G.rillenProfil(s), br = s.kordel + s.kBreit, L = q.kt + 3, H = br + 6, m = passend(Math.max(L / 48, H / 46)), bx = 394, by = 152, Q = ([t, w]) => [bx - t / m, by - w / m], p = q.profil.map(([t, w]) => [Math.max(t, 0), w]);
    titel(340, 120, 'Einzelheit Y', masstab(m)); T.push(`<path d="${pfad([[[0, H / 2], [L, H / 2], [L, -H / 2], [0, -H / 2], ...[...p].map(([t, w]) => [t, -w]), ...[...p].reverse()]], Q)}" fill="#fff" stroke-width=".5"/><path d="M${f1(bx - L / m)} ${f1(by - H / 2 / m)}V${f1(by + H / 2 / m)}" stroke="#fff" stroke-width=".8"/>`);
    T.push(`<circle cx="${f1(bx - q.lage / m)}" cy="${by}" r="${f1(s.kordel / 2 / m)}" fill="#ccc" stroke-width=".25"/>`); ln(bx - L / m - 2, by, bx + 3, by, .18, 'stroke-dasharray="5 1 1 1"');
    quer(bx - q.kt / m, bx, by + H / 2 / m + 7, de(q.kt), by, by + br / 2 / m); hoch(by - br / 2 / m, by + br / 2 / m, bx + 8, de(br, 2), bx, bx); const y = by + H / 2 / m + 14;
    txt(340, y, `Faden Ø ${de(s.kordel, 2)}${q.eng < br - .01 ? `, engste Stelle ${de(q.eng, 2)}` : ''}`, 3); txt(340, y + 4.6, `${K.n} Rillen je Rippe, Teilung ${de(K.teilung, 2)}`, 3);
  }
  // ---------- Textblock und Schriftfeld ----------
  const y0 = 206; zahlen.slice(0, 14).forEach(([a, b], i) => { const x = 250 + (i % 2) * 82, y = y0 + 5 + Math.floor(i / 2) * 5; txt(x, y, a, 3, 'fill="#444"'); txt(x + 76, y, b, 3, 'text-anchor="end" font-weight="600"'); });
  ln(246, y0 - 2, 410, y0 - 2, .25); ln(246, 246, 410, 246, .5); ln(246, 246, 246, 287, .5); ln(246, 262, 410, 262, .25); ln(246, 275, 410, 275, .25); for (const x of [300, 345, 378]) ln(x, 262, x, 287, .25);
  txt(249, 250, 'Benennung', 2.4, 'fill="#555"'); txt(249, 258, `${A.name}${name ? ` „${name.slice(0, 44)}“` : ''}`, 5, 'font-weight="600"');
  const feld = (x, y, a, b) => { txt(x + 3, y + 4, a, 2.4, 'fill="#555"'); txt(x + 3, y + 10, b, 3.6, 'font-weight="600"'); };
  feld(246, 262, 'Maßstab', `${masstab(M)}, A3`); feld(300, 262, 'Stand', 'V' + stand); feld(345, 262, 'Datum', datum); feld(378, 262, 'Maße', 'mm'); feld(246, 275, 'Rippe, Ring', 'PLA'); feld(300, 275, hg ? 'Halteplatte' : 'Sockel', 'PETG'); feld(345, 275, 'Stecktiefe', de(s.steck)); feld(378, 275, 'Spiel', de(s.spiel, 2));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 297" width="420mm" height="297mm" font-family="Barlow,Arial,sans-serif"><defs><pattern id="h1" width="1.5" height="1.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.5" height="1.5" fill="#fff"/><path d="M0 0V1.5" stroke="#000" stroke-width=".22"/></pattern><pattern id="h2" width="2" height="2" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="2" height="2" fill="#fff"/><path d="M0 0V2" stroke="#000" stroke-width=".22"/></pattern><clipPath id="rechts"><path d="M${f1(cx)} 0H420V297H${f1(cx)}Z"/></clipPath><clipPath id="links"><path d="M0 0H${f1(cx)}V297H0Z"/></clipPath></defs><rect width="420" height="297" fill="#fff"/><path d="M10 10H410V287H10Z" fill="none" stroke="#000" stroke-width=".7"/><g stroke="#000" fill="none"><style>text{fill:#000;stroke:none}</style>${T.join('')}</g></svg>`;
}
