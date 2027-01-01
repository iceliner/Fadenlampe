// Gemeinsamer Sockel der Tischlampen: mehrere Bauarten, in Höhe und Form einstellbar. Alle drucken kopfüber ohne Stützen.
import { deck, halter, glatt, bauen, kopfueber } from '../geo.js';

// Neue Bauart: hier eintragen, in linie() das Außenprofil und bei Bedarf in sockelTeil() den Aufbau ergänzen
export const SOCKEL = [['korb', 'Geschwungen'], ['zylinder', 'Zylinder'], ['kegel', 'Kegel'], ['stufen', 'Stufen'], ['saeule', 'Säule, gerillt'], ['vieleck', 'Vieleck'], ['lamellen', 'Lamellen'], ['beine', 'Beine']];
export const sockelRegler = [
  ['sockel', 'sFuss', 'Fuß ausstellen', -10, 30, 1, 'mm', 0], ['sockel', 'sTaille', 'Taille einziehen', -12, 20, 1, 'mm', 0], ['sockel', 'sWand', 'Wandstärke', 3, 8, .5, 'mm', 4.5],
  ['sockel', 'sEcken', 'Ecken', 4, 12, 1, '', 6], ['sockel', 'sBeine', 'Anzahl Beine', 3, 8, 1, '', 3], ['sockel', 'sBeinD', 'Beindicke', 10, 24, 1, 'mm', 15],
  ['sockel', 'staebe', 'Stäbe im Sockel', 5, 32, 1, '', 18], ['sockel', 'sFenster', 'Fensterbreite (0 = zu)', 0, 30, .5, 'mm', 17]];
const ZEIGT = { korb: ['sFuss', 'sTaille', 'sWand', 'staebe', 'sFenster'], zylinder: ['sWand', 'staebe', 'sFenster'], kegel: ['sFuss', 'sWand', 'staebe', 'sFenster'], stufen: ['sFuss', 'sWand', 'staebe', 'sFenster'], saeule: ['sFuss', 'sWand', 'staebe'], vieleck: ['sFuss', 'sEcken', 'sWand', 'sFenster'], lamellen: ['sFuss', 'sTaille', 'sWand', 'staebe'], beine: ['sFuss', 'sBeine', 'sBeinD'] };
export const sockelVerborgen = s => sockelRegler.map(r => r[1]).filter(k => !ZEIGT[s.sArt].includes(k));
export const sockelTitel = s => ({ staebe: { saeule: 'Anzahl Rillen', lamellen: 'Anzahl Lamellen' }[s.sArt] || 'Stäbe im Sockel' });

