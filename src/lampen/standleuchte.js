// Schirm auf einem gekauften Rohr, unten ein gedruckter Fuß, der mit Beton gefüllt wird.
// Höhen zählen wie bei der Tischlampe ab dem Deck (140), der Boden liegt entsprechend tief im Minus.
import { registriere, halter, glatt, bauen, volumen, kopfueber } from '../geo.js';

const D = 140;
const masse = s => {
  const ra = halter(s).u.ra, tr = s.mastD / 2, hk = Math.max(42, (ra - 4 - tr - 6) * 1.08), zk = D - 24 - hk;    // Trichter höchstens 45° geneigt, damit er ohne Stützen druckt
  const anschlag = zk - 6, rohrUnten = anschlag - s.mastL, boden = rohrUnten - (s.kabel + 6);
  return { ra, tr, hk, zk, anschlag, rohrUnten, boden, unten: zk - s.huelse };
};
const aussen = s => { const m = masse(s); return [...glatt([[m.ra + 2, D - 6], [m.ra - 2, D - 24], [(m.ra + m.tr) / 2 + 3, D - 24 - m.hk * .52], [m.tr + 6, m.zk]]), [m.tr + 6, m.unten]]; };

const mastkopf = s => bauen(k => {
  const m = masse(s), w = 5.5, a = aussen(s);
  const innen = [[m.tr - 3, m.zk], ...glatt([[m.ra + 2 - w, D - 6], [m.ra - 2 - w, D - 24], [(m.ra + m.tr) / 2 + 3 - w, D - 24 - m.hk * .52], [m.tr - 3, m.zk]]).reverse().slice(1)];
  const k0 = k.dreh([[0, D], [m.ra + 1, D], [m.ra + 2, D - 1], ...a, [m.tr + .15, m.unten], [m.tr + .15, m.anschlag], [m.tr - 3, m.anschlag], ...innen, [m.ra + 2 - w, D - 5], [0, D - 5]]);
  const schlitz = k.radial([[-4, D - 30], [4, D - 30], [2.2, m.zk + 14], [0, m.zk + 11], [-2.2, m.zk + 14]], m.tr + 1, m.ra + 40);      // Zuluft
  const schrauben = [[Math.PI / 2, 14], [-Math.PI / 2, 14], [0, s.huelse - 14], [Math.PI, s.huelse - 14]].map(([b, z]) => k.quer(3.3, m.tr - 2, m.tr + 12, m.zk - z, b));
  return k.minus(k.plus([k0, ...k.decke(s)]), [...k.ring(schlitz, 12, Math.PI / 12), ...k.deck(s), ...schrauben]);
});

