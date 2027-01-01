// Wolle und Kordel: Material, Farbarten, Farbverlauf entlang der aufgewickelten Länge
export const MATERIAL = [                                     // Schlüssel, Name, g je m bei 1,5 mm, Hinweis
  ['baumwolle', 'Baumwollkordel', 1.1, ''], ['wolle', 'Schurwolle', .6, 'Wolle dehnt sich: gleichmäßig und ohne zu ziehen wickeln, nach einem Tag nachspannen.'],
  ['acryl', 'Acrylgarn', .5, 'Acryl dehnt sich und wird bei Wärme weich: nur LED, Abstand zur Birne einhalten.'], ['mischung', 'Baumwolle-Acryl (z. B. Bobbel)', .75, ''],
  ['leinen', 'Leinen', 1.05, ''], ['jute', 'Jute', .95, 'Jute fusselt: Fusseln vor dem ersten Einschalten von Birne und Fassung entfernen.'], ['papier', 'Papiergarn', .9, 'Papiergarn nicht knicken und trocken halten.']];
export const ARTEN = [['uni', 'Einfarbig'], ['verlauf', 'Farbverlauf'], ['streifen', 'Selbststreifend'], ['bunt', 'Mehrfarbig, kurze Abschnitte'], ['meliert', 'Meliert'], ['zwirn', 'Mehrfarbig verzwirnt']];
export const PALETTEN = [['natur', 'Natur', ['#f4ecda', '#d9c3a0', '#a98a63']], ['abend', 'Abendrot', ['#f7c873', '#e8743b', '#b3304a', '#4b2352']], ['meer', 'Meer', ['#dff1ee', '#6fb9b4', '#23708a', '#152f4e']], ['wald', 'Wald', ['#e5e3b6', '#9db068', '#4f7a45', '#25402f']], ['beere', 'Beere', ['#f6dfe3', '#dd8ba6', '#a33a6c', '#4d1e45']], ['regenbogen', 'Regenbogen', ['#d93a3a', '#f0922e', '#f3d33f', '#4fa653', '#2f7bc4', '#7a4aa0']], ['grau', 'Graphit', ['#f2f1ee', '#a9a8a6', '#4b4a4a']]];
const START = { uni: [0, 1], verlauf: [20, 2], streifen: [8, 2], bunt: [.8, 3], meliert: [.5, 2], zwirn: [1, 2] };        // Länge bis zur Wiederholung, Mindestzahl Farben
export const garnStart = { wMat: 'baumwolle', wArt: 'uni', wFarben: ['#f4ecda'], wRapport: 20, wGanz: true, wLauf: 50 };
export function garnArt(s, art) { const [r, n] = START[art]; s.wArt = art; if (r) s.wRapport = r; if (s.wFarben.length < n) s.wFarben = [...PALETTEN[1][2]].slice(0, Math.max(n, art === 'zwirn' ? 2 : 4)); }
export function garnSaeubern(s, o) {
  if (MATERIAL.some(m => m[0] === o.wMat)) s.wMat = o.wMat; if (ARTEN.some(a => a[0] === o.wArt)) s.wArt = o.wArt; s.wGanz = o.wGanz !== false;
  const f = Array.isArray(o.wFarben) ? o.wFarben.filter(x => /^#[0-9a-f]{6}$/i.test(x)).slice(0, 8) : []; s.wFarben = f.length ? f : [...garnStart.wFarben]; if (s.wFarben.length < START[s.wArt][1]) s.wArt = 'uni';
}
export const garnGewicht = s => MATERIAL.find(m => m[0] === s.wMat)[2] * (s.kordel / 1.5) ** 2;       // g je m
export const garnHinweis = s => MATERIAL.find(m => m[0] === s.wMat)[3];
export const garnName = s => `${MATERIAL.find(m => m[0] === s.wMat)[1]}, ${ARTEN.find(a => a[0] === s.wArt)[1].toLowerCase()}`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), misch = (a, b, f) => a.map((x, i) => x + (b[i] - x) * f);
// Farbband mit n Bildpunkten über eine Wiederholung (oder die ganze Kordel), RGBA
export function farbband(s, n = 1024) {
  const F = s.wFarben.map(rgb), k = F.length, d = new Uint8Array(n * 4); let z = 11; const zufall = () => (z = z * 16807 % 2147483647) / 2147483647;
  const ganz = s.wArt === 'verlauf' && s.wGanz; let grenzen = null;
  if (s.wArt === 'bunt') { const l = Array.from({ length: k * 3 }, () => .5 + zufall()), g = l.reduce((a, b) => a + b); let x = 0; grenzen = l.map((q, i) => (x += q / g, [x, F[(i * (k > 3 ? 2 : 1) + (i / k | 0)) % k]])); }
  let rest = 0, ton = F[0];
  for (let i = 0; i < n; i++) {
    const u = (i + .5) / n; let c = F[0];
    if (s.wArt === 'verlauf') { const x = ganz ? u * (k - 1) : u * k, a = Math.floor(x); c = misch(F[a % k], F[(a + 1) % k], x - a); }
    else if (s.wArt === 'streifen') c = F[Math.floor(u * k)]; else if (grenzen) c = (grenzen.find(g => u <= g[0]) || grenzen.at(-1))[1];
    else if (s.wArt === 'meliert') { if (rest-- <= 0) { rest = 1 + zufall() * 5; ton = misch(F[Math.floor(zufall() * k)], F[Math.floor(zufall() * k)], zufall()); } c = ton; }
    d.set([...c.map(Math.round), 255], i * 4);
  }
  return d;
}
export const garnWiederholung = (s, laenge) => s.wArt === 'verlauf' && s.wGanz ? Math.max(.1, laenge) : s.wRapport;      // m
