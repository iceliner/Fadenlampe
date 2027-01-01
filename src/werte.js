// Alle einstellbaren Werte: Regler, Startwerte, Grenzen, Auswahllisten und abgeleitete Gesamtmaße
import * as G from './geo.js';
import './lampen/index.js';
import { SOCKEL } from './lampen/tischsockel.js';
export { SOCKEL };
import { garnStart, garnSaeubern } from './wolle.js';

// Gruppe (= Feld r-... in index.html), Schlüssel, Name, min, max, Schritt, Einheit
export const REGLER = [
  ['form', 'a', '', 0, 1, 1, ''], ['form', 'b', '', 0, 1, 1, '%'], ['form', 'bauch', 'Schwerpunkt', -60, 60, 1, ''],
  ['fein', 'breite', 'Ausladung', 30, 260, 1, 'mm'], ['fein', 'rahmen', 'Rahmenhöhe', 70, 420, 1, 'mm'], ['fein', 'hoehe', 'Abstand oben–unten', 80, 390, .5, 'mm'],
  ['rippe', 'anzahl', 'Anzahl Rippen', 3, 16, 1, ''], ['rippe', 'dicke', 'Rippendicke', 2, 10, .5, 'mm'], ['rippe', 'band', 'Rahmenbreite', 8, 60, .5, 'mm'], ['rippe', 'ecken', 'Ecken runden', 0, 40, .5, 'mm'],
  ['o', 'oD', 'Außen-Ø', 90, 320, 1, 'mm'], ['o', 'oI', 'Öffnung Ø', 30, 278, 1, 'mm'], ['o', 'oH', 'Dicke', 3, 12, .5, 'mm'], ['o', 'oL', 'Lage zur Form', -60, 60, 1, 'mm'],
  ['u', 'uD', 'Außen-Ø', 90, 320, 1, 'mm'], ['u', 'uI', 'Öffnung Ø', 30, 278, 1, 'mm'], ['u', 'uH', 'Dicke', 3, 12, .5, 'mm'], ['u', 'uL', 'Lage zur Form', -60, 60, 1, 'mm'],
  ['sockel', 'deckH', 'Sockelhöhe', 80, 320, 1, 'mm'],
  ['l0', 'lStegU', 'Steg zwischen Löchern', 2, 40, .5, 'mm'], ['l0', 'lStegP', 'Steg im Paket', 2, 40, .5, 'mm'], ['l0', 'lStegR', 'Steg an den Rippen', 2, 50, .5, 'mm'],
  ['l1', 'lBreite', 'Lochbreite / Ø', 2, 40, .5, 'mm'], ['l1', 'lInnen', 'Abstand zur Fassung', 3, 60, .5, 'mm'], ['l1', 'lAussen', 'Abstand zum Außenrand', 3, 80, .5, 'mm'],
  ['l1', 'lReihen', 'Lochreihen', 1, 6, 1, ''], ['l1', 'lSteg', 'Steg zwischen Reihen', 2, 20, .5, 'mm'],
  ['l2', 'lAnzahl', 'Anzahl', 1, 90, 1, ''], ['l2', 'lProFeld', 'Anzahl je Rippenfeld', 1, 8, 1, ''], ['l2', 'lGrad', 'Winkelabstand', 2, 180, .5, '°'], ['l2', 'lDreh', 'Verdrehung', -90, 90, .5, '°'], ['l2', 'lPaket', 'Löcher je Paket', 1, 4, 1, ''],
  ['l3', 'lPgrad', 'Abstand im Paket', 2, 45, .5, '°'], ['l3', 'lPmm', 'Abstand im Paket', 3, 50, .5, 'mm'],
  ['birne', 'birneD', 'Birne Ø', 25, 130, 1, 'mm'], ['birne', 'birneL', 'Birne Länge', 50, 190, 1, 'mm'], ['birne', 'fassung', 'Loch für Fassung', 20, 60, .5, 'mm'], ['birne', 'kabel', 'Kabelauslass', 5.5, 10, .5, 'mm'],
  ['faden', 'kerben', 'Rillen je Rippe', 5, 160, 1, ''], ['faden', 'kordel', 'Fadendicke', .6, 5, .1, 'mm'], ['faden', 'rTief', 'Rillentiefe', 3, 50, .1, 'mm'], ['faden', 'zug', 'Fadenzug beim Wickeln', 20, 800, 10, 'g'], ['statik', 'dehn', 'Fadendehnung bei 100 g Zug', .5, 15, .5, '%'], ['versatz', 'versatz', 'Versatz', 5, 95, 1, '%'],
  ['kerbe', 'kBreit', 'Breiter als Faden', .2, 2, .1, 'mm'], ['kerbe', 'zwick', 'Zwickmaß, enger als Faden', 0, 60, 5, '%'], ['kerbe', 'hals', 'Länge der Verengung', .6, 4, .1, 'mm'], ['kerbe', 'kRand', 'Abstand am Ende', 3, 40, .5, 'mm'],
  ['wolle', 'wRapport', 'Länge eines Farbdurchlaufs', 5, 300, 1, 'm'], ['wolle', 'wStart', 'Verlauf beginnt bei', 0, 100, 1, '%'],
  ['grav', 'gJe', 'Zahl an jeder wievielten Rille', 0, 100, 1, ''], ['grav', 'gStr', 'Strich an jeder wievielten Rille', 0, 100, 1, ''], ['grav', 'gSL', 'Strichlänge', 1.5, 10, .5, 'mm'], ['grav', 'gH', 'Schrifthöhe', 2.5, 12, .5, 'mm'], ['ringnr', 'gRH', 'Schrifthöhe', 2.5, 10, .5, 'mm'], ['gt', 'gT', 'Gravurtiefe', .2, 1.5, .1, 'mm'],
  ['pass', 'steck', 'Stecktiefe', 5, 25, .5, 'mm'], ['pass', 'lippe', 'Mindeststeg über und unter der Platte', 2, 15, .5, 'mm'], ['pass', 'spiel', 'Spiel in Schlitzen', .1, .8, .05, 'mm'],
  ['bett', 'bettX', 'Breite', 100, 1000, 1, 'mm'], ['bett', 'bettY', 'Tiefe', 100, 1000, 1, 'mm'], ['bett', 'bettZ', 'Bauhöhe', 100, 1000, 1, 'mm']];
