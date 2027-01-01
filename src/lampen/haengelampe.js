import { registriere, halter, platte, gebohrt } from '../geo.js';

registriere({
  id: 'haenge', name: 'Hängelampe', gruppe: 'gross', innen: 54, haengt: true,
  deck: () => 140,
  birne: { d: 60, l: 112, name: 'E27', watt: 5, luft: 25 },
  namen: { oben: 'Halteplatte oben', obenKurz: 'Platte', unten: 'Ring unten', untenKurz: 'Ring', deck: 'Halteplatte' },
  regler: ['uI', 'uH', 'uL', 'uForm'],
  grenzen: { uH: [3, 12] },
  teile: s => { const o = halter(s).o; return [{ id: 'sockel', name: 'Halteplatte', datei: 'Halteplatte', mat: 'PETG', fuellung: '100 %, flach', dichte: .85, netz: () => platte(s), z: o.z - o.d / 2, sz: o.z }]; },
  szene: s => ({ boden: -330, pendel: halter(s).o.z }),
  pruefung(s, c) {
    c.info(`Schirm wiegt ca. ${c.de(c.schirm)} g. Das Leuchtenpendel muss dafür zugelassen sein.`);
    if (!gebohrt(s)) c.fehler('Nur gesteckt: Allein der Faden hält die Rippen. Reißt er, können sie herunterfallen. So nicht über Personen aufhängen.');
    if (c.loch && !c.loch.zerfallen) { const sf = 25 / (6 * 10 * 9.81 * c.schirm / 1000 * c.loch.k / (s.oH - (s.gRing ? s.gT : 0)) ** 2); c.ok(sf >= 2, `Halteplatte trägt überschlägig das 10-fache Schirmgewicht (Faktor ${c.de(Math.min(sf, 20), 1)}).`, `Halteplatte zu schwach: Faktor ${c.de(sf, 1)} statt 2 beim 10-fachen Schirmgewicht. Dicker machen oder weniger Löcher.`); }
  },
  hinweise: s => `Fertiges Leuchtenpendel mit E27-Kunststofffassung (Außengewinde, zwei Schraubringe) und Zugentlastung, zugelassen für das Schirmgewicht.\r\n${gebohrt(s) ? '' : '\r\nACHTUNG: ohne Schraube oder Stift exportiert. Nur der Faden hält die Rippen, nicht über Personen aufhängen.'}\r\nBirnenwechsel von unten durch den Ring.\r\nAnschluss und Deckenbefestigung durch eine Elektrofachkraft.`
});
