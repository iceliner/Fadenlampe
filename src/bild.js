// Seitenansicht der ganzen Lampe als SVG, ohne Geometriekern (für Assistent und Karten)
import * as G from './geo.js';
export const birnenPfad = (d, l) => { const r = d / 2, m = l - 6 - r, n = Math.min(14, r * .47); return `M${-n} -32C${-n} ${-(32 + (m - 32) * .41)} ${-r} ${-(m - r * .73)} ${-r} ${-m}A${r} ${r} 0 0 1 ${r} ${-m}C${r} ${-(m - r * .73)} ${n} ${-(32 + (m - 32) * .41)} ${n} -32Z`; };
export function seite(s, { massstab = null, rand = 14, masse = false } = {}) {
  const A = G.art(s), { o, u } = G.halter(s), D = G.deck(s), sc = A.szene(s), k = G.kurve(s.punkte.map(p => [...G.zuMM(s, p), p[2]]), s.zu);
  const xi = Math.min(o.x, u.x) + 4, form = (s.zu ? k.map(p => [Math.max(xi, p[0]), p[1]]) : [[o.x + 4, Math.min(k[0][1], o.b)], ...k, [u.x + 4, Math.max(k.at(-1)[1], u.v)]]), P = l => 'M' + l.map(p => p[0].toFixed(1) + ' ' + (-p[1]).toFixed(1)).join('L') + 'Z', sp = l => l.map(p => [-p[0], p[1]]);
  const z = form.map(p => p[1]), x = Math.max(o.hub, u.hub, ...form.map(p => p[0])), oben = Math.max(o.b, ...z), unten = Math.min(u.v, ...z); let g = '', bo = unten, bx = x;
  const re = (x0, z0, x1, z1, f, e = '') => `<rect x="${x0}" y="${-z1}" width="${x1 - x0}" height="${z1 - z0}" fill="var(--${f})" ${e}/>`;
  if (!A.haengt) {
    const teile = A.bild?.(s), c = [[0, D], [u.ra + 1, D], [u.ra + 2, D - 1], ...A.koerper(s)]; c.push([0, c.at(-1)[1]]); bo = Math.min(bo, sc.boden); bx = Math.max(bx, A.fuss(s));
    if (sc.rohr) g += re(-sc.rohr.d / 2, sc.rohr.z0, sc.rohr.d / 2, sc.rohr.z1, 'leise') + re(-A.fuss(s), sc.boden, A.fuss(s), sc.boden + s.fussH, 'nuss', 'rx="6"');
    g += `<path d="${teile ? teile.map(P).join('') : P(c) + P(sp(c))}" fill="var(--nuss)"/>`;
  } else g += re(-1.6, o.z, 1.6, oben + 70, 'leise') + re(-o.ra, o.z - o.d / 2, o.ra, o.z + o.d / 2, 'nuss');
  const r = A.haengt ? u : o; g += re(-r.ra, r.z - r.d / 2, r.ra, r.z + r.d / 2, 'nuss');
  g += `<path transform="translate(0 ${A.haengt ? -o.z : -D}) scale(1 ${A.haengt ? -1 : 1})" d="${birnenPfad(s.birneD, s.birneL)}" fill="#f6d68f" stroke="var(--nuss)" stroke-width="1.5"/>`;
  for (const v of [1, -1]) g += `<path d="M${v * (u.x + 7)} ${-u.v}L${v * (u.x + 7)} ${-u.b}L${v * (o.x + 7)} ${-o.v}L${v * (o.x + 7)} ${-o.b}" fill="none" stroke="var(--holz)" stroke-width="12" stroke-linejoin="round"/>`;       // Spant an den Haltern
  g += `<g fill="var(--holz)" fill-opacity=".62" stroke="var(--nuss)" stroke-width="2" stroke-linejoin="round"><path d="${P(form)}"/><path d="${P(sp(form))}"/></g>`;
  let t = oben + (A.haengt ? 70 : 0), R = rand, L = rand, U = rand;
  if (masse) {
    const f = Math.max(13, (t - bo) * .052), st = `stroke="var(--ink)" stroke-width="${f * .07}" fill="none"`, tx = (x, y, q, w = '') => `<text x="${x}" y="${y}" ${w} font-size="${f}" fill="var(--ink)" text-anchor="middle" font-weight="600">${q}</text>`, pf = (x, y, w) => `<path d="M0 0L${f * .55} ${-f * .17}V${f * .17}Z" transform="translate(${x} ${y}) rotate(${w})" fill="var(--ink)"/>`, n = v => v.toFixed(0);
    const yd = -bo + f * 1.5, hoch = (X, a, b, q) => `<path ${st} d="M${X} ${-a}V${-b}M${bx + 3} ${-a}H${X + f * .4}M${bx + 3} ${-b}H${X + f * .4}"/>${pf(X, -b, 90)}${pf(X, -a, -90)}` + tx(0, 0, q, `transform="translate(${X - f * .35} ${-(a + b) / 2}) rotate(-90)"`);
    g += `<path ${st} d="M${-x} ${yd}H${x}M${-x} ${-unten + 3}V${yd + f * .4}M${x} ${-unten + 3}V${yd + f * .4}"/>${pf(-x, yd, 0)}${pf(x, yd, 180)}` + tx(0, yd - f * .35, 'Ø ' + n(2 * x));
    g += hoch(bx + f * 1.9, unten, oben, n(oben - unten)); if (!A.haengt) g += hoch(bx + f * 3.8, bo, oben, n(oben - bo)); U = f * 2.4; R = L = f * (A.haengt ? 2.6 : 4.5);
  }
  return `<svg viewBox="${-bx - L} ${-t - rand} ${2 * bx + L + R} ${t - bo + rand + U}" role="img" aria-label="Seitenansicht ${A.name}" font-family="Barlow,sans-serif">${g}</svg>`;
}