for (const a of G.ARTEN) for (const e of a.eigene || []) if (!REGLER.some(r => r[1] === e[1])) REGLER.push(e.slice(0, 7));       // zusätzliche Regler der Lampenarten

export const START = { v: 2, stand: 1, typ: 'tisch', tpl: 'tulpe', a: 0, b: 0, bauch: 0, anzahl: 6, dicke: 4, band: 15, hoehe: 184.5, breite: 118, rahmen: 212, ecken: 0, fenster: true, strebe: false, deckH: 140, oD: 148, oI: 94, oH: 5, oL: 0, uD: 148, uI: 94, uH: 5, uL: 0, vH: 'stift', vT: 'steck', mittig: true, steck: 10, lippe: 4, sArt: 'korb', oForm: 'rund', uForm: 'rund', lForm: 'lang', lTeilung: 'gleich', lEinheit: 'grad', lVersetzt: false, lMass: 'breite', lGleich: true, lStegU: 6, lStegP: 4, lStegR: 17, lBreite: 6, lInnen: 8.5, lAussen: 21, lReihen: 1, lSteg: 4, lAnzahl: 12, lProFeld: 2, lGrad: 30, lDreh: 15, lPaket: 1, lPgrad: 10, lPmm: 9, birneD: 60, birneL: 112, kerben: 62, kordel: 1.5, rTief: 3, kBreit: .7, rForm: 'einfach', zwick: 25, hals: 1.2, kRand: 5, muster: 'kreuz', versatz: 50, zug: 100, dehn: 3, spiel: .4, fassung: 41, kabel: 7, bett: '250x220', bettX: 250, bettY: 220, bettZ: 250 };
Object.assign(START, garnStart, { nArt: 'skala', nVon: 'oben', gAn: false, gJe: 20, gStr: 5, gSL: 3, gH: 4, gT: .4, gSeite: 'oben', gRing: true, gRH: 5 });
for (const a of G.ARTEN) for (const e of a.eigene || []) START[e[1]] ??= e[7];
{ const f = G.vorlage('tulpe', 0, 0); START.punkte = f.punkte; START.zu = f.zu; }

