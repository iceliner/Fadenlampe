// Export: Druckdaten anordnen, 3MF schreiben, Gewicht schätzen
import * as G from './geo.js';

const DICHTE = { PLA: 1.24, PETG: 1.27 };
// Gewicht aus Wandanteil (Oberfläche × Wanddicke) und Füllung im Rest
export const gramm = (m, mat, waende, fuell) => { const wand = Math.min(m.vol, m.haut * waende * .45 * .8); return (wand + (m.vol - wand) * fuell / 100) / 1000 * DICHTE[mat]; };

// Netze mit Lage zu einem Netz zusammenfassen: [{ mesh, f }]
export function vereint(l) {
  const v = new Float32Array(l.reduce((a, q) => a + q.mesh.v.length, 0)), i = new Uint32Array(l.reduce((a, q) => a + q.mesh.i.length, 0)); let a = 0, b = 0;
  for (const { mesh, f } of l) { const n = a / 3; for (let k = 0; k < mesh.v.length; k += 3) v.set(f([mesh.v[k], mesh.v[k + 1], mesh.v[k + 2]]), a + k); for (let k = 0; k < mesh.i.length; k++) i[b + k] = mesh.i[k] + n; a += mesh.v.length; b += mesh.i.length; }
  return { v, i };
}
export const grenzen = m => { const a = [1e9, 1e9, 1e9], b = [-1e9, -1e9, -1e9]; for (let k = 0; k < m.v.length; k++) { const j = k % 3; if (m.v[k] < a[j]) a[j] = m.v[k]; if (m.v[k] > b[j]) b[j] = m.v[k]; } return [a, b]; };

// Gleiche flache Teile ineinander verschachtelt auf eine Platte: bester Winkel, kleinster Versatz in x
export function verschachtelt(polys, n, bx, by, luft) {
  const fl = p => Math.abs(p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0)), P = polys.reduce((a, b) => fl(b) > fl(a) ? b : a), H = 2; let best = null;
  for (let w = 0; w < 360; w += 3) {
    const c = Math.cos(w * Math.PI / 180), s = Math.sin(w * Math.PI / 180), q = P.map(([x, y]) => [x * c - y * s, x * s + y * c]), xs = q.map(p => p[0]), ys = q.map(p => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    if (y1 - y0 > by || x1 - x0 > bx) continue;
    const z = []; for (let y = y0 + H / 2; y < y1; y += H) { const t = []; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > y) !== (q[j][1] > y)) t.push(q[j][0] + (y - q[j][1]) / (q[i][1] - q[j][1]) * (q[i][0] - q[j][0])); t.sort((a, b) => a - b); const l = []; for (let i = 0; i + 1 < t.length; i += 2) l.push([t[i], t[i + 1]]); z.push(l); }
    const nb = Math.ceil(luft / H) + 1, trifft = d => { for (let i = 0; i < z.length; i++) for (let j = Math.max(0, i - nb); j <= Math.min(z.length - 1, i + nb); j++) for (const a of z[i]) for (const b of z[j]) if (a[0] + d < b[1] + luft && b[0] < a[1] + d + luft) return true; return false; };
    let dx = x1 - x0 + luft; for (let d = 4; d < x1 - x0 + luft; d += 1) { let frei = true; for (let m = 1; m * d < x1 - x0 + luft; m++) if (trifft(m * d)) { frei = false; break; } if (frei) { dx = d; break; } }
    const pro = Math.min(n, 1 + Math.floor((bx - (x1 - x0)) / dx + 1e-9)), breit = x1 - x0 + (pro - 1) * dx;
    if (!best || pro > best.pro || (pro === best.pro && breit < best.breit - .5)) best = { pro, breit, w, c, s, dx, x0, y0, hoch: y1 - y0 };
  }
  return best;
}
// Platten zusammenstellen. teile: [{ id, name, mesh, f, zahl, mat, polys? }] → [{ name, mat, objekte: [{ name, mesh, f, orte: [[c, s, x, y]] }] }]
export function platten(teile, bett, luft) {
  const rand = 5, frei = !Number.isFinite(bett[0]), B = frei ? [1e5, 1e5] : [bett[0] - 2 * rand, bett[1] - 2 * rand], l = [];
  for (const t of teile) {
    let [bx, by] = bett;                                     // ohne Begrenzung wird die Platte so groß wie ihr Inhalt
    if (t.polys) {
      const v = verschachtelt(t.polys, t.zahl, ...B, luft); if (!v) { l.push({ name: t.name, mat: t.mat, zuGross: true, objekte: [{ ...t, orte: [[1, 0, bx / 2, by / 2]] }] }); continue; }
      if (frei) { bx = v.breit + 2 * rand; by = v.hoch + 2 * rand; }
      for (let rest = t.zahl, nr = 1; rest > 0; rest -= v.pro, nr++) { const n = Math.min(rest, v.pro), x = (bx - (v.breit - (v.pro - n) * v.dx)) / 2 - v.x0, y = (by - v.hoch) / 2 - v.y0; l.push({ name: `${t.name}_${n}x`, mat: t.mat, objekte: [{ ...t, orte: Array.from({ length: n }, (_, i) => [v.c, v.s, x + i * v.dx, y]) }] }); }
    } else {
      const [a, b] = grenzen(vereint([t])), o = { ...t, orte: [[1, 0, 0, 0]], w: b[0] - a[0], h: b[1] - a[1], a }; if (frei) { bx = o.w + 2 * rand; by = o.h + 2 * rand; } const x = (bx - o.w) / 2 - a[0], y = (by - o.h) / 2 - a[1]; o.orte = [[1, 0, x, y]];
      l.push({ name: t.name, mat: t.mat, zuGross: o.w > bx || o.h > by, objekte: [o] });
    }
  }
  return l;
}
export const plattenNetz = p => vereint(p.objekte.flatMap(o => o.orte.map(([c, s, x, y]) => ({ mesh: o.mesh, f: q => { const r = o.f(q); return [r[0] * c - r[1] * s + x, r[0] * s + r[1] * c + y, r[2]]; } }))));

