import { registriere } from '../geo.js';
import { sockelForm, sockelEintrag, sockelRegler, sockelPruefung, sockelFuss, sockelBild, sockelVerborgen, sockelTitel } from './tischsockel.js';

registriere({
  id: 'tisch', name: 'Tischlampe', gruppe: 'gross', innen: 54,
  deck: s => s.deckH,
  birne: { d: 60, l: 112, name: 'E27', watt: 5, luft: 25 },
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Sockel', untenKurz: 'Sockel', deck: 'Sockeldeck' },
  regler: ['deckH', 'kabel', 'oI', 'uH', ...sockelRegler.map(r => r[1])], eigene: sockelRegler,
  grenzen: { uH: [5, 10] },
  koerper: sockelForm,
  teile: s => [sockelEintrag(s)],
  szene: () => ({ boden: 0 }),
  fuss: sockelFuss, bild: sockelBild, verborgen: sockelVerborgen, titel: sockelTitel, sockelwahl: true,
  pruefung: sockelPruefung,
  hinweise: () => 'Fertig verdrahtete E27-Kunststofffassung, Schutzklasse II.\r\nKabelauslass vor dem Einbau auf Grate prüfen.'
});