export const BETTEN = [['250x220', 'CORE One, 250 × 220 × 270', 270], ['300x300', 'CORE One L, 300 × 300 × 330', 330], ['250x210', 'MK4, 250 × 210 × 220', 220], ['360x360', 'Prusa XL, 360 × 360 × 360', 360], ['180x180', 'Mini, 180 × 180 × 180', 180], ['256x256', 'Bambu A1/P1, 256 × 256 × 256', 256], ['eigen', 'Eigenes Maß'], ['ohne', 'Ohne Begrenzung']];
export const bettMass = s => s.bett === 'ohne' ? [Infinity, Infinity, Infinity] : s.bett === 'eigen' ? [s.bettX, s.bettY, s.bettZ] : [...s.bett.split('x').map(Number), BETTEN.find(b => b[0] === s.bett)[2]];
export const BIRNEN = [['60x112', 'Standard A60 (60 × 112)'], ['45x84', 'Tropfen G45 (45 × 84)'], ['35x105', 'Kerze C35 (35 × 105)'], ['80x120', 'Globe G80 (80 × 120)'], ['95x140', 'Globe G95 (95 × 140)'], ['125x178', 'Globe G125 (125 × 178)'], ['eigen', 'Eigenes Maß']];
const KONTUR = ['rund', 'eckig', 'stern'];
export const WAHL = { oForm: KONTUR, uForm: KONTUR, lForm: G.LOCHFORMEN.map(x => x[0]), lTeilung: ['gleich', 'grad', 'feld'], lEinheit: ['grad', 'mm'], lMass: ['breite', 'steg'], nArt: ['skala', 'akt', 'aus'], nVon: ['oben', 'unten'], gSeite: ['oben', 'beide'], rForm: ['einfach', 'engpass', 'keil', 'klemm'], sArt: SOCKEL.map(x => x[0]) };
// Farben der Bauteile: Schlüssel, Startwert. Welche es gibt, hängt von der Lampenart ab
export const FARBEN = { fRippe: '#d8a466', fRing: '#80502f', fDeck: '#80502f', fFuss: '#d8a466', fRohr: '#d6b36a', fKabel: '#e9e4db' };
export const FILAMENTE = [['#1f1f1f', 'Schwarz'], ['#f2f0ea', 'Weiß'], ['#8b8f93', 'Grau'], ['#b9bcc0', 'Silber'], ['#d8a466', 'Holz hell'], ['#80502f', 'Nussbaum'], ['#b8583a', 'Terrakotta'], ['#b3261e', 'Rot'], ['#e8b923', 'Gelb'], ['#3f6b4a', 'Grün'], ['#2f5d8c', 'Blau'], ['#d9a0a0', 'Rosa']];
export const farbname = f => FILAMENTE.find(x => x[0] === f)?.[1] || f;
Object.assign(START, FARBEN);
export const VERB = [['steck', 'Nur stecken'], ['klemm', 'Klemmnoppen'], ['stift', 'Stift aus Filament 1,75 mm'], ['m3', 'Schraube M3']];