const fussMasse = s => ({ R: s.fussD / 2, H: s.fussH, tr: s.mastD / 2, kb: s.kabel + 1, zr: s.kabel + 6, tasche: 6.7, spalt: s.kabel - 1.8 });
const huelle = (f, w) => [[0, f.H - w], [f.R - 13, f.H - w], [f.R - 5 - w / 2, f.H - 5 - w / 2], [f.R - w * .8, f.H - 14], [f.R - w * .8, 0], [0, 0]];
const einbauten = (k, f) => [
  k.zylinder(f.tr * 2 + 11, 0, f.H - 1),                                                               // Hülse fürs Rohr
  k.quader(-(f.kb / 2 + 3.5), f.kb / 2 + 3.5, 0, f.R - 2, 0, f.H - 1),                                 // Kabelkanal, bis zum Deckel durchgehend, damit beim Druck nichts in der Luft hängt
  k.quader(-(f.kb / 2 + 12), f.kb / 2 + 12, f.R - 36, f.R - 12, 0, f.H - 1),             // Block für die Zugentlastung
  ...Array.from({ length: 5 }, (_, i) => k.drehen(k.minus(k.quader(f.tr + 4, f.R - 2, -1.5, 1.5, 14, f.H - 1), [0, 1].map(j => { const x = f.tr + 4 + (f.R - f.tr - 6) * (.35 + .35 * j); return k.laengsloch(15, x, (f.H + 12) / 2); })), (i * 72 - 90) * Math.PI / 180))   // Rippen, an denen sich der Beton verkrallt
];
const mitLoch = k => ({ ...k, laengsloch: (d, x, z) => k.drehen(k.quer(d, -10, 10, z, 0), 0).rotate(0, 0, 90).translate(x, 0, 0) });
const fuss = s => bauen(k0 => {
  const k = mitLoch(k0), f = fussMasse(s), schale = k.minus(k.dreh([[0, f.H], [f.R - 12, f.H], [f.R - 3.5, f.H - 3.5], [f.R, f.H - 12], [f.R, 0], [0, 0]]), [k.dreh(huelle(f, 4))]);
  const r = 4, bogen = Array.from({ length: 7 }, (_, i) => { const w = Math.PI / 2 * i / 6; return [f.tr - 3 + r - r * Math.cos(w), f.kb + r - r * Math.sin(w)]; });
  const kanal = k.laengs([[-(f.tr - 3), 0], [f.R + 2, 0], [f.R + 2, f.kb], ...bogen.reverse(), [f.tr - 3, f.zr + 1], [-(f.tr - 3), f.zr + 1]], f.kb);                       // Kabel läuft über einen Radius vom Rohr in den Kanal
  const klemme = k.quader(-(f.kb / 2 + 8.2), f.kb / 2 + 8.2, f.R - 28.2, f.R - 19.8, -1, f.tasche), tief = k.quader(-f.kb / 2, f.kb / 2, f.R - 34, f.R - 14, -1, f.tasche + f.spalt);
  const kern = [-1, 1].map(x => k.zylinder(2.6, -1, f.tasche + f.spalt + 3, x * (f.kb / 2 + 4.8), f.R - 24));
  return k.minus(k.plus([schale, ...einbauten(k, f)]), [k.zylinder(f.tr * 2 + .3, f.zr, f.H + 1), k.zylinder(f.tr * 2 - 6, -1, f.zr + 1), kanal, klemme, tief, ...kern, ...k.kabel(s.kabel, f.R, f.R - 3.2)]);
});
const beton = s => volumen(k0 => { const k = mitLoch(k0), f = fussMasse(s); return k.minus(k.dreh(huelle(f, 4)), einbauten(k, f)); });
const buegel = s => bauen(k => { const f = fussMasse(s), b = f.kb / 2 + 7.9; return k.minus(k.plus([k.quader(-b, b, -4, 4, 0, 4)]), [-1, 1].map(x => k.zylinder(3.4, -1, 9, x * (f.kb / 2 + 4.8)))); });
let merk = {}; const betonG = s => { const k = [s.fussD, s.fussH, s.mastD, s.kabel].join(); if (merk.k !== k) merk = { k, g: beton(s) / 1000 * 2.2 }; return merk.g; };
const rohrG = s => Math.PI / 4 * (s.mastD ** 2 - (s.mastD - 2 * s.rohrW) ** 2) * s.mastL / 1000 * 2.7;

