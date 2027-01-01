// Statik der gewickelten Rippe: Verformung, Spannung und seitliches Ausknicken unter Fadenzug.
// Finite Elemente in der Rippenebene (4-Knoten-Scheibe mit Biegemoden, 4 mm Raster), Theorie 2. Ordnung.
// Die Fäden rechnen als Federn mit: Gibt die Rippe nach, lässt ihr Zug nach. Alle Rippen verformen sich gleich.
// Rechenwerte für gedrucktes PLA in N/mm²: direkt nach dem Wickeln und nach Jahren (Kriechen)
export const MODUL = { kurz: 2000, lang: 400 };

const G2 = [-1 / Math.sqrt(3), 1 / Math.sqrt(3)], X = [-1, 1, 1, -1], Y = [-1, -1, 1, 1], nu = .35;
const band = (n, b) => ({ n, b, w: b + 1, a: new Float64Array(n * (b + 1)) }), zu = (K, i, j, v) => { if (j <= i) K.a[i * K.w + j - i + K.b] += v; };
const chol = K => { const { n, b, w, a } = K; for (let i = 0; i < n; i++) for (let j = Math.max(0, i - b); j <= i; j++) { let s = a[i * w + j - i + b]; for (let k = Math.max(0, i - b, j - b), p = i * w + k - i + b, q = j * w + k - j + b; k < j; k++) s -= a[p++] * a[q++]; if (i === j) { if (!(s > 0)) return false; a[i * w + b] = Math.sqrt(s); } else a[i * w + j - i + b] = s / a[j * w + b]; } return true; };
const loes = (K, f) => { const { n, b, w, a } = K, x = Float64Array.from(f); for (let i = 0; i < n; i++) { let s = x[i]; for (let j = Math.max(0, i - b); j < i; j++) s -= a[i * w + j - i + b] * x[j]; x[i] = s / a[i * w + b]; } for (let i = n - 1; i >= 0; i--) { x[i] /= a[i * w + b]; for (let j = Math.max(0, i - b); j < i; j++) x[j] -= a[i * w + j - i + b] * x[i]; } return x; };
const mal = (K, x) => { const { n, b, w, a } = K, y = new Float64Array(n); for (let i = 0; i < n; i++) for (let j = Math.max(0, i - b); j <= i; j++) { const v = a[i * w + j - i + b]; y[i] += v * x[j]; if (i !== j) y[j] += v * x[i]; } return y; };
function gauss(A, b) { const n = b.length, M = A.map((r, i) => Float64Array.from([...r, b[i]])); for (let p = 0; p < n; p++) { let q = p; for (let i = p + 1; i < n; i++) if (Math.abs(M[i][p]) > Math.abs(M[q][p])) q = i; [M[p], M[q]] = [M[q], M[p]]; const d = M[p][p] || 1e-30; for (let i = p + 1; i < n; i++) { const f = M[i][p] / d; if (f) for (let j = p; j <= n; j++) M[i][j] -= f * M[p][j]; } } const x = new Float64Array(n); for (let i = n - 1; i >= 0; i--) { let s = M[i][n]; for (let j = i + 1; j < n; j++) s -= M[i][j] * x[j]; x[i] = s / (M[i][i] || 1e-30); } return x; }