export const EX = { format: 'stl', anordnung: 'einzeln', aus: {}, fuell: {}, waende: 4, schicht: .2, preisPLA: 15, preisPETG: 15, schrumpfPLA: 0, schrumpfPETG: 0, abstand: 5, probe: false, dxf: true, plan: true, json: true, txt: true, csv: true, name: '' };
export const EXGRENZEN = { waende: [2, 8], schicht: [.05, .4], preisPLA: [0, 200], preisPETG: [0, 200], schrumpfPLA: [0, 3], schrumpfPETG: [0, 3], abstand: [2, 20] };
export function exSaeubern(o) {
  const e = structuredClone(EX); if (!o || typeof o !== 'object') return e;
  for (const k in EXGRENZEN) if (Number.isFinite(o[k])) e[k] = Math.min(EXGRENZEN[k][1], Math.max(EXGRENZEN[k][0], o[k])); e.waende = Math.round(e.waende);
  if (['stl', '3mf'].includes(o.format)) e.format = o.format; if (['einzeln', 'platten'].includes(o.anordnung)) e.anordnung = o.anordnung;
  for (const k of ['probe', 'dxf', 'plan', 'json', 'txt', 'csv']) if (typeof o[k] === 'boolean') e[k] = o[k];
  for (const [k, x] of Object.entries(o.aus || {})) if (/^\w{1,20}$/.test(k) && x === true) e.aus[k] = true;
  for (const [k, x] of Object.entries(o.fuell || {})) if (/^\w{1,20}$/.test(k) && Number.isFinite(x)) e.fuell[k] = Math.min(100, Math.max(5, Math.round(x)));
  if (typeof o.name === 'string') e.name = dateiname(o.name).slice(0, 50); return e;
}
export const dateiname = t => t.replace(/[^\p{L}\d ._-]/gu, '').trim();

export const grenze = (k, s) => G.art(s).grenzen?.[k] || REGLER.find(x => x[1] === k).slice(3, 5);
export const setze = (s, k, x) => { const [a, b] = grenze(k, s), st = REGLER.find(q => q[1] === k)[5]; s[k] = Math.min(b, Math.max(a, +(Math.round(x / st) * st).toFixed(2))); };

// Maße, die beim Wechsel zwischen großen und kleinen Lampen getrennt gemerkt werden
const MASSE = [...new Set(G.ARTEN.flatMap(a => Object.keys(a.start || {})))];
export function artWechseln(s, id) {
  const von = G.art(s), zu = G.ARTEN.find(a => a.id === id); if (!zu || zu === von) return;
  if (von.gruppe !== zu.gruppe) { s.merk = { ...s.merk, [von.gruppe]: Object.fromEntries(MASSE.map(k => [k, s[k]])) }; Object.assign(s, Object.fromEntries(MASSE.map(k => [k, START[k]])), zu.start, s.merk[zu.gruppe]); }
  s.typ = id; for (const k in zu.grenzen || {}) { const [a, b] = zu.grenzen[k]; s[k] = Math.min(b, Math.max(a, s[k])); }
}
export const neuerStand = id => { const s = structuredClone(START); s.ex = structuredClone(EX); artWechseln(s, id); delete s.merk; einmitten(s); return s; };

