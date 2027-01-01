// Gemeinsamer Sockel der Tischlampen: geschwungener, durchbrochener Korpus, in der Höhe einstellbar
import { deck, halter, glatt, bauen, kopfueber } from '../geo.js';

const hoehe = (s, z) => z <= 10 ? z : z <= 110 ? 10 + (z - 10) * (deck(s) - 40) / 100 : z + deck(s) - 140;   // Urmaß ist 140 mm, Fuß und Deckbereich bleiben
const profil = (s, p) => { const dr = halter(s).dr; return p.map(([r, z]) => [r + dr, hoehe(s, z)]); };
const AUSSEN = [[76, 134], [69, 110], [65, 84], [70, 48], [84, 10]], W = 4.5;
export const sockelForm = s => [...glatt(profil(s, AUSSEN)), [84 + halter(s).dr, 0]];
export const sockelTeil = s => bauen(k => {
  const D = deck(s), { dr } = halter(s), n = s.anzahl, yi = 77.4 + dr, ya = 84 + dr;
  const innen = glatt(profil(s, [[77.5, 10], [70 - W, 48], [65 - W, 84], [69 - W, 110], [76 - W, 135]]));
  const koerper = k.dreh([[0, D], [75 + dr, D], [76 + dr, D - 1], ...glatt(profil(s, AUSSEN)), [84 + dr, 1], [83 + dr, 0], [77.5 + dr, 0], ...innen, [0, D - 5]]);
  const fenster = k.radial([[-5.5, D - 29], [5.5, D - 29], [8.5, 27], [0, 17], [-8.5, 27]], Math.max(8, 40 + Math.min(0, dr)), 150);
  const binder = [-1, 1].map(x => k.quader(x * (s.kabel / 2 + 5) - 1.1, x * (s.kabel / 2 + 5) + 1.1, 60 + dr, 100 + dr, 6.5, 11.5));     // Kabelbinder als Zugentlastung
  return k.minus(koerper, [...k.ring(fenster, s.staebe), ...k.deck(s), ...k.kabel(s.kabel, ya, yi), ...binder]);
});
export const sockelEintrag = s => ({ id: 'sockel', name: 'Sockel', datei: 'Sockel', mat: 'PETG', druck: kopfueber(deck(s)), fuellung: '25 %, kopfüber', dichte: .75, netz: () => sockelTeil(s), z: 0, sz: deck(s) * .53 });
