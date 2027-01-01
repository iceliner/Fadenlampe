import { registriere, halter } from '../geo.js';
import { sockelForm, sockelEintrag } from './tischsockel.js';

registriere({
  id: 'tisch', name: 'Tischlampe', gruppe: 'gross', innen: 54,
  deck: s => s.deckH,
  birne: { d: 60, l: 112, name: 'E27', watt: 5, luft: 25 },
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Sockel', untenKurz: 'Sockel', deck: 'Sockeldeck' },
  regler: ['deckH', 'staebe', 'kabel', 'oI'],
  koerper: sockelForm,
  teile: s => [sockelEintrag(s)],
  szene: () => ({ boden: 0 }),
  fuss: s => halter(s).dr + 84,
  hinweise: () => 'Fertig verdrahtete E27-Kunststofffassung, Schutzklasse II.\r\nKabelauslass vor dem Einbau auf Grate prüfen.'
});
