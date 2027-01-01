// VORLAGE für eine neue Lampenart. So geht's:
//   1. Datei kopieren, z. B. nach wandlampe.js, und unten anpassen.
//   2. In index.js eine Zeile ergänzen:  import './wandlampe.js';
//   3. npm run build   (erzeugt die index.html im Hauptordner neu)
//
// Alle Maße in mm. z = Höhe, x = Abstand zur Lampenachse. s = aktuelle Einstellungen.
import { registriere, halter, deck, glatt, bauen, kopfueber } from '../geo.js';

const HOEHE = 60;
// Außenprofil des Körpers unter dem Deck, von oben nach unten: [[Radius, Höhe], ...]
const aussen = s => glatt([[halter(s).u.ra + 2, HOEHE - 6], [halter(s).u.ra - 4, HOEHE - 24], [halter(s).u.ra + 6, 0]]);

const sockel = s => bauen(k => {
  const r = halter(s).u.ra, koerper = k.dreh([[0, HOEHE], [r + 2, HOEHE], ...aussen(s), [0, 0]]);            // Vollkörper drehen
  const hohl = k.dreh([[0, -1], [r + 2, -1], [r - 8, HOEHE - 24], [r - 3, HOEHE - 5], [0, HOEHE - 5]]);      // innen aushöhlen
  return k.minus(koerper, [hohl, ...k.deck(s), ...k.kabel(s.kabel, r + 6, r + 1)]);                         // k.deck: Rippenschlitze, Fassung, Lüftung
});

registriere({
  id: 'beispiel',                         // eindeutig, steht in gespeicherten Projekten, danach nicht mehr ändern
  name: 'Beispiel',                       // Text auf dem Knopf
  gruppe: 'gross',                        // Arten mit gleicher Gruppe teilen sich die Maße beim Umschalten
  innen: 54,                              // Innenkante der Zeichnung, etwa Ringradius minus 20
  haengt: false,                          // true: Fassung sitzt oben in einer Platte (siehe haengelampe.js)
  deck: () => HOEHE,                      // Höhe der Sockeloberkante
  birne: { d: 60, l: 112, name: 'E27', watt: 5, luft: 25 },        // Ø, Länge, Fassung, max. Watt LED, Mindestabstand Faden
  namen: { oben: 'Ring oben', obenKurz: 'Ring', unten: 'Sockel', untenKurz: 'Sockel', deck: 'Sockeldeck' },
  regler: ['kabel', 'oI'],                // zusätzlich sichtbar: deckH, staebe, kabel, oI, uI, uH, uL, uForm und eigene
  // eigene: [['mast', 'meinMass', 'Mein Maß', 10, 50, 1, 'mm', 25]], abschnitt: 'Mein Abschnitt',      // [Gruppe, Schlüssel, Name, min, max, Schritt, Einheit, Startwert]
  // start: { dicke: 7, kerben: 40 },     // andere Startwerte, nur sinnvoll mit eigener gruppe
  // grenzen: { uD: [120, 180] },         // engere Reglergrenzen
  koerper: aussen,                        // wird für Freiraum der Rippen und Fadenprüfung gebraucht
  teile: s => [{ id: 'sockel', name: 'Sockel', datei: 'Sockel', mat: 'PETG', druck: kopfueber(HOEHE), fuellung: '25 %, kopfüber', dichte: .75, netz: () => sockel(s), z: 0, sz: HOEHE / 2 }],
  szene: () => ({ boden: 0 }),            // Höhe des Bodens in der 3D-Ansicht
  fuss: s => halter(s).u.ra + 6,          // Standradius für die Kippprüfung
  hinweise: () => 'Fertig verdrahtete E27-Kunststofffassung, Schutzklasse II.'      // landet in der Hinweisdatei im ZIP
  // pruefung(s, c) { c.ok(bedingung, 'Text wenn gut', 'Text wenn schlecht'); }      // eigene Prüfungen
});