// 3MF: objekte wie oben, je Objekt beliebig viele Orte
const xml = t => t.replace(/[<>&"]/g, c => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;' })[c]), z = x => +x.toFixed(4);
export function dreimf(titel, objekte) {
  const t = ['<?xml version="1.0" encoding="UTF-8"?>\n<model unit="millimeter" xml:lang="de-DE" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02">\n<metadata name="Title">', xml(titel), '</metadata>\n<metadata name="Application">Rippen-Generator</metadata>\n<resources>\n'], farben = [...new Set(objekte.map(o => o.farbe).filter(Boolean))];
  if (farben.length) t.push('<basematerials id="1000">', ...farben.map(f => `<base name="${f}" displaycolor="${f.toUpperCase()}FF"/>`), '</basematerials>\n');
  objekte.forEach((o, n) => {
    t.push(`<object id="${n + 1}" type="model" name="${xml(o.name)}"${o.farbe ? ` pid="1000" pindex="${farben.indexOf(o.farbe)}"` : ''}><mesh><vertices>\n`); const m = o.mesh;
    for (let i = 0; i < m.v.length; i += 3) { const p = o.f([m.v[i], m.v[i + 1], m.v[i + 2]]); t.push(`<vertex x="${z(p[0])}" y="${z(p[1])}" z="${z(p[2])}"/>\n`); }
    t.push('</vertices><triangles>\n'); for (let i = 0; i < m.i.length; i += 3) t.push(`<triangle v1="${m.i[i]}" v2="${m.i[i + 1]}" v3="${m.i[i + 2]}"/>\n`); t.push('</triangles></mesh></object>\n');
  });
  t.push('</resources>\n<build>\n'); objekte.forEach((o, n) => { for (const [c, s, x, y] of o.orte) t.push(`<item objectid="${n + 1}" transform="${z(c)} ${z(s)} 0 ${z(-s)} ${z(c)} 0 0 0 1 ${z(x)} ${z(y)} 0"/>\n`); }); t.push('</build>\n</model>\n');
  return G.zip([['[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/></Types>'],
    ['_rels/.rels', '<?xml version="1.0" encoding="UTF-8"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/></Relationships>'], ['3D/3dmodel.model', t.join('')]]);
}