// Elementmatrizen für E = 1, Dicke 1 und Kantenlänge h
function scheibe(h) {
  const c = 1 / (1 - nu * nu), D = [[c, c * nu, 0], [c * nu, c, 0], [0, 0, .5 / (1 + nu)]];
  const bmat = (r, s) => { const B = [[], [], []]; for (let k = 0; k < 4; k++) { const a = X[k] * (1 + Y[k] * s) / 2 / h, b = Y[k] * (1 + X[k] * r) / 2 / h; B[0].push(a, 0); B[1].push(0, b); B[2].push(b, a); } const p = -4 * r / h, q = -4 * s / h; B[0].push(p, 0, 0, 0); B[1].push(0, 0, 0, q); B[2].push(0, p, q, 0); return B; };
  const V = Array.from({ length: 12 }, () => new Float64Array(12)); for (const r of G2) for (const s of G2) { const B = bmat(r, s); for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) V[i][j] += B[a][i] * D[a][b] * B[b][j] * h * h / 4; }
  const H = V.map(z => Float64Array.from(z)); for (let p = 11; p > 7; p--) for (let i = 0; i < p; i++) { const f = H[i][p] / H[p][p]; for (let j = 0; j <= p; j++) H[i][j] -= f * H[p][j]; }
  const spannung = v => { const e = [0, 0, 0, 0], A = V.slice(8); for (let i = 0; i < 4; i++) { let s = 0; for (let j = 0; j < 8; j++) s -= A[i][j] * v[j]; e[i] = s / A[i][8 + i]; } const al = [...v, ...e]; return (r, s) => { const ep = bmat(r, s).map(b => b.reduce((q, y, i) => q + y * al[i], 0)); return [0, 1, 2].map(i => D[i][0] * ep[0] + D[i][1] * ep[1] + D[i][2] * ep[2]); }; };
  const gr = []; for (const r of G2) for (const s of G2) gr.push([X.map((x, k) => x * (1 + Y[k] * s) / 2 / h), Y.map((y, k) => y * (1 + X[k] * r) / 2 / h)]);
  return { H, spannung, gr };
}
function platte(h) {
  const pot = [[0, 0], [1, 0], [0, 1], [2, 0], [1, 1], [0, 2], [3, 0], [2, 1], [1, 2], [0, 3], [3, 1], [1, 3]], ab = (n, k) => { let f = 1; for (let i = 0; i < k; i++) f *= n - i; return f; };
  const mon = (r, s, dr, ds) => pot.map(([a, b]) => a < dr || b < ds ? 0 : ab(a, dr) * ab(b, ds) * r ** (a - dr) * s ** (b - ds) * (2 / h) ** (dr + ds)), C = []; for (let k = 0; k < 4; k++) C.push(mon(X[k], Y[k], 0, 0), mon(X[k], Y[k], 1, 0), mon(X[k], Y[k], 0, 1));
  const I = C.map((z, i) => [...z, ...C.map((_, j) => +(i === j))]); for (let p = 0; p < 12; p++) { let b = p; for (let i = p; i < 12; i++) if (Math.abs(I[i][p]) > Math.abs(I[b][p])) b = i; [I[p], I[b]] = [I[b], I[p]]; const d = I[p][p]; for (let j = 0; j < 24; j++) I[p][j] /= d; for (let i = 0; i < 12; i++) if (i !== p) { const f = I[i][p]; if (f) for (let j = 0; j < 24; j++) I[i][j] -= f * I[p][j]; } }
  const form = m => { const a = new Float64Array(12); for (let j = 0; j < 12; j++) for (let i = 0; i < 12; i++) a[j] += m[i] * I[i][12 + j]; return a; }, KP = Array.from({ length: 12 }, () => new Float64Array(12)), G3 = [[-Math.sqrt(.6), 5 / 9], [0, 8 / 9], [Math.sqrt(.6), 5 / 9]], d = 1 / 12 / (1 - nu * nu), tor = .8;
  for (const [r, wr] of G3) for (const [s, ws] of G3) { const a = form(mon(r, s, 2, 0)), b = form(mon(r, s, 0, 2)), e = form(mon(r, s, 1, 1)), w = wr * ws * h * h / 4 * d; for (let i = 0; i < 12; i++) for (let j = 0; j < 12; j++) KP[i][j] += w * (a[i] * a[j] + b[i] * b[j] + nu * (a[i] * b[j] + b[i] * a[j]) + 2 * (1 - nu) * tor * e[i] * e[j]); }
  const gr = []; for (const r of G2) for (const s of G2) gr.push([form(mon(r, s, 1, 0)), form(mon(r, s, 0, 1))]); return { KP, gr, wert: (r, s) => form(mon(r, s, 0, 0)) };
}