const hoehe = (s, z) => z <= 10 ? z : z <= 110 ? 10 + (z - 10) * (deck(s) - 40) / 100 : z + deck(s) - 140;   // Urmaß ist 140 mm, Fuß und Deckbereich bleiben
const profil = (s, p) => { const dr = halter(s).dr; return p.map(([r, z]) => [r + dr, hoehe(s, z)]); };
const aussen = s => [[76, 134], [69 - .6 * s.sTaille, 110], [65 - s.sTaille, 84], [70 - .7 * s.sTaille + .2 * s.sFuss, 48], [84 + s.sFuss, 10]];
const eck = s => Math.cos(Math.PI / s.sEcken);
const bein = s => { const h = halter(s).u, D = deck(s); return { ro: h.nut - 1 - s.sBeinD / 2, ru: 84 + s.sFuss + halter(s).dr - s.sBeinD * .4, zo: D - s.uH, du: s.sBeinD * .8 }; };
// Außenprofil [[Radius, Höhe], ...] von oben bis 10 mm über dem Boden
function linie(s) {
  const { dr } = halter(s), zo = hoehe(s, 134), r = 76 + dr, ru = 84 + s.sFuss + dr;
  switch (s.sArt) {
    case 'zylinder': return [[r, zo], [r, 10]];
    case 'kegel': return [[r, zo], [ru + 8, 10]];
    case 'stufen': { const w = Math.max(1.5, Math.min((ru + 8 - r) / 3, .32 * (deck(s) - 40) - 5)), l = [[r, zo]]; for (const [i, z] of [98, 66, 34].entries()) { const a = hoehe(s, z); l.push([r + i * w, a], [r + (i + 1) * w, a - w]); } l.push([r + 3 * w, 10]); return l; }
    case 'saeule': { const d = Math.max(0, ru - r), e = Math.min(d, deck(s) - 50); return d ? [[r, zo], [r, 10 + e], [ru, 10]] : [[r, zo], [r, 10]]; }
    case 'vieleck': return [[r / eck(s), zo], [(ru + 2) / eck(s), 10]];
    case 'beine': { const b = bein(s); return [[b.ro + s.sBeinD / 2, b.zo], [b.ru + b.du / 2, 10]]; }
    default: return glatt(profil(s, aussen(s)));
  }
}
export const sockelForm = s => { const l = linie(s); return [...l, [l.at(-1)[0], 0]]; };
export const sockelFuss = s => { const r = linie(s).at(-1)[0]; return s.sArt === 'beine' ? r * Math.cos(Math.PI / s.sBeine) : s.sArt === 'vieleck' ? r * eck(s) : r; };      // Kippkante
// Umrisse für die Seitenansichten, wenn der Sockel kein geschlossener Körper ist
export function sockelBild(s) {
  if (s.sArt !== 'beine') return null; const b = bein(s), D = deck(s), R = halter(s).u.ra + 2, q = (x0, x1, f = 1) => [[x0 - s.sBeinD / 2, b.zo], [x0 + s.sBeinD / 2, b.zo], [x1 + b.du / 2, 0], [x1 - b.du / 2, 0]];
  return [[[-R, D], [R, D], [R, b.zo], [-R, b.zo]], q(b.ro, b.ru), q(-b.ro * .5, -b.ru * .5), ...(s.sBeine > 3 ? [q(-b.ro, -b.ru), q(b.ro * .5, b.ru * .5)] : [q(-b.ro * .5, -b.ru * .5)])];
}
// Fenster nur so breit, dass die Stäbe mindestens 4 mm behalten
const fensterZahl = s => s.sArt === 'vieleck' ? s.sEcken : s.staebe;
const fensterBreite = s => { if (!ZEIGT[s.sArt].includes('sFenster')) return 0; const r = Math.min(...linie(s).map(q => q[0])) * (s.sArt === 'vieleck' ? eck(s) : 1) - s.sWand, w = Math.min(s.sFenster, (2 * Math.PI * r / fensterZahl(s) - 4) / .82); return w < 3 ? 0 : w; };
const binder = (k, s, ri, ya) => [-1, 1].map(x => k.quader(x * (s.kabel / 2 + 5) - 1.1, x * (s.kabel / 2 + 5) + 1.1, ri - 17, ya + 16, 6.5, 11.5));     // Kabelbinder als Zugentlastung

