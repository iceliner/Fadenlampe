// Nachttischgröße mit E14-Fassung. Gleicher Aufbau wie die Tischlampe, nur andere Startwerte und Grenzen.
import { registriere } from '../geo.js';
import { sockelForm, sockelEintrag, sockelRegler, sockelPruefung, sockelFuss, sockelBild, sockelVerborgen, sockelTitel } from './tischsockel.js';

registriere({
  id: 'klein', name: 'Kleine Tischlampe', gruppe: 'klein', innen: 34,
  deck: s => s.deckH,
  birne: { d: 45, l: 84, name: 'E14', watt: 4, luft: 18 },
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Sockel', untenKurz: 'Sockel', deck: 'Sockeldeck' },
  regler: ['deckH', 'kabel', 'oI', 'uH', ...sockelRegler.map(r => r[1])], eigene: sockelRegler,
  start: { birneD: 45, birneL: 84, deckH: 95, hoehe: 124, rahmen: 150, breite: 78, band: 15, dicke: 4, kerben: 44, oD: 104, oI: 62, uD: 100, uI: 58, fassung: 28.5, staebe: 12, lBreite: 5, lInnen: 5, lAussen: 15 },
  grenzen: { uH: [5, 10], deckH: [70, 160], hoehe: [60, 220], rahmen: [70, 260], breite: [25, 140], oD: [80, 180], uD: [86, 180], oI: [30, 138], uI: [30, 138], fassung: [20, 44], staebe: [5, 18] },
  koerper: sockelForm,
  teile: s => [sockelEintrag(s)],
  szene: () => ({ boden: 0 }),
  fuss: sockelFuss, bild: sockelBild, verborgen: sockelVerborgen, titel: sockelTitel, sockelwahl: true,
  pruefung: sockelPruefung,
  hinweise: () => 'Fertig verdrahtete E14-Kunststofffassung mit Außengewinde und zwei Schraubringen, Schutzklasse II.\r\nKabelauslass vor dem Einbau auf Grate prüfen.'
});