// folge: Reihenfolge, in der die Fäden gelegt werden. Jeder wird mit vollem Zug gelegt, frühere lassen nach, wenn die Rippe nachgibt
// d: { polys, dicke, F: [[x, z]], nach: [j], anzahl, zug (g), dehn (% bei 100 g), luft (rad, Spielwinkel im Steckschlitz), o, u, E: { kurz, lang } }
export function statik({ polys, dicke: t, F, nach, anzahl, zug, dehn = 2, luft = 0, o, u: un, E = MODUL, h = 4, ordnung2 = true, folge = null, nurKurz = false }) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const p of polys) for (const q of p) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
  const nx = Math.ceil((x1 - x0) / h), ny = Math.ceil((y1 - y0) / h), m = 4, anteil = new Float64Array(nx * ny);
  for (let r = 0; r < ny * m; r++) {
    const y = y0 + (r + .5) * h / m, s = []; for (const p of polys) for (let i = 0, j = p.length - 1; i < p.length; j = i++) if ((p[i][1] > y) !== (p[j][1] > y)) s.push(p[j][0] + (y - p[j][1]) / (p[i][1] - p[j][1]) * (p[i][0] - p[j][0])); s.sort((a, b) => a - b);
    for (let k = 0; k + 1 < s.length; k += 2) for (let c = Math.max(0, Math.floor((s[k] - x0) / h)); c < nx && x0 + c * h < s[k + 1]; c++) anteil[(r / m | 0) * nx + c] += Math.max(0, Math.min(s[k + 1], x0 + (c + 1) * h) - Math.max(s[k], x0 + c * h)) / h / m;
  }
  const zellen = [], nr = new Int32Array((nx + 1) * (ny + 1)).fill(-1), N = (i, j) => j * (nx + 1) + i;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) if (anteil[j * nx + i] > .12) { zellen.push([i, j, Math.min(1, anteil[j * nx + i])]); for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 1]]) nr[N(i + a, j + b)] = 0; }
  let nn = 0; const ort = []; for (let k = 0; k < nr.length; k++) if (nr[k] === 0) { nr[k] = nn++; ort.push([x0 + k % (nx + 1) * h, y0 + (k / (nx + 1) | 0) * h]); }
  const ek = zellen.map(([i, j]) => [nr[N(i, j)], nr[N(i + 1, j)], nr[N(i + 1, j + 1)], nr[N(i, j + 1)]]); let bw = 0; for (const e of ek) bw = Math.max(bw, Math.max(...e) - Math.min(...e));
  const halter = [un, o], fest = ort.map(q => halter.findIndex(b => q[0] <= b.hub - 4 && q[1] >= b.z - b.d / 2 - 1 && q[1] <= b.z + b.d / 2 + 1)); if (!fest.includes(0) || !fest.includes(1)) return null;
  const S = scheibe(h), P = platte(h), nd = 2 * nn;

  // Fäden: Richtung im Feld, Verteilung auf Knoten, Federsteifigkeit
  const al = 2 * Math.PI / anzahl, c = Math.cos(al), si = Math.sin(al), T0 = zug / 102, n = F.length;
  const lage = F.map(([px, py]) => { let bz = -1, bd = 1e9; zellen.forEach(([i, j, g], z) => { if (g < .3) return; const q = Math.hypot(x0 + (i + .5) * h - px, y0 + (j + .5) * h - py); if (q < bd) { bd = q; bz = z; } }); const [i, j] = zellen[bz], r = Math.max(-1, Math.min(1, (px - x0 - i * h) / h * 2 - 1)), s = Math.max(-1, Math.min(1, (py - y0 - j * h) / h * 2 - 1)); return { z: bz, r, s, kn: ek[bz].map((k, q) => [k, (1 + X[q] * r) * (1 + Y[q] * s) / 4]) }; });
  const faden = F.map((a, i) => { const b = F[nach[i]], dx = b[0] * c - a[0], dz = b[1] - a[1], L = Math.hypot(dx, b[0] * si, dz), f = new Map(), add = (q, fx, fz) => { for (const [k, w] of q.kn) { f.set(2 * k, (f.get(2 * k) || 0) + w * fx); f.set(2 * k + 1, (f.get(2 * k + 1) || 0) + w * fz); } }; const ax = dx / L, az = dz / L, bx = (a[0] * c - b[0]) / L, bz = -dz / L; add(lage[i], ax, az); add(lage[nach[i]], bx, bz); return { f: [...f], k: .981 / (Math.max(.05, dehn) / 100 * L), i, j: nach[i], ax, bx }; });
  const inn = (f, u) => { let s = 0; for (const [d, v] of f) s += v * u[d]; return s; };

  // Vorgegebene Bewegungen: Höhe des schwebenden Rings, Drehung im Spiel der beiden Steckschlitze
  const bew = [0, 1, 2].map(k => { const u = new Float64Array(nd); fest.forEach((f, i) => { if (k === 0 && f === 1) u[2 * i + 1] = 1; if (k > 0 && f === k - 1) { u[2 * i] = -(ort[i][1] - halter[f].z); u[2 * i + 1] = ort[i][0] - halter[f].nut; } }); return u; });
  const voll = (u, Em, sig) => { const y = new Float64Array(nd); ek.forEach((e, z) => { const g = zellen[z][2] * t, v = []; for (const k of e) v.push(u[2 * k], u[2 * k + 1]); for (let a = 0; a < 8; a++) { let s = 0; for (let b = 0; b < 8; b++) s += S.H[a][b] * v[b]; y[2 * e[a >> 1] + (a & 1)] += s * g * Em; } if (sig) for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) { const w = geo1(z, a, b, sig) * g; y[2 * e[a]] += w * v[2 * b]; y[2 * e[a] + 1] += w * v[2 * b + 1]; } }); return y; };
  const geo1 = (z, a, b, sig) => { let s = 0; for (let k = 0; k < 4; k++) { const [gx, gy] = S.gr[k], q = sig[z][k]; s += q[0] * gx[a] * gx[b] + q[1] * gy[a] * gy[b] + q[2] * (gx[a] * gy[b] + gy[a] * gx[b]); } return s * h * h / 4; };
  const last = (y, minus) => { const r = [0, 0, 0]; fest.forEach((f, i) => { if (f < 0) return; const rx = y[2 * i] - (minus?.get(2 * i) || 0), ry = y[2 * i + 1] - (minus?.get(2 * i + 1) || 0); if (f === 1) r[0] += ry; r[1 + f] += (ort[i][0] - halter[f].nut) * ry - (ort[i][1] - halter[f].z) * rx; }); return r; };      // Auflagerkräfte: Höhenkraft am Ring, Momente in den Schlitzen

  const gruppen = []; if (folge?.length === n) { const g = Math.ceil(n / 16); for (let i = 0; i < n; i += g) gruppen.push(folge.slice(i, i + g)); } else gruppen.push(faden.map((_, i) => i));
  let ruhe = new Float64Array(n);                                    // Annäherung der Fadenenden, bei der jeder Faden genau den Wickelzug hat
  function fall(Em, wickeln) {
    let sig = null, erg = null, instabil = false;
    for (let it = 0; it < (ordnung2 ? 4 : 1); it++) {
      const K = band(nd, bw * 2 + 1); ek.forEach((e, z) => { const g = zellen[z][2] * t; for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) { const ka = e[a >> 1], kb = e[b >> 1]; if (fest[ka] >= 0 || fest[kb] >= 0) continue; const i = ka * 2 + (a & 1), j = kb * 2 + (b & 1); if (j > i) continue; zu(K, i, j, (S.H[a][b] * Em + (sig && (a & 1) === (b & 1) ? geo1(z, a >> 1, b >> 1, sig) : 0)) * g); } });
      for (let k = 0; k < nn; k++) if (fest[k] >= 0) { zu(K, 2 * k, 2 * k, 1); zu(K, 2 * k + 1, 2 * k + 1, 1); }
      if (!chol(K)) { instabil = true; break; }
      const frei = f => { for (let k = 0; k < nn; k++) if (fest[k] >= 0) f[2 * k] = f[2 * k + 1] = 0; return f; };
      const C = faden.map(q => { const f = new Float64Array(nd); for (const [d, v] of q.f) f[d] += v; return loes(K, frei(f)); }), A = bew.map(b => { const y = voll(b, Em, sig).map(v => -v), u = loes(K, frei(y)); return u.map((v, i) => v + b[i]); });
      const RC = faden.map((q, i) => last(voll(C[i], Em, sig), new Map(q.f))), RA = A.map(a => last(voll(a, Em, sig))), GC = faden.map(q => C.map(u => inn(q.f, u))), GA = faden.map(q => A.map(u => inn(q.f, u)));
      // Fadenkräfte und Bewegungen gemeinsam lösen; schlaffe Fäden und ausgenutztes Spiel nachziehen
      let x; const loese = (da, neue) => {
        const schlaff = new Set(), fix = [null, luft ? null : 0, luft ? null : 0];
        for (let r = 0; r < 12; r++) {
          const M = [], b = [], eins = i => Array.from({ length: n + 3 }, (_, j) => +(i === j));
          for (let i = 0; i < n; i++) { if (!da.has(i) || schlaff.has(i)) { M.push(eins(i)); b.push(0); continue; } if (neue?.has(i)) { M.push(eins(i)); b.push(T0); continue; } const k = faden[i].k; M.push([...GC[i].map((v, j) => k * v + (i === j ? 1 : 0)), ...GA[i].map(v => k * v)]); b.push(T0 + k * ruhe[i]); }
          for (let e = 0; e < 3; e++) { if (fix[e] !== null) { M.push(eins(n + e)); b.push(fix[e]); } else { M.push([...RC.map(v => v[e]), ...RA.map(v => v[e])]); b.push(0); } }
          x = gauss(M, b); let neu = false; for (let i = 0; i < n; i++) if (x[i] < -1e-6 && !schlaff.has(i)) { schlaff.add(i); neu = true; } for (const e of [1, 2]) if (fix[e] === null && Math.abs(x[n + e]) > luft) { fix[e] = Math.sign(x[n + e]) * luft; neu = true; } if (!neu) break;
        }
      };
      const da = new Set(); if (wickeln) for (const g of gruppen) { for (const i of g) da.add(i); loese(da, new Set(g)); for (const i of g) { let e = 0; for (let j = 0; j < n; j++) e += GC[i][j] * x[j]; for (let j = 0; j < 3; j++) e += GA[i][j] * x[n + j]; ruhe[i] = e; } }
      else loese(new Set(faden.keys()));
      const u = new Float64Array(nd); for (let i = 0; i < n; i++) if (x[i]) for (let d = 0; d < nd; d++) u[d] += x[i] * C[i][d]; for (let e = 0; e < 3; e++) for (let d = 0; d < nd; d++) u[d] += x[n + e] * A[e][d];
      const neuSig = [], vm = new Float64Array(ek.length); let max = 0, wo = null;
      ek.forEach((e, z) => { const v = []; for (const k of e) v.push(u[2 * k], u[2 * k + 1]); const sp = S.spannung(v), g = []; for (const r of G2) for (const s of G2) g.push(sp(r, s).map(q => q * Em)); neuSig.push(g); let w = 0; for (const [r, s] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { const [a, b, d] = sp(r, s); w = Math.max(w, Em * Math.sqrt(a * a - a * b + b * b + 3 * d * d)); } vm[z] = w; if (zellen[z][2] > .85 && w > max) { max = w; wo = [x0 + (zellen[z][0] + .5) * h, y0 + (zellen[z][1] + .5) * h]; } });
      const lasten = new Map(); faden.forEach((q, i) => { for (const [d, v] of q.f) lasten.set(d, (lasten.get(d) || 0) + v * x[i]); }); const mom = last(voll(u, Em, sig), lasten).slice(1);
      const weg = Math.max(...ort.map((_, k) => Math.hypot(u[2 * k], u[2 * k + 1]))); const alt = erg?.weg; erg = { u, vm, max, wo, weg, mom, ring: x[n], T: Array.from(x.slice(0, n)), dreh: [x[n + 1], x[n + 2]], sig: neuSig }; sig = neuSig; if (alt && Math.abs(alt - weg) < .01 * weg) break; if (weg > 150) { instabil = true; break; }
    }
    if (!erg) return { instabil: true };
    if (nurKurz) return erg;
    // Seitliches Ausknicken: alle Rippen kippen in dieselbe Richtung. Der nach innen gerichtete Zug dreht mit und stützt etwas
    const n3 = nn * 3, KB = band(n3, bw * 3 + 2), KG = band(n3, bw * 3 + 2), Ek = Em * .875;
    ek.forEach((e, z) => { const g = zellen[z][2], kb = g * Ek * t ** 3, fg = g * t * h * h / 4; for (let a = 0; a < 12; a++) { const na = e[a / 3 | 0]; if (fest[na] >= 0) continue; for (let b = 0; b < 12; b++) { const nb = e[b / 3 | 0], i = na * 3 + a % 3, j = nb * 3 + b % 3; if (fest[nb] >= 0 || j > i) continue; zu(KB, i, j, P.KP[a][b] * kb); let s = 0; for (let k = 0; k < 4; k++) { const [gx, gy] = P.gr[k], q = erg.sig[z][k]; s += q[0] * gx[a] * gx[b] + q[1] * gy[a] * gy[b] + q[2] * (gx[a] * gy[b] + gy[a] * gx[b]); } zu(KG, i, j, s * fg); } } });
    for (let k = 0; k < nn; k++) if (fest[k] >= 0) for (let i = 0; i < 3; i++) zu(KB, 3 * k + i, 3 * k + i, 1);
    const Fx = new Float64Array(n); faden.forEach((q, i) => { Fx[q.i] += q.ax * erg.T[i]; Fx[q.j] += q.bx * erg.T[i]; });
    lage.forEach((q, i) => { const f = P.wert(q.r, q.s), e = ek[q.z], s = -Fx[i] / F[i][0]; for (let a = 0; a < 12; a++) for (let b = 0; b < 12; b++) { const na = e[a / 3 | 0], nb = e[b / 3 | 0]; if (fest[na] < 0 && fest[nb] < 0) zu(KG, na * 3 + a % 3, nb * 3 + b % 3, s * f[a] * f[b]); } });
    const probe = l => { const K = { ...KB, a: Float64Array.from(KB.a, (v, i) => v + l * KG.a[i]) }; return chol(K) ? K : null; };
    let lo = 0, hi = 12, K = probe(hi), gut = K; if (!K) for (let i = 0; i < 11; i++) { const q = lo ? Math.sqrt(lo * hi) : hi / 4; K = probe(q); if (K) { lo = q; gut = K; } else hi = q; if (hi < .03) break; } else lo = hi;
    let w = null; if (gut && lo < 12) { let x = Float64Array.from({ length: n3 }, (_, i) => i % 3 ? 0 : fest[i / 3] >= 0 ? 0 : 1); for (let i = 0; i < 9; i++) { const y = mal(KG, x).map(v => -v); for (let k = 0; k < nn; k++) if (fest[k] >= 0) y[3 * k] = y[3 * k + 1] = y[3 * k + 2] = 0; x = loes(gut, y); let g = 0; for (let k = 0; k < nn; k++) g = Math.abs(x[3 * k]) > Math.abs(g) ? x[3 * k] : g; x = x.map(v => v / (g || 1)); } w = Float32Array.from({ length: nn }, (_, k) => x[3 * k]); }
    const { sig: _, ...rest } = erg; return { ...rest, u: Float32Array.from(erg.u), vm: Float32Array.from(erg.vm), instabil, knick: lo, kipp: w };
  }
  return { h, x0, y0, nx, ny, nr, ort, zellen, ek, T0, kurz: fall(E.kurz, true), lang: nurKurz ? null : fall(E.lang, false) };
}
// Verschiebung an einem beliebigen Punkt der Rippe, auch knapp außerhalb (Zähne zwischen den Rillen)
export function verschiebung(g, feld, breite = 2) {
  const { h, x0, y0, nx, ny, nr } = g, innen = (x, y) => { const i = Math.max(0, Math.min(nx - 1, Math.floor((x - x0) / h))), j = Math.max(0, Math.min(ny - 1, Math.floor((y - y0) / h))), k = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => nr[b * (nx + 1) + a]); return k.every(v => v >= 0) ? [i, j, k] : null; };
  return (x, y) => {
    let q = innen(x, y); if (!q) { let bd = 1e9; for (const [i, j] of g.zellen) { const d = Math.hypot(x0 + (i + .5) * h - x, y0 + (j + .5) * h - y); if (d < bd) { bd = d; q = [i, j, [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => nr[b * (nx + 1) + a])]; } } }
    const [i, j, k] = q, r = (x - x0 - i * h) / h * 2 - 1, s = (y - y0 - j * h) / h * 2 - 1, a = new Array(breite).fill(0); k.forEach((n, p) => { const w = (1 + X[p] * r) * (1 + Y[p] * s) / 4; for (let d = 0; d < breite; d++) a[d] += w * feld[n * breite + d]; }); return a;
  };
}

