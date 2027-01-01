// Festigkeit der Rippe unter Fadenzug: Scheibe (Kräfte in der Ebene) + Platte (Ausknicken zur Seite)
// Zellen von 4 mm, angeschnittene Zellen zählen anteilig. Lasten bleiben beim Verformen richtungstreu.
export function fem(polys, t, lasten, einsp, opt = {}) {
  const h = opt.h || 4, E = opt.E || 1000, nu = .35;
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of polys) for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), m = 4;
  // Flächenanteile per Abtastzeilen
  const anteil = new Float64Array(nx * ny);
  for (let r = 0; r < ny * m; r++) {
    const y = y0 + (r + .5) * h / m, s = [];
    for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y)) s.push(p[j][0] + (y - p[j][1]) / (p[i][1] - p[j][1]) * (p[i][0] - p[j][0]));
    s.sort((a, b) => a - b);
    for (let k = 0; k + 1 < s.length; k += 2) for (let c = Math.max(0, Math.floor((s[k] - x0) / h)); c < nx && x0 + c * h < s[k + 1]; c++) anteil[(r / m | 0) * nx + c] += Math.max(0, Math.min(s[k + 1], x0 + (c + 1) * h) - Math.max(s[k], x0 + c * h)) / h / m;
  }
  const zellen = [], nr = new Int32Array((nx + 1) * (ny + 1)).fill(-1), N = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (anteil[j * nx + i] > .12) { zellen.push([i, j, Math.min(1, anteil[j * nx + i])]); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) nr[N(i + a, j + b)] = 0; }
  let nn = 0; const ort = []; for (let k = 0; k < nr.length; k++) if (nr[k] === 0) { nr[k] = nn++; ort.push([x0 + k % (nx + 1) * h, y0 + (k / (nx + 1) | 0) * h]); }
  const ek = zellen.map(([i, j]) => [nr[N(i, j)], nr[N(i + 1, j)], nr[N(i + 1, j + 1)], nr[N(i, j + 1)]]);
  let bw = 0; for (const e of ek) bw = Math.max(bw, Math.max(...e) - Math.min(...e));
  const fest = ort.map(q => einsp.findIndex(b => q[0] <= b[1] && q[1] >= b[2] && q[1] <= b[3]));   // 0 unten, 1 oben
  if (!fest.includes(0) || !fest.includes(1)) return null;

  const band = (n, b) => ({ n, b, w: b + 1, a: new Float64Array(n * (b + 1)) });                      // untere Hälfte, Zeile i: Spalten i-b..i
  const zu = (K, i, j, v) => { if (j <= i) K.a[i * K.w + j - i + K.b] += v; };
  const chol = K => { const { n, b, w, a } = K; for (let i = 0; i < n; i++) for (let j = Math.max(0, i - b); j <= i; j++) { let s = a[i * w + j - i + b]; for (let k = Math.max(0, i - b, j - b), p = i * w + k - i + b, q = j * w + k - j + b; k < j; k++) s -= a[p++] * a[q++]; if (i === j) { if (!(s > 0)) return false; a[i * w + b] = Math.sqrt(s); } else a[i * w + j - i + b] = s / a[j * w + b]; } return true; };
  const loes = (K, f) => { const { n, b, w, a } = K, x = Float64Array.from(f); for (let i = 0; i < n; i++) { let s = x[i]; for (let j = Math.max(0, i - b); j < i; j++) s -= a[i * w + j - i + b] * x[j]; x[i] = s / a[i * w + b]; } for (let i = n - 1; i >= 0; i--) { x[i] /= a[i * w + b]; for (let j = Math.max(0, i - b); j < i; j++) x[j] -= a[i * w + j - i + b] * x[i]; } return x; };
  const G2 = [-1 / Math.sqrt(3), 1 / Math.sqrt(3)], X = [-1, 1, 1, -1], Y = [-1, -1, 1, 1];

  // ---- Scheibe, mit inkompatiblen Biegemoden (Wilson), damit wenige Zellen über die Breite reichen ----
  const c = E / (1 - nu * nu), D = [[c, c * nu, 0], [c * nu, c, 0], [0, 0, E / 2 / (1 + nu)]];
  const bmat = (r, s) => { const B = [[], [], []]; for (let k = 0; k < 4; k++) { const a = X[k] * (1 + Y[k] * s) / 2 / h, b = Y[k] * (1 + X[k] * r) / 2 / h; B[0].push(a, 0); B[1].push(0, b); B[2].push(b, a); } const p = -4 * r / h, q = -4 * s / h; B[0].push(p, 0, 0, 0); B[1].push(0, 0, 0, q); B[2].push(0, p, q, 0); return B; };
  const V = Array.from({ length: 12 }, () => new Float64Array(12));
  for (const r of G2) for (const s of G2) { const B = bmat(r, s); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) V[i][j] += B[a][i] * D[a][b] * B[b][j] * h * h / 4; }
  const H = V.map(z => Float64Array.from(z)); for (let p = 11; p > 7; p--) for (let i = 0; i < p; i++) { const f = H[i][p] / H[p][p]; for (let j = 0; j <= p; j++) H[i][j] -= f * H[p][j]; }
  const K1 = band(nn * 2, bw * 2 + 1), f0 = new Float64Array(nn * 2), f1 = new Float64Array(nn * 2);
  ek.forEach((e, z) => { const g = zellen[z][2] * t; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const i = e[a >> 1] * 2 + (a & 1), j = e[b >> 1] * 2 + (b & 1), fi = fest[e[a >> 1]] >= 0, fj = fest[e[b >> 1]] >= 0; if (!fi && !fj) zu(K1, i, j, H[a][b] * g); else if (!fi && fj && fest[e[b >> 1]] === 1 && (b & 1)) f1[i] -= H[a][b] * g; } });
  for (let k = 0; k < nn; k++) if (fest[k] >= 0) { zu(K1, 2 * k, 2 * k, 1); zu(K1, 2 * k + 1, 2 * k + 1, 1); if (fest[k] === 1) f1[2 * k + 1] = 1; }
  const last = []; let Fz = 0;
  for (const [px, py, fx, fy] of lasten) {
    // auf die nächste aktive Zelle verteilen
    let bz = -1, bd = 1e9; zellen.forEach(([i, j, g], z) => { if (g < .3) return; const d = Math.hypot(x0 + (i + .5) * h - px, y0 + (j + .5) * h - py); if (d < bd) { bd = d; bz = z; } });
    const [i, j] = zellen[bz], r = Math.max(-1, Math.min(1, (px - x0 - i * h) / h * 2 - 1)), s = Math.max(-1, Math.min(1, (py - y0 - j * h) / h * 2 - 1));
    for (let k = 0; k < 4; k++) { const w = (1 + X[k] * r) * (1 + Y[k] * s) / 4, n = ek[bz][k]; if (fest[n] === 1) Fz += w * fy; if (fest[n] < 0) { f0[2 * n] += w * fx; f0[2 * n + 1] += w * fy; } }
  }
  if (!chol(K1)) { return null; }
  const a0 = loes(K1, f0), a1 = loes(K1, f1);
  // Der Ring schwebt: Höhe so wählen, dass er keine senkrechte Kraft aufnimmt
  const reak = u => { let R = 0; ek.forEach((e, z) => { for (let a = 0; a < 4; a++) if (fest[e[a]] === 1) for (let b = 0; b < 8; b++) R += H[2 * a + 1][b] * zellen[z][2] * t * u[e[b >> 1] * 2 + (b & 1)]; }); return R; };
  const q = opt.starr ? 0 : (Fz - reak(a0)) / reak(a1), u = a0.map((v, i) => v + q * a1[i]);
  // Einspannmomente um die Mitte jedes Steckschlitzes
  const mom = [0, 0]; ek.forEach((e, z) => { for (let a = 0; a < 4; a++) { const f = fest[e[a]]; if (f < 0) continue; let rx = 0, ry = 0; for (let b = 0; b < 8; b++) { const v = u[e[b >> 1] * 2 + (b & 1)] * zellen[z][2] * t; rx += H[2 * a][b] * v; ry += H[2 * a + 1][b] * v; } mom[f] += (ort[e[a]][0] - (einsp[f][5] ?? 64)) * ry - (ort[e[a]][1] - einsp[f][4]) * rx; } });
  let weg = 0; for (let k = 0; k < nn; k++) weg = Math.max(weg, Math.hypot(u[2 * k], u[2 * k + 1]));
  // Spannungen je Zelle; Randfaser aus den vier Gaußpunkten hochgerechnet
  let smax = 0, so = null; const sig = ek.map((e, z) => {
    const v = [], in4 = [0, 0, 0, 0]; for (const k of e) v.push(u[2 * k], u[2 * k + 1]);
    { const A = V.slice(8).map(r => [...r]); for (let i = 0; i < 4; i++) { let s = 0; for (let j = 0; j < 8; j++) s -= A[i][j] * v[j]; in4[i] = s / A[i][8 + i]; } }
    const al = [...v, ...in4], S = (r, s) => { const B = bmat(r, s), ep = B.map(b => b.reduce((q, y, i) => q + y * al[i], 0)); return [0, 1, 2].map(i => D[i][0] * ep[0] + D[i][1] * ep[1] + D[i][2] * ep[2]); };
    const g = []; for (const r of G2) for (const s of G2) g.push([r, s, S(r, s)]);
    if (zellen[z][2] > .85) for (const [r, s] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b, d] = S(r, s), vm = Math.sqrt(a * a - a * b + b * b + 3 * d * d); if (vm > smax) { smax = vm; so = [x0 + (zellen[z][0] + .5) * h, y0 + (zellen[z][1] + .5) * h]; } }
    return g;
  });

  // ---- Platte (ACM-Rechteck, 3 Freiheitsgrade je Knoten) ----
  const pot = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3], [3, 1], [1, 3]], ab = (n, k) => { let f = 1; for (let i = 0; i < k; i++) f *= n - i; return f; };
  const mon = (r, s, dr, ds) => pot.map(([a, b]) => a < dr || b < ds ? 0 : ab(a, dr) * ab(b, ds) * r ** (a - dr) * s ** (b - ds) * (2 / h) ** (dr + ds));
  const C = []; for (let k = 0; k < 4; k++) C.push(mon(X[k], Y[k], 0, 0), mon(X[k], Y[k], 1, 0), mon(X[k], Y[k], 0, 1));
  const I = C.map((z, i) => [...z, ...C.map((_, j) => +(i === j))]);
  for (let p = 0; p < 12; p++) { let b = p; for (let i = p; i < 12; i++) if (Math.abs(I[i][p]) > Math.abs(I[b][p])) b = i; [I[p], I[b]] = [I[b], I[p]]; const d = I[p][p]; for (let j = 0; j < 24; j++) I[p][j] /= d; for (let i = 0; i < 12; i++) if (i !== p) { const f = I[i][p]; if (f) for (let j = 0; j < 24; j++) I[i][j] -= f * I[p][j]; } }
  const form = m => { const a = new Float64Array(12); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) a[j] += m[i] * I[i][12 + j]; return a; };
  const d = E * t ** 3 / 12 / (1 - nu * nu), KP = Array.from({ length: 12 }, () => new Float64Array(12)), G3 = [[-Math.sqrt(.6), 5 / 9], [0, 8 / 9], [Math.sqrt(.6), 5 / 9]];
  const tor = opt.torsion ?? .8;                                                                      // dicke Leiste: weniger drillsteif als eine dünne Platte
  for (const [r, wr] of G3) for (const [s, ws] of G3) { const a = form(mon(r, s, 2, 0)), b = form(mon(r, s, 0, 2)), e = form(mon(r, s, 1, 1)), w = wr * ws * h * h / 4 * d; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) KP[i][j] += w * (a[i] * a[j] + b[i] * b[j] + nu * (a[i] * b[j] + b[i] * a[j]) + 2 * (1 - nu) * tor * e[i] * e[j]); }
  const gr = []; for (const r of G2) for (const s of G2) gr.push([form(mon(r, s, 1, 0)), form(mon(r, s, 0, 1))]);
  const n3 = nn * 3, KB = band(n3, bw * 3 + 2), KG = band(n3, bw * 3 + 2);
  ek.forEach((e, z) => { const g = zellen[z][2], fg = g * t * h * h / 4; for (let a = 0; a < 12; a++) { const na = e[a / 3 | 0]; if (fest[na] >= 0) continue; for (let b = 0; b < 12; b++) { const nb = e[b / 3 | 0], i = na * 3 + a % 3, j = nb * 3 + b % 3; if (fest[nb] >= 0 || j > i) continue; zu(KB, i, j, KP[a][b] * g); let s = 0; for (let k = 0; k < 4; k++) { const [gx, gy] = gr[k], S = sig[z][k][2]; s += S[0] * gx[a] * gx[b] + S[1] * gy[a] * gy[b] + S[2] * (gx[a] * gy[b] + gy[a] * gx[b]); } zu(KG, i, j, s * fg); } } });
  for (let k = 0; k < nn; k++) if (fest[k] >= 0) for (let i = 0; i < 3; i++) zu(KB, 3 * k + i, 3 * k + i, 1);
  const stabil = l => { const K = { ...KB, a: Float64Array.from(KB.a, (v, i) => v + l * KG.a[i]) }; return chol(K); };
  let lo = 0, hi = opt.max || 12; if (!stabil(hi)) for (let i = 0; i < 9; i++) { const m = lo ? Math.sqrt(lo * hi) : hi / 4; stabil(m) ? lo = m : hi = m; if (hi < .05) break; } else lo = hi;
  return { mom, knick: lo, sigma: smax, ort: so, weg, n: nn };
}

// ---------- Bewertung: am 3D-Festigkeitslöser abgeglichen (PLA, 4 Wände, 60 %, 10 Jahre Dauerlast, 23 °C) ----------
const DAUERFEST = 2.9, KNICK = .35, HALTER = 775, WEG = 2.5;
export function stabil({ polys, dicke, last, o, u, zug }) {
  const z = zug / 102, eb = [u, o].map(h => [0, h.hub - 4, h.z - h.d / 2 - 1, h.z + h.d / 2 + 1, h.z, h.nut]);
  const frei = fem(polys, dicke, last, eb);                  // Ring bzw. unterer Ring hängt nur an den Rippen, nimmt also keine Höhenkraft auf
  if (!frei) return null;
  const f = { biegung: DAUERFEST / frei.sigma / z, knick: KNICK * frei.knick / z, halter: HALTER * dicke / 7 / Math.max(1, ...frei.mom.map((m, i) => Math.abs(m) / Math.min(1, ((i ? o : u).steg ?? 7) / 7) ** 2)) / z };
  const art = Object.keys(f).reduce((a, b) => f[b] < f[a] ? b : a);
  return { f, art, faktor: f[art], weg: frei.weg * WEG * z, ort: frei.ort };
}