registriere({
  id: 'stand', name: 'Standleuchte', gruppe: 'gross', innen: 54, frei: true,                            // frei: Form darf tiefer hängen als der Mastkopf
  deck: () => D,
  birne: { d: 60, l: 112, name: 'E27', watt: 5, luft: 25 },
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Mastkopf', untenKurz: 'Mastkopf', deck: 'Deck des Mastkopfs' },
  regler: ['kabel', 'oI', 'uH', 'mastL', 'mastD', 'rohrW', 'huelse', 'fussD', 'fussH'],
  eigene: [['mast', 'mastL', 'Rohrlänge', 250, 1800, 10, 'mm', 1100], ['mast', 'mastD', 'Rohr-Ø außen', 18, 40, .5, 'mm', 25], ['mast', 'rohrW', 'Rohrwand', 1, 3, .1, 'mm', 1.5], ['mast', 'huelse', 'Hülsenlänge am Mastkopf', 44, 90, 1, 'mm', 50], ['mast', 'fussD', 'Fuß-Ø', 160, 340, 1, 'mm', 214], ['mast', 'fussH', 'Fußhöhe', 45, 120, 1, 'mm', 65]],
  abschnitt: 'Rohr und Fuß',
  grenzen: { uD: [110, 260], uH: [5, 10] },
  koerper: aussen,
  teile: s => { const m = masse(s), f = fussMasse(s); return [
    { id: 'sockel', name: 'Mastkopf', datei: 'Mastkopf', mat: 'PETG', druck: kopfueber(D), fuellung: '40 %, kopfüber', dichte: .8, netz: () => mastkopf(s), z: 0, sz: D - 35 },
    { id: 'fuss', name: 'Fuß', datei: 'Fuss', mat: 'PLA', druck: kopfueber(f.H), fuellung: '20 %, kopfüber (Öffnung nach oben)', dichte: .8, netz: () => fuss(s), z: m.boden, sz: m.boden + f.H * .55 },
    { id: 'buegel', name: 'Zugbügel', datei: 'Zugbuegel', mat: 'PETG', fuellung: '100 %, flach', dichte: 1, netz: () => buegel(s), z: m.boden + 2.5, y: f.R - 24, sz: m.boden + 4 }]; },
  // Zukaufteile, die Gewicht und Ansicht mitbestimmen
  zukauf: s => { const m = masse(s); return [{ g: rohrG(s), sz: (m.anschlag + m.rohrUnten) / 2 }, { g: betonG(s), sz: m.boden + s.fussH * .48 }]; },
  szene: s => { const m = masse(s); return { boden: m.boden, rohr: { d: s.mastD, z0: m.rohrUnten, z1: m.anschlag } }; },
  fuss: s => s.fussD / 2,
  werte: (s, de) => [['Betonfüllung', `ca. ${de(betonG(s) / 1000, 1)} kg`], ['Rohr', `Ø ${de(s.mastD, 1)} × ${de(s.mastL)} mm`]],
  pruefung(s, c) {
    if (s.fussD > Math.min(...c.bett) - 4) c.fehler('Der Fuß passt nicht aufs Druckbett.');
    const f = c.gewicht / 1000 * 9.81 * (s.fussD / 2) / c.hoehe; c.ok(f >= 3.5, `Seitlicher Stoß oben bis ca. ${c.de(f, 1)} N, bevor sie kippt. Nur mit Betonfüllung, nicht neben spielende Kinder stellen.`, `Kippt oben schon bei ca. ${c.de(f, 1)} N. Fuß größer oder höher, Rohr kürzer machen.`);
  },
  hinweise: s => `Fertig verdrahtete E27-Kunststofffassung, Schutzklasse II.\r\n\r\nRohr: Alu oder Stahl, außen ${s.mastD} mm, Wand ${String(s.rohrW).replace('.', ',')} mm, Länge ${s.mastL} mm. Beide Enden innen und außen entgraten und Kantenschutz einsetzen.\r\nKabel: durchgehende Schlauchleitung mit Mantel (z. B. H03VV-F 2 x 0,75), keine Einzeladern im Rohr.\r\nMastkopf: Rohr bis zum Anschlag einschieben, 4 Löcher 3,3 mm im Rohr vorbohren (ohne Kabel), dann Schrauben M4 x 8. Sie dürfen innen nicht an das Kabel reichen.\r\nFuß: kopfüber mit Beton oder Estrich füllen, ca. ${(betonG(s) / 1000).toFixed(1).replace('.', ',')} kg. Kabelkanal, Rohrhülse und Schraubenlöcher vorher abkleben. Nach dem Aushärten Rohr einschieben, bei Spiel mit Epoxid sichern.\r\nZugentlastung: Kabel unten in den Kanal legen, Zugbügel mit 2 x M3 x 10 anziehen. Kräftig am Kabel ziehen, es darf nicht rutschen.\r\nUnterseite mit Kork oder Filz schließen. Ohne Beton nicht aufstellen.`
});