export function saeubern(o) {                                // geladene Daten nie ungeprüft übernehmen
  const s = structuredClone(START); s.ex = exSaeubern(o?.ex); if (!o || typeof o !== 'object') return s;
  if (G.ARTEN.some(a => a.id === o.typ)) s.typ = o.typ; Object.assign(s, G.art(s).start);
  for (const [, k, , , , st] of REGLER) if (k !== 'a' && k !== 'b' && Number.isFinite(o[k])) { const [a, b] = grenze(k, s); s[k] = Math.min(b, Math.max(a, o[k])); if (st === 1 && ['anzahl', 'kerben', 'staebe', 'sEcken', 'sBeine', 'lReihen', 'lAnzahl', 'lProFeld', 'lPaket', 'gJe', 'gStr'].includes(k)) s[k] = Math.round(s[k]); }
  if (o.merk && typeof o.merk === 'object') { s.merk = {}; for (const g of new Set(G.ARTEN.map(a => a.gruppe))) if (o.merk[g]) { s.merk[g] = {}; for (const k of MASSE) if (Number.isFinite(o.merk[g][k])) s.merk[g][k] = o.merk[g][k]; } }
  if (!Number.isFinite(o.rTief)) s.rTief = +(s.kordel + (Number.isFinite(o.kTief) ? Math.min(3, Math.max(.3, o.kTief)) : 1.1)).toFixed(1);       // Stände vor V14
  if (!Number.isFinite(o.rahmen)) s.rahmen = Math.round(s.hoehe + 27.5);          // Stände vor V6
  if (Number.isFinite(o.a)) s.a = Math.min(16, Math.max(0, Math.round(o.a))); if (Number.isFinite(o.b)) s.b = Math.min(100, Math.max(0, o.b));
  if (typeof o.pid === 'string' && /^[\w-]{4,60}$/.test(o.pid)) { s.pid = o.pid; s.pname = String(o.pname || 'Ohne Namen').slice(0, 60); }
  if (Number.isInteger(o.stand) && o.stand > 0 && o.stand < 1e4) s.stand = o.stand;
  if (o.tpl === 'eigen' || G.VORLAGEN.some(v => v.id === o.tpl)) s.tpl = o.tpl;
  if (o.ringform === 'eckig') s.oForm = s.uForm = 'eckig';
  for (const k in WAHL) if (WAHL[k].includes(o[k])) s[k] = o[k]; s.lVersetzt = o.lVersetzt === true; s.lGleich = o.lGleich !== false;
  for (const k in FARBEN) if (/^#[0-9a-f]{6}$/i.test(o[k])) s[k] = o[k].toLowerCase();
  const vb = (x, alt) => VERB.some(q => q[0] === x) ? x : alt; s.vH = vb(o.vH, 'schraubH' in o || !('vH' in o) ? (o.schraubH === false ? 'steck' : 'm3') : START.vH); s.vT = vb(o.vT, o.schraubT === true ? 'm3' : 'steck'); s.mittig = typeof o.mittig === 'boolean' ? o.mittig : G.verbindung(s) !== 'm3' && !s.oL && !s.uL;      // Stände vor V20
  if (['kreuz', 'parallel', 'versetzt'].includes(o.muster)) s.muster = o.muster;
  garnSaeubern(s, o); if (!o.wGarn) { s.wRapport = START.wRapport; s.wStart = 0; } s.gAn = o.gAn === true; s.gRing = o.gRing !== false;
  if (!Number.isFinite(o.gStr) && Number.isFinite(o.gJe)) { if (o.gJe === 5 && !s.gAn) s.gJe = 20; else s.gStr = 0; }      // Stände vor V19 kannten keine Striche, schon Graviertes bleibt, wie es war
  if (BETTEN.some(x => x[0] === o.bett)) s.bett = o.bett;
  s.fenster = o.fenster !== false; s.strebe = o.strebe === true; s.zu = !!o.zu;
  if (Array.isArray(o.punkte) && o.punkte.length > 1 && o.punkte.length < 400 && o.punkte.every(p => Array.isArray(p) && Number.isFinite(p[0]) && Number.isFinite(p[1]) && Math.abs(p[0]) < 9 && Math.abs(p[1]) < 9)) s.punkte = o.punkte.map(p => [p[0], p[1], p[2] ? 1 : 0]);
  else { s.punkte = structuredClone(START.punkte); s.zu = false; s.tpl = 'tulpe'; }
  einmitten(s); return s;
}

// ---------- Platte und Ring mittig in die Rippe legen ----------
// Sucht die Außenkontur am Schlitz und stellt Abstand und Lage so, dass darüber und darunter gleich viel Rippe steht
export function einmitten(s) {
  if (!s.mittig) return;
  const mitte = (h, oben) => {
    const k = G.kurve(s.punkte.map(p => [...G.zuMM(s, p), p[2]]), s.zu), x = h.nut, l = s.zu ? [...k, k[0]] : [[-99, k[0][1]], ...k, [-99, k.at(-1)[1]]]; let z = null, cos = 1;
    for (let i = 1; i < l.length; i++) { const [a, b] = [l[i - 1], l[i]]; if ((a[0] - x) * (b[0] - x) > 0 || a[0] === b[0]) continue; const q = a[1] + (b[1] - a[1]) * (x - a[0]) / (b[0] - a[0]); if (z == null || (oben ? q > z : q < z)) { z = q; cos = Math.max(.6, Math.abs(b[0] - a[0]) / Math.hypot(b[0] - a[0], b[1] - a[1])); } }
    if (z == null) z = (oben ? Math.max : Math.min)(...k.map(p => p[1])); return z + (oben ? -1 : 1) * s.band / 2 / cos;
  };
  const rund = x => +x.toFixed(2), in_ = (k, x) => { const [a, b] = grenze(k, s); return Math.min(b, Math.max(a, rund(x))); };
  if (!G.haengt(s)) { s.uL = 0; for (let i = 0; i < 3; i++) s.hoehe = in_('hoehe', s.hoehe + 2 * (G.halter(s).u.z - mitte(G.halter(s).u, false))); }      // der Sockel steht fest, die Form rückt nach
  else s.uL = in_('uL', s.uL + mitte(G.halter(s).u, false) - G.halter(s).u.z);
  s.oL = in_('oL', s.oL + mitte(G.halter(s).o, true) - G.halter(s).o.z);
}

// ---------- Gesamtmaße: lesen und gezielt einstellen ----------
export function gesamt(s) {
  const A = G.art(s), { o, u } = G.halter(s), k = G.kurve(s.punkte.map(p => [...G.zuMM(s, p), p[2]]), s.zu), x = Math.max(o.hub, u.hub, ...k.map(p => p[0])), z = k.map(p => p[1]);
  const oben = Math.max(o.b, ...z), unten = Math.min(u.v, ...z);
  return { d: 2 * x, schirm: oben - unten, h: oben - Math.min(unten, A.haengt ? unten : A.szene(s).boden), form: k };
}
export function setzeDurchmesser(s, d) { const i = G.innen(s); for (let n = 0; n < 4; n++) { const x = Math.max(...gesamt(s).form.map(p => p[0])); if (x - i < 1) return; const [a, b] = grenze('breite', s); s.breite = Math.min(b, Math.max(a, s.breite * (d / 2 - i) / (x - i))); } s.breite = +s.breite.toFixed(1); }
export function setzeSchirm(s, h) { const ab = s.rahmen - s.hoehe; for (let n = 0; n < 3; n++) { einmitten(s); setze(s, 'rahmen', s.rahmen + h - gesamt(s).schirm); } if (!s.mittig) { setze(s, 'hoehe', s.rahmen - ab); setze(s, 'rahmen', s.hoehe + ab); } einmitten(s); }
export const hoehenRegler = s => ['deckH', 'mastL'].find(k => G.art(s).regler.includes(k) && (k !== 'deckH' || !G.art(s).frei));       // was sich bei „Gesamthöhe“ ändert
export function setzeHoehe(s, h) { const k = hoehenRegler(s); if (k) setze(s, k, s[k] + h - gesamt(s).h); }
export function skaliere(s, f) {                             // alles außer Birne, Fassung und Passungen
  const g = gesamt(s), ab = s.rahmen - s.hoehe;
  for (const k of ['oD', 'uD', 'oI', 'uI', 'band', 'lAussen', 'lInnen', 'dicke', 'kerben', 'deckH', 'mastL', 'fussD']) if (k in s && (k !== 'deckH' || hoehenRegler(s) === 'deckH')) setze(s, k, s[k] * f);
  for (const q of ['o', 'u']) s[q + 'I'] = Math.min(s[q + 'I'], s[q + 'D'] - 4 * s.steck - 2);
  setze(s, 'rahmen', s.rahmen * f); setze(s, 'hoehe', s.rahmen - ab); setzeDurchmesser(s, g.d * f); einmitten(s);
}
export function vorlageAnwenden(s) { if (s.tpl === 'eigen') return; const f = G.vorlage(s.tpl, s.a, s.b, s.bauch); s.punkte = f.punkte; s.zu = f.zu; einmitten(s); }