export const sockelTeil = s => bauen(k => {
  const D = deck(s), { dr, u } = halter(s), W = s.sWand;
  if (s.sArt === 'beine') {                                         // Deckscheibe auf schrägen Beinen, möglichst zwischen den Rippen
    const b = bein(s), lage = Math.PI / s.anzahl, platte = k.minus(k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], [76 + dr, b.zo], [0, b.zo]]), k.deck(s));
    const beine = k.ring(k.huelle([k.zylinder(s.sBeinD, b.zo - .5, b.zo + .01, b.ro), k.zylinder(b.du, 0, 1, b.ru)]), s.sBeine, lage);
    return k.minus(k.plus([platte, k.minus(k.plus([k.plus(beine), ...k.ring(k.zylinder(s.sBeinD, b.zo - .5, b.zo + Math.min(2, s.uH / 2), b.ro), s.sBeine, lage)]), k.schlitze(s))]), [k.zylinder(s.fassung, 0, D + 8)]);
  }
  if (s.sArt === 'lamellen') {                                      // Rohr um die Fassung, daran stehende Platten
    const rt = s.fassung / 2 + 11 + W, tw = Math.max(3, W * .8), n = Math.min(s.staebe, Math.floor(2 * Math.PI * rt / (tw + 5))), A = linie(s);
    const rohr = k.dreh([[rt, D - 1], [rt, 0], [rt - W, 0], [rt - W, D - 1]]), platte = k.laengs([[rt - 1, D - 1], ...A.map(p => [Math.min(p[0], 76 + dr + Math.max(0, p[0] - 76 - dr)), p[1]]), [A.at(-1)[0], 0], [rt - 1, 0]], tw);
    const scheibe = k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], [76 + dr, D - 5], [0, D - 5]]);
    return k.minus(k.plus([scheibe, rohr, ...k.ring(platte, n, Math.PI / n), ...k.decke(s)]), [...k.deck(s), ...k.kabel(s.kabel, rt, rt - W - .1), ...binder(k, s, rt - W, rt)]);
  }
  const A = linie(s), korb = s.sArt === 'korb', viel = s.sArt === 'vieleck', c = viel ? eck(s) : 1, w = (W + (s.sArt === 'saeule' ? 1.5 : 0)) / c, yr = A.at(-1)[0], ri = yr - w - (korb ? 2 : 0);
  const a0 = aussen(s), innen = korb ? glatt(profil(s, [[a0[4][0] - W - 2, 10], [a0[3][0] - W, 48], [a0[2][0] - W, 84], [a0[1][0] - W, 110], [76 - W, 135]])) : [...A.map(([r, z]) => [r - w, z]).reverse()];
  let koerper;
  if (viel) { koerper = k.plus([k.dreh([[0, D - .5], [A[0][0], D - .5], ...A, [yr, 1], [yr - 1, 0], [ri, 0], ...innen, [0, D - 5]], s.sEcken).rotate(0, 0, 90 - 180 / s.sEcken), k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], [76 + dr, D - 5], [0, D - 5]])]); }
  else koerper = k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], ...A, [yr, 1], [yr - 1, 0], [ri, 0], ...innen, [0, D - 5]]);
  const weg = [], ya = yr * c, yi = ri * c - .1, f = fensterBreite(s) / 17, tief = Math.max(4, Math.min(40, Math.min(...A.map(p => p[0])) * c - W - 8));
  if (f) weg.push(...k.ring(k.radial([[-5.5 * f, D - 29], [5.5 * f, D - 29], [8.5 * f, 27], [0, 17], [-8.5 * f, 27]], tief, ya + 40), fensterZahl(s), viel ? Math.PI / 2 : 0));
  else weg.push(...k.ring(k.quader(tief, yr + 9, -7, 7, -1, 5), 6));                                    // geschlossener Sockel: Zuluft am Boden
  if (s.sArt === 'saeule') { const r = A[0][0], n = Math.min(s.staebe * 2, 64), g = Math.min(Math.PI * r / n * .8, 9), unten = A[1][1] + 5; if (g > 1.2) weg.push(...k.ring(k.zylinder(2 * g, unten, D - 24, r + g - Math.min(2.4, g * .8)), n, Math.PI / n)); }
  return k.minus(k.plus([koerper, ...k.decke(s)]), [...weg, ...k.deck(s), ...k.kabel(s.kabel, ya, yi), ...binder(k, s, ri * c, ya)]);
});
export const sockelEintrag = s => ({ id: 'sockel', name: 'Sockel', datei: 'Sockel', mat: 'PETG', druck: kopfueber(deck(s)), fuellung: s.sArt === 'beine' ? '60 %, kopfüber' : '25 %, kopfüber', dichte: .75, netz: () => sockelTeil(s), z: 0, sz: deck(s) * .53 });
export function sockelPruefung(s, c) {
  const p = sockelForm(s), b = fensterBreite(s);
  if (ZEIGT[s.sArt].includes('sFenster') && b < s.sFenster - .1) c.info(b ? `Sockelfenster auf ${c.de(b, 1)} mm begrenzt, damit die Stäbe 4 mm breit bleiben.` : 'Sockel bleibt geschlossen: Für Fenster stehen die Stäbe zu dicht.');
  if (s.sArt === 'beine') c.info('Sockel mit Beinen: Fassung und Anschluss sind von unten zugänglich. Nur eine rundum geschlossene, fertig verdrahtete Fassung nehmen und das Kabel mit einem Kabelbinder am Bein sichern.');
  let w = 0; for (let i = 1; i < p.length; i++) { const h = p[i - 1][1] - p[i][1]; if (h > .01) w = Math.max(w, Math.atan((p[i][0] - p[i - 1][0]) / h) * 180 / Math.PI); }
  if (w > 55) c.fehler(`Sockelfuß hängt beim Drucken ${c.de(w)}° über (Ziel höchstens 55). Sockel höher machen oder Fuß weniger ausstellen.`);
}