// ---------- Bewertung: Sicherheit auf Dauer (PLA, 4 Wände, 60 %, 23 °C) ----------
export const DAUERFEST = 2.9; const HALTER = 775;
export function bewerte(d) {
  const x = statik(d); if (!x?.lang?.u) return x ? { f: { knick: .05, biegung: .05, halter: .05 }, art: 'knick', faktor: .05, weg: 99, ort: [0, 0], statik: null } : null;
  const l = x.lang, f = { biegung: DAUERFEST / Math.max(.01, l.max), knick: l.knick, halter: HALTER * d.dicke / 7 / Math.max(1, ...l.mom.map((m, i) => Math.abs(m) / Math.min(1, ((i ? d.o : d.u).steg ?? 7) / 7) ** 2)) }; if (l.instabil) f.biegung = Math.min(f.biegung, .5);
  const art = Object.keys(f).reduce((a, b) => f[b] < f[a] ? b : a); return { f, art, faktor: f[art], weg: l.weg, ort: l.wo, statik: x };
}
// Fadenzug suchen, der die an der echten Lampe gemessene Verformung ergibt. was: 'unten' | 'oben' (nach innen) | 'hoehe'
export const messwert = (x, was, f = x.kurz) => { if (was === 'hoehe') return -f.ring; const mitte = x.y0 + x.ny * x.h / 2; let m = -1e9; x.ort.forEach((p, k) => { if ((p[1] < mitte) === (was === 'unten')) m = Math.max(m, -f.u[2 * k]); }); return m; };
export function kalibriere(d, was, mm) {
  const wert = z => { const x = statik({ ...d, zug: z, nurKurz: true }); return x?.kurz?.u ? messwert(x, was) : 1e3; }, v = was === 'hoehe' ? Math.sign(wert(100)) || 1 : 1; let a = 20, b = 800; if (v * wert(b) < mm) return { zug: null, hoechstens: Math.max(0, v * wert(b)) };
  for (let i = 0; i < 9; i++) { const m = (a + b) / 2; v * wert(m) < mm ? a = m : b = m; } return { zug: Math.round((a + b) / 20) * 10 };
}
// Netz so unterteilen, dass keine Kante länger als L ist (damit sich flache Flächen sichtbar biegen und einfärben lassen)
export function verfeinert(mesh, L) {
  const v = Array.from(mesh.v); let f = Array.from(mesh.i); const lang = (a, b) => Math.hypot(v[3 * a] - v[3 * b], v[3 * a + 1] - v[3 * b + 1], v[3 * a + 2] - v[3 * b + 2]) > L;
  for (let r = 0; r < 8; r++) {
    const mitte = new Map(), m = (a, b) => { if (!lang(a, b)) return -1; const k = a < b ? a * 4194304 + b : b * 4194304 + a; let q = mitte.get(k); if (q === undefined) { q = v.length / 3; for (let d = 0; d < 3; d++) v.push((v[3 * a + d] + v[3 * b + d]) / 2); mitte.set(k, q); } return q; }, g = [];
    for (let t = 0; t < f.length; t += 3) { let p = [f[t], f[t + 1], f[t + 2]], q = [m(p[0], p[1]), m(p[1], p[2]), m(p[2], p[0])]; const n = q.filter(x => x >= 0).length; if (!n) { g.push(...p); continue; }
      if (n === 3) { g.push(p[0], q[0], q[2], q[0], p[1], q[1], q[2], q[1], p[2], q[0], q[1], q[2]); continue; }
      while (!(q[0] >= 0 && (n === 1 || q[1] >= 0))) { p = [p[1], p[2], p[0]]; q = [q[1], q[2], q[0]]; } if (n === 1) g.push(p[0], q[0], p[2], q[0], p[1], p[2]); else g.push(q[0], p[1], q[1], p[0], q[0], p[2], q[0], q[1], p[2]); }
    f = g; if (!mitte.size) break;
  } return { v: Float32Array.from(v), i: Uint32Array.from(f) };
}
const STUFEN = [[38, 92, 168], [60, 160, 175], [120, 185, 90], [240, 200, 50], [214, 52, 36]];
export const farbton = x => { const q = Math.max(0, Math.min(.9999, x)) * 4, i = Math.floor(q); return STUFEN[i].map((a, k) => a + (STUFEN[i + 1][k] - a) * (q - i)); };
