// Nachttischgröße mit E14-Fassung. Gleicher Aufbau wie die Tischlampe, nur andere Startwerte und Grenzen.
import { registriere, halter } from '../geo.js';
import { sockelForm, sockelEintrag } from './tischsockel.js';

registriere({
  id: 'klein', name: 'Kleine Tischlampe', gruppe: 'klein', innen: 34,
  deck: s => s.deckH,
  birne: { d: 45, l: 84, name: 'E14', watt: 4, luft: 18 },
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Sockel', untenKurz: 'Sockel', deck: 'Sockeldeck' },
  regler: ['deckH', 'staebe', 'kabel', 'oI'],
  start: { deckH: 95, hoehe: 124, rahmen: 150, breite: 78, band: 14, dicke: 7, kerben: 44, oD: 104, oI: 62, uD: 100, uI: 58, fassung: 28.5, staebe: 12, lBreite: 5, lInnen: 5, lAussen: 15 },
  grenzen: { deckH: [70, 130], hoehe: [90, 170], rahmen: [80, 210], breite: [35, 110], oD: [92, 150], uD: [92, 150], oI: [40, 108], uI: [40, 108], fassung: [24, 36], staebe: [6, 16] },
  koerper: sockelForm,
  teile: s => [sockelEintrag(s)],
  szene: () => ({ boden: 0 }),
  fuss: s => halter(s).dr + 84,
  hinweise: () => 'Fertig verdrahtete E14-Kunststofffassung mit Außengewinde und zwei Schraubringen, Schutzklasse II.\r\nKabelauslass vor dem Einbau auf Grate prüfen.'
});
