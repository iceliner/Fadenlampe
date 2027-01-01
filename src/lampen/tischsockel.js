// Gemeinsamer Sockel der Tischlampen: geschwungener, durchbrochener Korpus, in Höhe und Form einstellbar
import { deck, halter, glatt, bauen, kopfueber } from '../geo.js';

export const sockelRegler = [
  ['sockel', 'sFuss', 'Fuß ausstellen', -10, 30, 1, 'mm', 0], ['sockel', 'sTaille', 'Taille einziehen', -12, 20, 1, 'mm', 0], ['sockel', 'sWand', 'Wandstärke', 3, 8, .5, 'mm', 4.5],
  ['sockel', 'staebe', 'Stäbe im Sockel', 5, 32, 1, '', 18], ['sockel', 'sFenster', 'Fensterbreite (0 = zu)', 0, 30, .5, 'mm', 17]];
const hoehe = (s, z) => z <= 10 ? z : z <= 110 ? 10 + (z - 10) * (deck(s) - 40) / 100 : z + deck(s) - 140;   // Urmaß ist 140 mm, Fuß und Deckbereich bleiben
const profil = (s, p) => { const dr = halter(s).dr; return p.map(([r, z]) => [r + dr, hoehe(s, z)]); };
const aussen = s => [[76, 134], [69 - .6 * s.sTaille, 110], [65 - s.sTaille, 84], [70 - .7 * s.sTaille + .2 * s.sFuss, 48], [84 + s.sFuss, 10]];
export const sockelForm = s => [...glatt(profil(s, aussen(s))), [84 + s.sFuss + halter(s).dr, 0]];
// Fenster nur so breit, dass die Stäbe mindestens 4 mm behalten
const fensterBreite = s => { const r = Math.min(...sockelForm(s).map(q => q[0])) - s.sWand, w = Math.min(s.sFenster, (2 * Math.PI * r / s.staebe - 4) / .82); return w < 3 ? 0 : w; };
export const sockelTeil = s => bauen(k => {
  const D = deck(s), { dr } = halter(s), W = s.sWand, A = aussen(s), ya = A[4][0] + dr, ri = ya - W - 2, yi = ri - .1, taille = A[2][0] + dr - W;
  const innen = glatt(profil(s, [[A[4][0] - W - 2, 10], [A[3][0] - W, 48], [A[2][0] - W, 84], [A[1][0] - W, 110], [76 - W, 135]]));
  const koerper = k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], ...glatt(profil(s, A)), [ya, 1], [ya - 1, 0], [ri, 0], ...innen, [0, D - 5]]);
  const f = fensterBreite(s) / 17, fenster = f ? k.ring(k.radial([[-5.5 * f, D - 29], [5.5 * f, D - 29], [8.5 * f, 27], [0, 17], [-8.5 * f, 27]], Math.max(4, Math.min(40, taille - 8)), ya + 40), s.staebe) : [];
  const binder = [-1, 1].map(x => k.quader(x * (s.kabel / 2 + 5) - 1.1, x * (s.kabel / 2 + 5) + 1.1, ri - 17, ya + 16, 6.5, 11.5));     // Kabelbinder als Zugentlastung
  return k.minus(k.plus([koerper, ...k.decke(s)]), [...fenster, ...k.deck(s), ...k.kabel(s.kabel, ya, yi), ...binder]);
});
export const sockelEintrag = s => ({ id: 'sockel', name: 'Sockel', datei: 'Sockel', mat: 'PETG', druck: kopfueber(deck(s)), fuellung: '25 %, kopfüber', dichte: .75, netz: () => sockelTeil(s), z: 0, sz: deck(s) * .53 });
export function sockelPruefung(s, c) {
  const p = sockelForm(s), b = fensterBreite(s);
  if (b < s.sFenster - .1) c.info(b ? `Sockelfenster auf ${c.de(b, 1)} mm begrenzt, damit die Stäbe 4 mm breit bleiben.` : 'Sockel bleibt geschlossen: Für Fenster stehen die Stäbe zu dicht.');
  let w = 0; for (let i = 1; i < p.length; i++) { const h = p[i - 1][1] - p[i][1]; if (h > .01) w = Math.max(w, Math.atan((p[i][0] - p[i - 1][0]) / h) * 180 / Math.PI); }
  if (w > 55) c.fehler(`Sockelfuß hängt beim Drucken ${c.de(w)}° über (Ziel höchstens 55). Sockel höher machen oder Fuß weniger ausstellen.`);
}
