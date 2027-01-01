import * as G from './geo.js';
import { bewerte, kalibriere, messwert, verschiebung, verfeinert, farbton, DAUERFEST, MODUL } from './statik.js';
import { zeichnung } from './plan.js';
import { SOCKEL, FARBEN, FILAMENTE, farbname, einmitten, VERB, REGLER, START, WAHL, BETTEN, BIRNEN, EX, EXGRENZEN, bettMass, dateiname, exSaeubern, grenze, setze, artWechseln, saeubern, gesamt, setzeDurchmesser, setzeSchirm, setzeHoehe, hoehenRegler, skaliere, vorlageAnwenden } from './werte.js';
import { gramm, grenzen, vereint, platten, plattenNetz, dreimf } from './export.js';
import { assistent, vorlagenBild, zuGross, einpassen as aufsBett } from './assistent.js';
import { birnenPfad } from './bild.js';
import { GARNE, STAND, LAUF, GRAMM, DICKE, garn as garnWahl, garnName, farbband, verlaufCss } from './wolle.js';
const $ = i => document.getElementById(i), de = (x, n = 0) => x.toLocaleString('de-DE', { minimumFractionDigits: n, maximumFractionDigits: n });

let zug = null, box = [-60, -10, 300, 380];
for (const [v, n] of SOCKEL) $('sArt').add(new Option(n, v)); for (const [v, n] of G.LOCHFORMEN) $('lForm').add(new Option(n, v));
for (const [v, n] of BETTEN) $('bett').add(new Option(n, v)); for (const [v, n] of BIRNEN) $('birne').add(new Option(n, v));
let S = saeubern(null), erg = null, wahl = -1, werk = 'punkte', strich = null, raster = false, bereit = false;

// ---------- Verlauf ----------
let hist = [], hi = -1;
function merken() {
  const j = JSON.stringify(S); if (hist[hi] === j) return;
  hist = hist.slice(Math.max(0, hi - 80), hi + 1); hist.push(j); hi = hist.length - 1; knoepfe();
  try { localStorage.setItem('rippen-generator', j); } catch {}
  projektTitel();
}
const knoepfe = () => { $('zurueck').disabled = hi < 1; $('vor').disabled = hi >= hist.length - 1; };
function springe(d) { if (!hist[hi + d]) return; hi += d; const st = S.stand; S = JSON.parse(hist[hi]); S.stand = Math.max(st, S.stand); wahl = -1; strich = null; zeigeWerte(); neu(); knoepfe(); projektTitel(); }
$('zurueck').onclick = () => springe(-1); $('vor').onclick = () => springe(1);
addEventListener('keydown', e => {
  const feld = /INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range';
  if ((e.ctrlKey || e.metaKey) && !feld) { const k = e.key.toLowerCase(); if (k === 'z') { e.preventDefault(); springe(e.shiftKey ? 1 : -1); } if (k === 'y') { e.preventDefault(); springe(1); } }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); if (!document.querySelector('dialog[open]')) $('p-sichern').click(); }
  if ((e.key === 'Delete' || e.key === 'Backspace') && !feld && wahl >= 0) { e.preventDefault(); loeschen(); }
  if (e.key === 'Escape' && strich) { strich = null; zeichne(); }
  if (e.key === 'Enter' && werk === 'linie' && strich && !feld && e.target.tagName !== 'BUTTON') linieFertig();
});

// ---------- Regler ----------
const kordelTief = () => { S.rTief = Math.max(S.rTief, +(S.kordel + .3).toFixed(1)); };
for (const [g, k, name, a, b, st, eh] of REGLER) {
  const d = document.createElement('div'); d.className = 'r'; d.id = 'z-' + k;
  d.innerHTML = `<label for="n-${k}"><b style="font-weight:500">${name}</b> <span>${eh}</span></label><input type="number" id="n-${k}" min="${a}" max="${b}" step="${st}"><input type="range" id="s-${k}" min="${a}" max="${b}" step="${st}" aria-label="${name || k}">`;
  $('r-' + g).append(d);
  const stelle = (x, fertig) => { const s = $('s-' + k); if (!Number.isFinite(x)) return; const alt = S[k]; S[k] = Math.min(+s.max, Math.max(+s.min, x)); if (k === 'hoehe') setze(S, 'rahmen', S.rahmen + S[k] - alt);   // Rahmen wächst mit, eigener Regler bleibt
    if (k === 'kordel') kordelTief();      // dickerer Faden braucht mindestens so tiefe Rillen
    if (k[0] === 'w') { S[k] = +S[k]; zeigeWerte(k); raumGarn?.(); if (fertig) merken(); return; }
    if (/^[ou][DI]$/.test(k)) { const q = k[0]; S[q + 'I'] = Math.min(S[q + 'I'], S[q + 'D'] - 4 * S.steck - 2); } if (k === 'steck') for (const q of ['o', 'u']) S[q + 'I'] = Math.min(S[q + 'I'], S[q + 'D'] - 4 * S.steck - 2); if (['a', 'b', 'bauch'].includes(k)) ausVorlage(); zeigeWerte(k); neu(); if (fertig) merken(); };
  $('s-' + k).oninput = e => stelle(e.target.valueAsNumber); $('s-' + k).onchange = merken;
  $('n-' + k).onchange = e => { stelle(e.target.valueAsNumber, true); zeigeWerte(); };
}
const BESONDERS = [...new Set(G.ARTEN.flatMap(a => a.regler))].filter(k => k !== 'uForm');              // nur bei manchen Arten sichtbar
function ausVorlage() { if (S.tpl === 'eigen') return; vorlageAnwenden(S); wahl = -1; }

const VERBTEXT = { steck: 'Rippe und Platte stecken ineinander, der Faden hält alles zusammen. Lässt sich auch kleben.', klemm: 'Kleine Noppen im Schlitz der Rippe drücken auf die Platte. Hält ohne Teile, sitzt strammer als nur gesteckt.', stift: 'Ein Stück Filament (1,75 mm) geht senkrecht durch Rippe und Platte. Passt ab 4 mm Rippendicke.', m3: 'Eine M3-Schraube je Verbindung. Braucht einen höheren Block und mindestens 6 mm Rippendicke.' };
function rilleZeigen() {                                     // Querschnitt der Rille mit Faden, außen ist rechts
  const q = G.rillenProfil(S), T = Math.max(q.kt + 1.2, 4), h = Math.max(T * .77, S.kordel + S.kBreit + 2), p = q.profil.map(([a, b]) => [-Math.max(a, 0), b]), d = [...p, ...[...p].reverse().map(([a, b]) => [a, -b])].map(a => a.map(x => x.toFixed(2)).join(' ')).join('L');
  $('r-skizze').innerHTML = `<svg viewBox="${-T} ${-h / 2} ${T + .8} ${h}" role="img" aria-label="Querschnitt der Rille"><path d="M${-T} ${-h}H0V${h}H${-T}Z" fill="var(--holz)"/><path d="M${d}Z" fill="var(--blatt)"/><circle cx="${-q.lage}" cy="0" r="${S.kordel / 2}" fill="var(--akz)"/></svg><span>Engste Stelle ${de(q.eng, 2)} mm<br>Kordel ${de(S.kordel, 1)} mm<br>Außen ist rechts</span>`;
}
// Gesamtmaße: wirken auf mehrere Werte zugleich
const GESAMT = [['d', 'Durchmesser gesamt', s => gesamt(s).d, setzeDurchmesser, 120, 640], ['schirm', 'Schirmhöhe', s => gesamt(s).schirm, setzeSchirm, 70, 420], ['h', 'Gesamthöhe', s => gesamt(s).h, setzeHoehe, 130, 2200]];
for (const [k, name, , f, a, b] of GESAMT) {
  const d = document.createElement('div'); d.className = 'r'; d.id = 'z-g-' + k;
  d.innerHTML = `<label for="n-g-${k}"><b style="font-weight:500">${name}</b> <span>mm</span></label><input type="number" id="n-g-${k}" min="${a}" max="${b}" step="1"><input type="range" id="s-g-${k}" min="${a}" max="${b}" step="1" aria-label="${name}">`; $('r-gesamt').append(d);
  const tu = x => { if (!Number.isFinite(x)) return; f(S, Math.min(b, Math.max(a, x))); box.fest = false; zeigeWerte(); neu(); };
  $('s-g-' + k).oninput = e => tu(e.target.valueAsNumber); $('s-g-' + k).onchange = merken; $('n-g-' + k).onchange = e => { tu(e.target.valueAsNumber); merken(); };
}
for (const b of document.querySelectorAll('[data-f]')) b.onclick = () => { skaliere(S, +b.dataset.f); box.fest = false; zeigeWerte(); neu(); merken(); einpassen = true; };
$('g-bett').onclick = () => { aufsBett(S); box.fest = false; zeigeWerte(); neu(); merken(); einpassen = true; };

// Rubriken: gemerkt wird, was offen ist; geschlossen zeigt die Kopfzeile die wichtigsten Werte
const RUB = [...document.querySelectorAll('details.rub')];
try { const o = JSON.parse(localStorage.getItem('rippen-rubriken')); if (Array.isArray(o)) for (const d of RUB) d.open = o.includes(d.id); } catch {}
for (const d of RUB) d.addEventListener('toggle', () => { try { localStorage.setItem('rippen-rubriken', JSON.stringify(RUB.filter(x => x.open).map(x => x.id))); } catch {} $('alle').textContent = RUB.some(x => x.open) ? 'Alle zuklappen' : 'Alle aufklappen'; });
$('alle').onclick = () => { const auf = !RUB.some(x => x.open); for (const d of RUB) d.open = auf; };
function kopfzeilen() {
  const A = G.art(S), g = gesamt(S), t = { art: A.name, form: G.VORLAGEN.find(v => v.id === S.tpl)?.name || 'Eigene Form', groesse: `Ø ${de(g.d)} × ${de(g.h)} mm`, rippe: `${S.anzahl} × ${de(S.dicke, 1)} mm`, o: `Ø ${de(S.oD)}, ${de(S.oH, 1)} dick`, u: A.haengt ? `Ø ${de(S.uD)}, ${de(S.uH, 1)} dick` : `Ø ${de(S.uD)}${A.regler.includes('deckH') ? `, ${de(S.deckH)} hoch` : ''}`, mast: 'mastL' in S ? `Ø ${de(S.mastD)} × ${de(S.mastL)} mm` : '', luft: $('lForm').selectedOptions[0]?.text || '', birne: `Ø ${de(S.birneD)} × ${de(S.birneL)} mm`, faden: `${S.kerben} Rillen, ${de(S.rTief, 1)} mm tief`, pass: VERB.find(v => v[0] === G.verbindung(S))[1], nr: S.gAn ? [S.gJe && `Zahl ${S.gJe}`, S.gStr && `Strich ${S.gStr}`].filter(Boolean).join(', ') || 'leer' : S.gRing ? 'nur Rippennummern' : 'aus', farbe: `Rippen ${farbname(S.fRippe)}`, wolle: `Kauni ${garnWahl(S).id}, ${de(S.kordel, 1)} mm`, druck: S.bett === 'ohne' ? 'ohne Begrenzung' : bettMass(S).slice(0, 2).join(' × ') };
  for (const k in t) $('k-' + k).textContent = t[k];
}
function zeigeWerte(ohne) {
  const v = G.VORLAGEN.find(x => x.id === S.tpl);
  for (const k of ['a', 'b']) {
    const f = v?.[k]; $('z-' + k).hidden = !f; $('z-' + k).style.display = f ? '' : 'none';
    if (f) { $('z-' + k).querySelector('b').textContent = f[0]; for (const i of ['s-', 'n-']) { $(i + k).min = f[1]; $(i + k).max = f[2]; } $('s-' + k).ariaLabel = f[0]; }
  }
  $('z-bauch').style.display = v ? '' : 'none'; $('r-versatz').hidden = S.muster !== 'versetzt';
  for (const [, k] of REGLER) { $('s-' + k).value = S[k]; if (!(k === ohne && document.activeElement === $('n-' + k))) $('n-' + k).value = +(+S[k]).toFixed(2); }
  const A = G.art(S); for (const [, k] of REGLER) if (k !== 'a' && k !== 'b') { const [a, b] = grenze(k, S); for (const i of ['s-', 'n-']) { $(i + k).min = a; $(i + k).max = b; } }
  for (const k of BESONDERS) $('z-' + k).style.display = A.regler.includes(k) && !A.verborgen?.(S).includes(k) ? '' : 'none'; for (const [k, t] of Object.entries(A.titel?.(S) || {})) $('z-' + k).querySelector('b').textContent = t; $('z-sArt').hidden = !A.sockelwahl; $('rub-mast').hidden = !A.abschnitt; if (A.abschnitt) $('h-mast').textContent = A.abschnitt;
  $('h-o').textContent = A.namen.oben; $('h-u').textContent = A.namen.unten;
  for (const k in WAHL) if ($(k)) $(k).value = S[k]; $('lVersetzt').checked = S.lVersetzt; $('lGleich').checked = S.lGleich; $('verb').value = G.verbindung(S); $('mittig').checked = S.mittig; $('verb-info').textContent = VERBTEXT[G.verbindung(S)]; for (const k of ['hoehe', 'oL', 'uL', 'rahmen']) $('z-' + k).hidden = S.mittig; $('z-zwick').hidden = S.rForm === 'einfach'; $('z-hals').hidden = S.rForm !== 'engpass'; rilleZeigen(); $('z-uForm').hidden = !A.regler.includes('uForm'); $('h-l').textContent = 'Lüftung: ' + A.namen.deck; $('lueft').hidden = S.lForm === 'keine';
  const feld = S.lTeilung === 'feld', pk = S.lPaket > 1; const stg = S.lMass === 'steg', gl = stg && S.lGleich; for (const [k, da] of [['lBreite', !stg], ['lGleich', stg], ['lStegU', stg], ['lStegP', stg && !gl && pk], ['lStegR', stg && !gl && feld], ['lSteg', S.lReihen > 1 && !gl], ['lVersetzt', S.lReihen > 1], ['lAnzahl', !feld], ['lProFeld', feld], ['lGrad', S.lTeilung === 'grad' || (feld && S.lProFeld > 1 && !stg)], ['lDreh', !(feld && stg)], ['lEinheit', pk && !stg], ['lPgrad', pk && !stg && S.lEinheit === 'grad'], ['lPmm', pk && !stg && S.lEinheit === 'mm']]) $('z-' + k).hidden = !da;
  $('n-lStegU').labels[0].querySelector('b').textContent = gl ? 'Steg' : pk ? 'Steg zwischen Paketen' : 'Steg zwischen Löchern'; $('n-lAnzahl').labels[0].querySelector('b').textContent = pk ? 'Anzahl Pakete' : 'Anzahl Löcher'; $('n-lProFeld').labels[0].querySelector('b').textContent = pk ? 'Pakete je Rippenfeld' : 'Löcher je Rippenfeld';
  for (const b of $('typ').children) b.setAttribute('aria-pressed', b.dataset.typ === S.typ);
  for (const [k, , les] of GESAMT) { const x = Math.round(les(S)); $('n-g-' + k).value = x; $('s-g-' + k).value = x; } $('z-g-h').style.display = hoehenRegler(S) ? '' : 'none'; $('g-bett').hidden = !zuGross(S);
  for (const k of ['bettX', 'bettY', 'bettZ']) $('z-' + k).style.display = S.bett === 'eigen' ? '' : 'none'; $('birne').value = BIRNEN.some(b => b[0] === `${S.birneD}x${S.birneL}`) ? `${S.birneD}x${S.birneL}` : 'eigen';
  $('muster').value = S.muster; $('bett').value = S.bett; $('fenster').checked = S.fenster; $('strebe').checked = S.strebe; $('strebe').disabled = !S.fenster;
  for (const b of $('vorlagen').children) b.setAttribute('aria-pressed', b.dataset.t === S.tpl);
  for (const k of ['gAn', 'gRing']) $(k).checked = S[k]; $('w-nr').value = S.nArt; for (const [k, da] of [['gJe', S.gAn], ['gStr', S.gAn], ['gSL', S.gAn && S.gStr > 0], ['gH', S.gAn && S.gJe > 0], ['gT', S.gAn || S.gRing], ['gRH', S.gRing], ['gSeite', S.gAn]]) $('z-' + k).hidden = !da;
  for (const b of document.querySelectorAll('.sprung button')) b.setAttribute('aria-pressed', S[b.dataset.k] === +b.dataset.sprung);
  $('wDick').value = S.kordel; for (const b of $('wDicken').children) b.setAttribute('aria-pressed', S.kordel === +b.dataset.sprung); $('wDickInfo').textContent = `Gilt auch für die Rillen. Kauni 8/2 hat etwa ${de(DICKE)} mm (geschätzt), am Faden nachmessen.`;
  farbenZeigen(); garnZeigen(); kopfzeilen();
}
const dickeSetzen = x => { if (!Number.isFinite(x)) return; S.kordel = Math.min(5, Math.max(.6, x)); kordelTief(); zeigeWerte(); neu(); merken(); };
$('wDick').onchange = e => { dickeSetzen(e.target.valueAsNumber); zeigeWerte(); };
for (const w of [.8, 1, 1.2, 1.5, 2, 2.5, 3]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.sprung = w; b.textContent = de(w, w % 1 ? 1 : 0); b.onclick = () => dickeSetzen(w); $('wDicken').append(b); }
// Farben der Bauteile
const farbTeile = () => { const A = G.art(S); return [['fRippe', 'Rippen'], ['fRing', A.haengt ? A.namen.unten : A.namen.oben], ['fDeck', A.haengt ? A.namen.oben : A.namen.unten], ...(A.abschnitt ? [['fFuss', 'Fuß'], ['fRohr', 'Rohr']] : []), ['fKabel', A.haengt ? 'Fassung und Kabel' : 'Fassung']]; };
const TEILFARBE = { rippe: 'fRippe', ring: 'fRing', sockel: 'fDeck', buegel: 'fDeck', fuss: 'fFuss' };
let raumFarben = null;
function farbeSetzen(k, f, fertig = true) { S[k] = f.toLowerCase(); farbenZeigen(); kopfzeilen(); raumFarben?.(); zeichne(); planBald(); if (fertig) merken(); }
function farbenZeigen() {
  const l = farbTeile(), sig = l.join(), box = $('farben'); if (box.dataset.sig !== sig) { box.dataset.sig = sig; box.replaceChildren(...l.map(([k, n]) => { const d = document.createElement('div'); d.className = 'farbe'; d.innerHTML = `<label for="c-${k}">${n}</label><input type="color" id="c-${k}" title="Eigene Farbe"><div class="muster" role="group" aria-label="Farbe ${n}">${FILAMENTE.map(([f, t]) => `<button type="button" data-farbe="${f}" title="${t}" aria-label="${t}" style="background:${f}"></button>`).join('')}</div>`; const i = d.querySelector('input'); i.oninput = () => farbeSetzen(k, i.value, false); i.onchange = () => farbeSetzen(k, i.value); for (const b of d.querySelectorAll('button')) b.onclick = () => farbeSetzen(k, b.dataset.farbe); return d; })); }
  for (const [k] of l) { const i = $('c-' + k); i.value = S[k]; for (const b of i.parentNode.querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.farbe === S[k]); }
}
for (const k of ['gJe', 'gStr']) {             // gängige Sprünge zum Antippen, das Zahlenfeld nimmt jeden anderen Wert
  const d = document.createElement('div'); d.className = 'sprung'; d.setAttribute('role', 'group'); d.setAttribute('aria-label', REGLER.find(r => r[1] === k)[2]);
  for (const w of [0, 1, 2, 5, 10, 20, 50]) { const b = document.createElement('button'); b.type = 'button'; b.dataset.k = k; b.dataset.sprung = w; b.textContent = w || 'Aus'; b.title = w ? `Jede ${w}. Rille`.replace('1. ', '') : 'Aus'; b.onclick = () => { S[k] = w; zeigeWerte(); neu(); merken(); }; d.append(b); }
  $('z-' + k).append(d); $('z-' + k).classList.add('ohneregler');
}
for (const a of G.ARTEN) { const b = document.createElement('button'); b.dataset.typ = a.id; b.textContent = a.name; b.onclick = () => { if (S.typ === a.id) return; artWechseln(S, a.id); wahl = -1; box.fest = false; zeigeWerte(); neu(); merken(); einpassen = true; }; $('typ').append(b); }
for (const k in WAHL) if ($(k)) $(k).onchange = e => { S[k] = e.target.value; zeigeWerte(); neu(); merken(); };
$('lGleich').onchange = e => { S.lGleich = e.target.checked; if (!S.lGleich) S.lSteg = Math.min(15, S.lStegU); zeigeWerte(); neu(); merken(); };
$('verb').append(...VERB.map(([v, n]) => new Option(n, v)));
$('verb').onchange = e => { S[G.haengt(S) ? 'vH' : 'vT'] = e.target.value; zeigeWerte(); neu(); merken(); };
$('mittig').onchange = e => { S.mittig = e.target.checked; zeigeWerte(); neu(); merken(); };
$('lVersetzt').onchange = e => { S.lVersetzt = e.target.checked; neu(); merken(); };
$('muster').onchange = e => { S.muster = e.target.value; zeigeWerte(); neu(); merken(); };
$('birne').onchange = e => { if (e.target.value !== 'eigen') [S.birneD, S.birneL] = e.target.value.split('x').map(Number); zeigeWerte(); neu(); merken(); };
$('bett').onchange = e => { S.bett = e.target.value; zeigeWerte(); neu(); merken(); };
// Wolle: nur echte Farben
for (const g of GARNE) { const b = document.createElement('button'), f = document.createElement('i'), t = document.createElement('b'), n = document.createElement('small'); b.type = 'button'; b.dataset.garn = g.id; f.style.background = verlaufCss(g); t.textContent = g.id; n.textContent = g.name; b.append(f, t, n); b.onclick = () => { S.wGarn = g.id; zeigeWerte(); raumGarn?.(); if (erg) pruefe(); merken(); }; $('wGarne').append(b); }
$('wStand').textContent = `Preise und Verfügbarkeit: ${STAND}`;
function garnZeigen() {
  const g = garnWahl(S), uni = g.farben.length < 2; for (const b of $('wGarne').children) b.setAttribute('aria-pressed', b.dataset.garn === g.id);
  $('wName').textContent = garnName(S); $('wPreis').textContent = `100 % Wolle, 150 g = ca. ${LAUF} m, ab ${de(g.preis, 2)} €`; $('wLink').href = g.url; $('z-wRapport').hidden = $('z-wStart').hidden = $('wInfo').hidden = uni; $('wInfo').textContent = 'Der Hersteller nennt die Länge eines Durchlaufs nicht. 60 m ist ein Schätzwert, am Knäuel nachmessen.';
}
for (const k of ['gAn', 'gRing']) $(k).onchange = e => { S[k] = e.target.checked; zeigeWerte(); neu(); merken(); };
$('w-nr').onchange = e => { S.nArt = e.target.value; zeigeWerte(); neu(); merken(); };
for (const i of ['fenster', 'strebe']) $(i).onchange = e => { S[i] = e.target.checked; zeigeWerte(); neu(); merken(); };

for (const v of G.VORLAGEN) {
  const b = document.createElement('button'); b.dataset.t = v.id; b.innerHTML = vorlagenBild(v);
  b.onclick = () => { S.tpl = v.id; S.a = v.a?.[3] ?? 0; S.b = v.b?.[3] ?? 0; S.bauch = 0; ausVorlage(); werkzeug('punkte'); zeigeWerte(); neu(); merken(); };
  $('vorlagen').append(b);
}

// ---------- Fenster: Breite ziehen, ein- und ausblenden ----------
const F = { z: 50, e: 330, p: 54, aus: [] }; try { const o = JSON.parse(localStorage.getItem('rippen-fenster')); if (Number.isFinite(o?.z)) F.z = o.z; if (Number.isFinite(o?.e)) F.e = o.e; if (Number.isFinite(o?.p)) F.p = o.p; if (Array.isArray(o?.aus)) F.aus = o.aus.filter(x => 'zre'.includes(x)).slice(0, 2); } catch {}
const haupt = document.querySelector('main');
function fensterSetzen(merke = true) {
  F.z = Math.min(85, Math.max(15, F.z)); F.p = Math.min(85, Math.max(20, F.p)); haupt.style.setProperty('--b-p', F.p); F.e = Math.min(Math.max(280, innerWidth * .6), Math.max(260, F.e)); haupt.style.setProperty('--b-z', F.z); haupt.style.setProperty('--b-e', F.e + 'px');
  for (const b of document.querySelectorAll('[data-fe]')) { const aus = F.aus.includes(b.dataset.fe); haupt.classList.toggle('ohne-' + b.dataset.fe, aus); b.setAttribute('aria-pressed', !aus); b.title = aus ? 'Einblenden' : 'Ausblenden'; }
  if (merke) try { localStorage.setItem('rippen-fenster', JSON.stringify(F)); } catch {}
}
for (const b of document.querySelectorAll('[data-fe]')) b.onclick = () => { const k = b.dataset.fe; if (F.aus.includes(k)) F.aus = F.aus.filter(x => x !== k); else if (F.aus.length < 2) F.aus.push(k); fensterSetzen(); };      // eins bleibt immer sichtbar
for (const [id, k, std] of [['t-z', 'z', 50], ['t-e', 'e', 330], ['t-p', 'p', 54]]) {
  const t = $(id), quer = () => k === 'e' || matchMedia('(min-width:1180px)').matches, auf = e => { if (k === 'e') F.e = haupt.getBoundingClientRect().right - e.clientX - 4; else if (k === 'p') { const r = $('editor').getBoundingClientRect(); F.p = (e.clientY - r.top - 4) / r.height * 100; } else { const r = $('sicht').getBoundingClientRect(); F.z = (quer() ? (e.clientX - r.left - 4) / r.width : (e.clientY - r.top - 4) / r.height) * 100; } fensterSetzen(false); };
  t.onpointerdown = e => { if (e.button) return; e.preventDefault(); t.setPointerCapture(e.pointerId); t.classList.add('zieht'); document.body.classList.add('zieht-gerade'); t.onpointermove = auf; };
  t.onlostpointercapture = () => { t.onpointermove = null; t.classList.remove('zieht'); document.body.classList.remove('zieht-gerade'); fensterSetzen(); };
  t.ondblclick = () => { F[k] = std; fensterSetzen(); };
  t.onkeydown = e => { const d = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 }[e.key]; if (!d) return; e.preventDefault(); if (k === 'e') F.e -= d * 20; else F[k] += d * 3; fensterSetzen(); };
}
addEventListener('resize', () => fensterSetzen(false)); fensterSetzen(false);

// ---------- Zeichenfläche ----------
const svg = $('zeichnung'), NS = 'http://www.w3.org/2000/svg';
const HINT = { punkte: 'Punkt ziehen, auf die Kontur tippen für einen neuen Punkt, in die Fläche greifen zum Verschieben.', frei: 'Außenkontur in einem Zug zeichnen, von oben nach unten, oder als geschlossene Form.', linie: 'Eckpunkte nacheinander antippen, dann „Linie fertig“. Auf den ersten Punkt tippen schließt die Form.' };
function werkzeug(w) { werk = w; strich = null; wahl = -1; for (const b of document.querySelectorAll('[data-w]')) b.setAttribute('aria-pressed', b.dataset.w === w); $('hinweis').textContent = HINT[w]; zeichne(); }
for (const b of document.querySelectorAll('[data-w]')) b.onclick = () => werkzeug(b.dataset.w);
$('raster').onclick = () => { raster = !raster; $('raster').setAttribute('aria-pressed', raster); zeichne(); };

const kontrast = f => { const [r, g, b] = [1, 3, 5].map(i => parseInt(f.slice(i, i + 2), 16) / 255); return .3 * r + .59 * g + .11 * b > .42 ? '#3a2212' : '#f0d9b0'; };      // Gravur auf heller und dunkler Farbe lesbar
const pfad = p => 'M' + p.map(q => q[0].toFixed(2) + ' ' + (-q[1]).toFixed(2)).join('L') + 'Z';
let px = 1;
function zeichne() {
  const w = svg.clientWidth || 400, h = svg.clientHeight || 400, H = G.halter(S), rm = H.o.z, A = G.art(S), D0 = G.deck(S);
  if (!zug && !strich || !box.fest) {                          // Ausschnitt beim Zeichnen nicht verändern
    const zs = S.punkte.map(p => G.zuMM(S, p)), u = Math.max(A.frei ? -400 : -12, Math.min(D0 - 44, ...zs.map(p => p[1] - 18))), o = Math.max(rm + 32, ...zs.map(p => p[1] + 16)), re = Math.max(A.innen + S.breite + 22, ...zs.map(p => p[0] + 16));
    px = Math.max((o - u) / h, (re + 34) / w); const a = w * px, c = h * px;
    box = [Math.max(-a / 2, Math.min(-34, re - a)), (u + o) / 2 - c / 2, a, c]; box.fest = true;
  }
  const [, y0, bw, bh] = box;
  svg.setAttribute('viewBox', `${box[0]} ${-(y0 + bh)} ${bw} ${bh}`);
  $('e-oben').style.setProperty('--holz', S.fRippe); $('e-oben').style.setProperty('--nuss', S.fDeck);
  let g = ''; const x1 = box[0] + bw, y1 = y0 + bh, st = 'vector-effect="non-scaling-stroke"', r = 10;
  for (let x = Math.ceil(box[0] / r) * r; x < x1; x += r) g += `<path d="M${x} ${-y1}V${-y0}" stroke="var(--linie)" stroke-width="${x % 50 ? .4 : 1}" ${st}/>`;
  for (let y = Math.ceil(y0 / r) * r; y < y1; y += r) g += `<path d="M${box[0]} ${-y}H${x1}" stroke="var(--linie)" stroke-width="${y % 50 ? .4 : 1}" ${st}/>`;
  // Umgebung: Sockel, Birne, Ring
  const hg = A.haengt, ko = hg ? null : A.koerper(S), so = hg ? [] : [[0, D0], [H.u.ra + 1, D0], [H.u.ra + 2, D0 - 1], ...ko, [0, ko.at(-1)[1]]], sp = hg ? [] : [...so.slice(0, -1), ...so.slice(0, -1).map(p => [-p[0], p[1]]).reverse()];
  const quer = (h, voll) => (voll ? [[-h.ra, h.ra * 2]] : [[h.ri, h.ra - h.ri], [-h.ra, h.ra - h.ri]]).map(([x, b]) => `<rect x="${x}" y="${-h.z - h.d / 2}" width="${b}" height="${h.d}"/>`).join('');
  g += `<g fill="var(--nuss)" stroke="#4a2f1c" stroke-width=".8" opacity=".3">${quer(H.o, hg)}${hg ? quer(H.u) + `<rect x="-3" y="${-y1}" width="6" height="${Math.max(0, y1 - rm - H.o.d / 2)}"/>` : `<path d="${(A.bild?.(S) || [sp]).map(pfad).join('')}"/>`}</g>`;
  g += `<g fill="none" stroke="var(--leise)" stroke-width="1.2" stroke-dasharray="4 4"><path ${st} d="M0 ${-y1}V${-y0}"/><path ${st} transform="translate(0 ${hg ? -rm - 2.5 : -D0}) scale(1 ${hg ? -1 : 1})" d="${birnenPfad(S.birneD, S.birneL)}"/></g>`;
  if (erg) {
    g += `<path data-flaeche d="${erg.polys.map(pfad).join('')}" fill="var(--holz)" fill-rule="evenodd" stroke="#4a2f1c" stroke-width="1.2" ${st} opacity="${strich ? .25 : 1}" style="cursor:move"/>`;
    if (erg.nummern) g += `<path d="${erg.nummern.oben.map(l => 'M' + l.map(q => q[0].toFixed(2) + ' ' + (-q[1]).toFixed(2)).join('L')).join('')}" fill="none" stroke="${kontrast(S.fRippe)}" stroke-width="${G.strichbreite(S)}" stroke-linecap="round" stroke-linejoin="round" pointer-events="none"/>`;
    if (!strich) erg.K.F?.forEach((p, i) => { if (erg.K.schlupf[i] && !haelt(S)) g += `<circle cx="${p[0]}" cy="${-p[1]}" r="${4 * px}" fill="none" stroke="var(--rot)" stroke-width="2" ${st}/>`; });
  }
  if (erg?.stab && erg.stab.faktor < 2 && erg.stab.art === 'biegung' && !strich) g += `<circle cx="${erg.stab.ort[0]}" cy="${-erg.stab.ort[1]}" r="${11 * px}" fill="var(--rot)" opacity=".55"><title>Schwächste Stelle</title></circle>`;
  if (strich) {
    g += `<path d="${'M' + strich.map(p => p[0] + ' ' + -p[1]).join('L')}" fill="none" stroke="var(--akz)" stroke-width="3" stroke-linejoin="round" ${st}/>`;
    if (werk === 'linie') strich.forEach((p, i) => g += `<circle cx="${p[0]}" cy="${-p[1]}" r="${(i ? 5 : 8) * px}" fill="var(--akz)"/>`);
  } else if (werk === 'punkte') {
    const P = S.punkte.map(p => [...G.zuMM(S, p), p[2]]), k = G.kurve(P, S.zu); if (S.zu) k.push(k[0]);
    const d = 'M' + k.map(p => p[0].toFixed(2) + ' ' + (-p[1]).toFixed(2)).join('L');
    g += `<path d="${d}" fill="none" stroke="var(--akz)" stroke-width="2" ${st}/><path data-kurve d="${d}" fill="none" stroke="transparent" stroke-width="18" ${st} style="cursor:copy"/>`;
    P.forEach((p, i) => { const q = 6.5 * px, a = i === wahl ? 'var(--akz)' : 'var(--bg)';
      g += (p[2] ? `<rect x="${p[0] - q}" y="${-p[1] - q}" width="${2 * q}" height="${2 * q}"` : `<circle cx="${p[0]}" cy="${-p[1]}" r="${q * 1.1}"`) + ` fill="${a}" stroke="var(--akz)" stroke-width="2.5" ${st}/>`;
      g += `<circle data-p="${i}" cx="${p[0]}" cy="${-p[1]}" r="${15 * px}" fill="transparent" style="cursor:grab"/>`; });
  }
  const fs = 13 * px;
  g += `<g font-size="${fs}" fill="var(--leise)" font-family="Barlow,sans-serif"><text x="${box[0] + 6 * px}" y="${-rm + fs / 3}">${A.namen.obenKurz}</text><text x="${box[0] + 6 * px}" y="${hg ? -H.u.z + fs / 3 : -Math.max(D0 - 80, y0 + 16 * px)}">${A.namen.untenKurz}</text><text x="${x1 - 6 * px}" y="${-y0 - 6 * px}" text-anchor="end">Kästchen 10 mm</text></g>`;
  svg.innerHTML = g;
  $('ecke').hidden = $('weg').hidden = !(werk === 'punkte' && wahl >= 0); if (wahl >= 0) $('ecke').textContent = S.punkte[wahl]?.[2] ? 'Punkt rund' : 'Punkt eckig';
  $('fertig').hidden = !(werk === 'linie' && strich?.length > 1);
}
const ort = (e, fang = true) => { const b = svg.getBoundingClientRect(); let x = box[0] + (e.clientX - b.left) * px, z = box[1] + (b.bottom - e.clientY) * px; if (raster && fang) { x = Math.round(x / 5) * 5; z = Math.round(z / 5) * 5; } return [x, z]; };
svg.addEventListener('pointerdown', e => {
  if (e.button) return; e.preventDefault(); svg.setPointerCapture(e.pointerId); const q = ort(e);
  if (werk === 'frei') { strich = [ort(e, false)]; zug = { frei: 1 }; return; }
  if (werk === 'linie') {
    if (strich && strich.length > 2 && Math.hypot(ort(e, false)[0] - strich[0][0], ort(e, false)[1] - strich[0][1]) < 14 * px) { linieFertig(true); return; }
    (strich ||= []).push(q); zeichne(); return;
  }
  const t = e.target;
  if (t.dataset.p !== undefined) { wahl = +t.dataset.p; zug = { i: wahl }; }
  else if (t.dataset.kurve !== undefined) {
    // neuen Punkt an der Stelle einfügen, die der Kurve zwischen zwei Punkten am nächsten liegt
    const P = S.punkte.map(p => [...G.zuMM(S, p), p[2]]), k = G.kurve(P, S.zu), m = ort(e, false);
    if (S.zu) k.push(k[0]);
    const nah = p => { let b = 1e9, w = 0; for (let i = 1; i < k.length; i++) { const u = k[i - 1], v = k[i], dx = v[0] - u[0], dy = v[1] - u[1], f = Math.max(0, Math.min(1, ((p[0] - u[0]) * dx + (p[1] - u[1]) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(u[0] + dx * f - p[0], u[1] + dy * f - p[1]); if (d < b - 1e-6) { b = d; w = i - 1 + f; } } return w; };
    const kl = nah(m), lage = P.map(nah), nn = k.length - 1; let best = 0, bd = 1e9;
    P.forEach((_, i) => { if (!S.zu && i === P.length - 1) return; const d = ((kl - lage[i]) % nn + nn) % nn; if (d < bd) { bd = d; best = i; } });
    const beide = P[best][2] && P[(best + 1) % P.length][2];
    S.punkte.splice(best + 1, 0, [...G.vonMM(S, m), beide ? 1 : 0]); S.tpl = 'eigen'; wahl = best + 1; zug = { i: wahl }; zeigeWerte(); neu();
  } else if (t.dataset.flaeche !== undefined) { wahl = -1; zug = { von: q, alt: structuredClone(S.punkte) }; }
  else wahl = -1;
  zeichne();
});
svg.addEventListener('pointermove', e => {
  if (!zug) return;
  if (zug.frei) { for (const c of e.getCoalescedEvents?.() || [e]) { const q = ort(c, false), l = strich.at(-1); if (Math.hypot(q[0] - l[0], q[1] - l[1]) > 1) strich.push(q); } zeichne(); return; }
  const q = ort(e);
  if (zug.von) { const d = [(q[0] - zug.von[0]) / S.breite, (q[1] - zug.von[1]) / G.formHoehe(S)]; if (!d[0] && !d[1]) return; S.punkte = zug.alt.map(p => [p[0] + d[0], p[1] + d[1], p[2]]); }
  else S.punkte[zug.i] = [...G.vonMM(S, q), S.punkte[zug.i][2]];
  if (S.tpl !== 'eigen') { S.tpl = 'eigen'; zeigeWerte(); }
  neu();
});
const los = () => { if (!zug) return; const f = zug.frei; zug = null; if (f) { const s = strich; strich = null; if (s.length > 8) uebernehmen(s, false); else zeichne(); } else { zeichne(); merken(); } };
svg.addEventListener('pointerup', los); svg.addEventListener('pointercancel', los);
function linieFertig(zu) { const s = strich; strich = null; if (s?.length > 1) uebernehmen(s, true, zu); else zeichne(); }
$('fertig').onclick = () => linieFertig(false);
$('ecke').onclick = () => { S.punkte[wahl][2] ^= 1; S.tpl = 'eigen'; zeigeWerte(); neu(); merken(); };
function loeschen() { if (wahl < 0 || S.punkte.length <= (S.zu ? 3 : 2)) return; S.punkte.splice(wahl, 1); wahl = -1; S.tpl = 'eigen'; zeigeWerte(); neu(); merken(); }
$('weg').onclick = loeschen;
new ResizeObserver(() => { box.fest = false; zeichne(); }).observe(svg);

function rdp(p, eps) {                                       // Skizze auf wenige Punkte verdichten
  if (p.length < 3) return p; const a = p[0], b = p.at(-1), l = Math.hypot(b[0] - a[0], b[1] - a[1]); let m = 0, mi = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = l < 1e-6 ? Math.hypot(p[i][0] - a[0], p[i][1] - a[1]) : Math.abs((b[0] - a[0]) * (a[1] - p[i][1]) - (a[0] - p[i][0]) * (b[1] - a[1])) / l; if (d > m) { m = d; mi = i; } }
  return m > eps ? [...rdp(p.slice(0, mi + 1), eps).slice(0, -1), ...rdp(p.slice(mi), eps)] : [a, b];
}
function uebernehmen(p, eckig, zu) {
  const l = p.reduce((s, q, i) => i ? s + Math.hypot(q[0] - p[i - 1][0], q[1] - p[i - 1][1]) : 0, 0);
  if (!eckig) {
    zu = Math.hypot(p[0][0] - p.at(-1)[0], p[0][1] - p.at(-1)[1]) < Math.max(12, l * .08);
    for (let k = 0; k < 3; k++) p = p.map((q, i) => i && i < p.length - 1 ? [(p[i - 1][0] + 2 * q[0] + p[i + 1][0]) / 4, (p[i - 1][1] + 2 * q[1] + p[i + 1][1]) / 4] : q);
    if (zu) { const m = p.reduce((b, q, i) => q[0] < p[b][0] ? i : b, 0); p = [...p.slice(m), ...p.slice(1, m), p[m]]; }
    p = rdp(p, 1.6); if (zu) p = p.slice(0, -1);
  }
  if (!zu && p[0][1] < p.at(-1)[1]) p = [...p].reverse();
  const n = p.length; if (n < 2 || (zu && n < 3)) { zeichne(); return; }
  if (zu) { const x = Math.min(...p.map(q => q[0])); if (x > 64) p = p.map(q => [q[0] - x + 58, q[1]]); }   // Form an den Spant schieben
  const winkel = i => { const a = p[(i - 1 + n) % n], b = p[i], c = p[(i + 1) % n], w = Math.atan2(c[1] - b[1], c[0] - b[0]) - Math.atan2(b[1] - a[1], b[0] - a[0]); return Math.abs(Math.atan2(Math.sin(w), Math.cos(w))); };
  S.punkte = p.map((q, i) => [...G.vonMM(S, q), eckig || (winkel(i) > 1.05 && (zu || (i && i < n - 1))) ? 1 : 0]);
  S.zu = !!zu; S.tpl = 'eigen'; werkzeug('punkte'); zeigeWerte(); neu(); merken();
}

// ---------- Stabilität (rechnet nebenher) ----------
let helfer = null, anfrage = 0; const offen = new Map();
try { helfer = new Worker('./worker.js', { type: 'module' }); helfer.onmessage = e => { offen.get(e.data.id)?.(e.data.r); offen.delete(e.data.id); }; helfer.onerror = () => { helfer = null; for (const [id, f] of offen) f(undefined); offen.clear(); }; } catch { helfer = null; }
const statikDaten = (s, e) => ({ id: ++anfrage, polys: e.trag, dicke: s.dicke - (s.gAn ? s.gT * (s.gSeite === 'beide' ? 2 : 1) : 0), F: e.K.F, nach: e.K.F.map((_, i) => e.K.nach(i)), folge: [...new Set(G.wickelfolge(s, e.K).schritte.map(x => x.von))], anzahl: s.anzahl, zug: s.zug, dehn: s.dehn, luft: ['steck', 'stift'].includes(G.verbindung(s)) ? s.spiel / s.steck : 0, o: G.halter(s).o, u: G.halter(s).u });
async function festigkeit(s, e, mehr = {}) {
  if (!e.K.n) return null;
  const d = { ...statikDaten(s, e), ...mehr };
  if (helfer) { const r = await new Promise(f => { offen.set(d.id, f); helfer.postMessage(d); }); if (r !== undefined) return r; }
  await new Promise(f => setTimeout(f, 20)); return d.messen ? kalibriere(d, d.messen, d.mm) : bewerte(d);
}
let rechnet = null;                                          // nie mehr als eine Rechnung gleichzeitig, danach gleich die neueste Form
async function stabilRechnen() { while (rechnet) await rechnet; const e = erg; if (e.stab !== undefined) return; rechnet = festigkeit(S, e).catch(x => (console.error(x), null)); const r = await rechnet; rechnet = null; if (e !== erg) return stabilRechnen(); e.stab = r; pruefe(); zeichne(); statikZeigen(); planBald(); }
$('stark').onclick = staerken;
async function staerken() {                            // erst dicker, dann breiter, bis Faktor 2 erreicht ist
  const b = $('stark'); b.disabled = true; b.textContent = 'Rechnet …'; const s = structuredClone(S), vor = JSON.stringify(S); let gut = false;
  for (let i = 0; i < 16; i++) {
    const r = await festigkeit(s, G.rippe(s), { ordnung2: false }); if (!r) break; if (r.faktor >= 2 && r.weg <= 3) { gut = true; break; }
    if (s.dicke < 10) s.dicke = Math.min(10, Math.max(s.dicke + .5, Math.ceil(s.dicke * (r.art === 'knick' ? Math.cbrt(2 / r.faktor) : 2 / r.faktor) * 2) / 2)); else if (s.band < 60) s.band = Math.min(60, s.band + 2.5); else break; einmitten(s);
  }
  b.disabled = false; b.textContent = 'Automatisch verstärken';
  if (JSON.stringify(S) !== vor) return; S.dicke = s.dicke; S.band = s.band; zeigeWerte(); neu(); merken();
  $('stark-info').textContent = gut ? `Jetzt ${de(s.dicke, 1)} mm dick, Rahmen ${de(s.band, 1)} mm.` : 'Reicht auch mit größter Dicke und Breite nicht. Weniger Rillen, weniger Fadenzug oder eine rundere Form wählen.';
}

// ---------- Berechnen ----------
let plan = 0, umfeld = '', teile = {};
function neu() { einmitten(S); $('stark-info').textContent = ''; if (!plan) plan = requestAnimationFrame(() => { plan = 0; rechne(); }); }
function rechne() {
  if (!bereit) { zeichne(); return; }
  einmitten(S); try { erg = G.rippe(S); } catch (e) { console.error(e); $('hinweis').textContent = 'Aus dieser Kontur entsteht kein Körper. Mit „Rückgängig“ zurück.'; return; }
  zeichne(); pruefe(); raumNeu?.();
  clearTimeout(rechne.t); rechne.t = setTimeout(umfeldBauen, 160); clearTimeout(rechne.s); rechne.s = setTimeout(stabilRechnen, 320); statikZeigen(); planBald();
}
const sch = () => [S.typ, S.anzahl, S.dicke, S.spiel, S.staebe, S.fassung, S.kabel, S.deckH, S.hoehe, S.oL, S.uL, S.gRing, S.gRH, S.gT, ...G.ARTEN.flatMap(a => (a.eigene || []).map(e => S[e[1]])), S.oD, S.oI, S.oH, S.uD, S.uI, S.uH, S.oForm, S.uForm, S.vH, S.vT, S.steck, S.sArt, S.band, S.lippe, ...Object.keys(S).filter(k => /^l[A-Z]/.test(k)).map(k => S[k])].join();
function umfeldBauen() { const k = sch(); if (k === umfeld) return; teile = { ring: G.ring(S), liste: G.art(S).teile(S).map(x => { const mesh = x.netz(), [a, b] = grenzen(mesh); return { ...x, mesh, hoch: b[2] - a[2], breit: Math.max(b[0] - a[0], b[1] - a[1]) }; }), typ: S.typ, loch: G.lochbild(S), deckNr: G.deckNummern(S) }; zeigeLochbild(); umfeld = k; pruefe(); raumUmfeld?.(); planBald(); }
function zeigeLochbild() {
  const l = teile.loch, r = l.ra + 4, sv = $('draufsicht'); sv.setAttribute('viewBox', `${-r} ${-r} ${2 * r} ${2 * r}`);
  sv.innerHTML = `<path d="${l.polys.map(p => 'M' + p.map(q => q[0].toFixed(2) + ' ' + (-q[1]).toFixed(2)).join('L') + 'Z').join('')}" fill="${S.fDeck}" fill-rule="evenodd"/>`;
  const n = G.haengt(S) ? teile.liste[0]?.mesh.nummern : teile.deckNr; if (n?.striche.length) sv.innerHTML += `<path d="${n.striche.map(z => 'M' + z.map(q => q[0].toFixed(2) + ' ' + (-q[1]).toFixed(2)).join('L')).join('')}" fill="none" stroke="${kontrast(S.fDeck)}" stroke-width="${G.strichbreite(S, S.gRH)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}
function pruefe() {
  const K = erg.K, A = G.art(S), hg = A.haengt, H = G.halter(S), x = Math.max(...erg.umriss.map(p => p[0])), sze = A.szene(S), z0 = Math.min(hg ? H.u.v : sze.boden, ...erg.umriss.map(p => p[1])), z1 = Math.max(...erg.umriss.map(p => p[1]), H.o.z + S.oH / 2), bett = bettMass(S), [bx, by, bz] = bett, of = hg ? H.u : H.o;
  const n = S.anzahl, X = S.ex, liste = teile.typ === S.typ ? teile.liste : [], gR = gramm(erg.mesh, 'PLA', X.waende, fuellung('rippe')), gK = teile.ring ? gramm(teile.ring, 'PLA', X.waende, fuellung('ring')) : 48, gF = K.laenge * GRAMM;
  const g = { PLA: n * gR + gK, PETG: 0 }, massen = [[n * gR, erg.sz], [gK, of.z], [gF, erg.sz], [130, G.deck(S) + 20]];
  for (const q of liste) { const m = gramm(q.mesh, q.mat, X.waende, fuellung(q)); g[q.mat] += m; massen.push([m, q.sz]); } for (const q of A.zukauf?.(S) || []) massen.push([q.g, q.sz]);
  const gewicht = massen.reduce((a, q) => a + q[0], 0), sz = massen.reduce((a, q) => a + q[0] * q[1], 0) / gewicht - z0, kipp = A.fuss ? Math.atan(A.fuss(S) / sz) * 180 / Math.PI : 90, eur = (m, mat) => `ca. ${de(m)} g, ${de(m * X['preis' + mat] / 1000, 2)} €`;
  $('werte').innerHTML = [['Lampe Ø × Höhe', `${de(2 * x)} × ${de(z1 - z0)} mm`], ['PLA', eur(g.PLA, 'PLA')], ['PETG', eur(g.PETG, 'PETG')], ...(A.werte?.(S, de) || []), ['Kordel', `ca. ${de(K.laenge)} m, ${de(gF)} g`], ['Wolle', `${Math.ceil(K.laenge / LAUF)} Knäuel, ${de(Math.ceil(K.laenge / LAUF) * garnWahl(S).preis, 2)} €`], ['Rillen, Abstand', `${K.n}, ${de(K.teilung, 1)} mm`]].map(q => `<dt>${q[0]}</dt><dd>${q[1]}</dd>`).join('');
  const gesamtG = g.PLA + g.PETG, kosten = (g.PLA * X.preisPLA + g.PETG * X.preisPETG) / 1000, infoBox = () => { const s = erg.stab; $('r-info').innerHTML = [['Faden', `${de(Math.ceil(K.laenge))} m`], ['Wolle', `${Math.ceil(K.laenge / LAUF)} Knäuel, ${de(Math.ceil(K.laenge / LAUF) * garnWahl(S).preis, 2)} €`], ['Durchmesser', `${de(2 * x)} mm`], ['Gesamthöhe', `${de(z1 - z0)} mm`], ['Rippen', n], ['Rillen', `${K.n} je Rippe, ${de(n * K.n)} gesamt`], ['Druck', `${de(gesamtG)} g, ${de(kosten, 2)} €`], ['Stabilität', s === undefined ? '…' : s ? `<span${s.faktor < 2 ? ' class="rot"' : ''}>Faktor ${de(Math.floor(s.faktor * 10) / 10, 1)}</span>` : '–']].map(q => `<dt>${q[0]}</dt><dd>${q[1]}</dd>`).join(''); }; infoBox();
  const L = [], ok = (g, a, b) => L.push([g, g ? a : b]);
  const schlupf = K.schlupf.filter(Boolean).length;
  if (erg.W.includes('lose')) ok(false, '', 'Ein Teil der Form hängt nicht am Spant und wurde entfernt.');
  if (erg.W.includes('zerteilt')) ok(false, '', 'Der Rahmen zerfällt. Rahmen oder Form breiter machen oder Rillen flacher.');
  if (!K.n) ok(false, '', 'Kein Platz für Rillen. Die Form muss weiter nach außen reichen.');
  else {
    if (K.n < S.kerben) ok(false, '', `Nur ${K.n} von ${S.kerben} Rillen passen auf die Kontur.`);
    if (S.rTief < S.kordel) ok(false, '', `Rillen mit ${de(S.rTief, 1)} mm flacher als die Kordel (${de(S.kordel, 1)} mm): Der Faden steht über und rutscht leichter heraus.`);
    if (S.rTief > S.band / 2) ok(false, '', `Rillentiefe ${de(S.rTief, 1)} mm ist mehr als die halbe Rahmenbreite (${de(S.band, 1)} mm). Rahmen breiter oder Rillen flacher machen.`);
    { const q = [teile.ring, ...(teile.liste || []).map(x => x.mesh)].reduce((a, m) => a + (m?.nummern?.weg || 0), 0) + (teile.deckNr?.weg || 0); if (S.gRing && q) ok(false, '', `${q} Rippennummern haben auf Platte, Ring oder Sockel keinen Platz und fehlen. Schrift kleiner machen.`); }
    if (erg.nummern?.eng) ok(false, '', `${erg.nummern.eng} gravierte Striche haben keinen Platz und fehlen. Striche kürzen oder den Rahmen verbreitern.`);
    if (erg.nummern?.weg) ok(false, '', `${erg.nummern.weg} gravierte Nummern haben keinen Platz und fehlen. Schrift kleiner machen, weniger Rillen nummerieren oder den Rahmen verbreitern.`);
    { const q = G.rillenProfil(S); if (q.eng < .5) ok(false, '', `Engste Stelle der Rille nur ${de(q.eng, 2)} mm: läuft beim Drucken leicht zu. Zwickmaß verringern.`); if (S.rForm === 'engpass' && q.kt - q.hals / 2 < S.kordel * .9) ok(false, '', 'Hinter der Verengung ist zu wenig Platz für die Kordel. Rille tiefer oder Verengung kürzer machen.'); }
    if (schlupf && haelt(S)) L.push([1, `${schlupf} Rillen, aus denen der Faden nach außen zieht. Die Verengung hält ihn.`]); else ok(!schlupf, 'Faden zieht sich überall in die Rillen.', `${schlupf} Rillen, aus denen der Faden rutschen kann (rot markiert).`);
    ok(!K.stoss, 'Faden läuft frei an den Haltern vorbei.', `${K.stoss} Fäden je Feld stoßen oben oder unten an den Halter.`);
    const B = { ...A.birne, d: S.birneD }, ab = K.minR - B.d / 2; ok(ab >= B.luft, `Abstand Faden zu Birne (Ø ${B.d}): ca. ${de(ab)} mm.`, `Faden nur ca. ${de(Math.max(0, ab))} mm neben der Birne (Ø ${B.d}). Mindestens ${B.luft} mm einhalten, mehr Rippen nehmen.`);
  }
  if (S.kordel > DICKE * 1.3) L.push([1, `Kauni 8/2 ist nur etwa ${de(DICKE)} mm dick (geschätzt). Eingestellt sind ${de(S.kordel, 1)} mm: Kordelstärke senken oder den Faden doppelt nehmen.`]);
  if (S.bett === 'ohne') L.push([1, 'Druckbett wird nicht geprüft.']); else ok(G.passt(erg.umriss, bx, by), 'Rippe passt aufs Druckbett.', 'Rippe ist zu groß für das Druckbett.');
  if (of.ra * 2 > Math.min(bx, by) - 4) ok(false, '', `${hg ? A.namen.untenKurz : A.namen.obenKurz} mit Ø ${de(of.ra * 2)} mm passt nicht aufs Druckbett.`);
  for (const q of liste) { if (q.breit > Math.min(bx, by) - 4) ok(false, '', `${q.name} mit ${de(q.breit)} mm Breite passt nicht aufs Druckbett.`); if (q.hoch > bz) ok(false, '', `${q.name} ist mit ${de(q.hoch)} mm höher als der Druckraum (${de(bz)} mm).`); }
  if (Math.min(H.o.x, H.u.x) < S.birneD / 2 + 5) ok(false, '', `Birne mit Ø ${de(S.birneD)} mm stößt innen fast an die Rippen. Ring und ${hg ? 'Platte' : A.namen.untenKurz} größer machen.`);
  if (of.ri * 2 < S.birneD + 6) ok(false, '', `Ringöffnung unter ${S.birneD + 6} mm: Eine Birne mit Ø ${S.birneD} lässt sich nicht mehr wechseln.`);
  if (H.o.v - H.u.b < 30) ok(false, '', 'Ring oben und unten liegen zu nah beieinander.');
  if (A.fuss) ok(kipp >= 15, `Kippt überschlägig erst ab ${de(kipp)}° Neigung.`, `Kopflastig: kippt überschlägig schon ab ${de(kipp)}° Neigung.`);
  const vb = G.verbindung(S); if (vb === 'stift') { L.push([1, `Stifte: ${stiftText()}.`]); if (S.dicke < 4) ok(false, '', `Für Stifte die Rippe mindestens 4 mm dick machen.${S.dicke < 2.9 ? ' So dünn bekommt sie keine Löcher.' : ''}`); }
  const sr = vb === 'm3';
  if (sr) { L.push([1, `Schrauben: ${S.anzahl} × M3 × ${G.schraube(H.o)} oben, ${S.anzahl} × M3 × ${G.schraube(H.u)} unten.`]); if (S.dicke < 6) ok(false, '', `Für M3-Schrauben die Rippe mindestens 6 mm dick machen.${S.dicke < 4.2 ? ' So dünn bekommt sie keine Löcher.' : ''}`); }
  const lo = teile.typ === S.typ && teile.loch;
  if (lo) {
    const was = A.namen.deck;
    if (lo.zerfallen) ok(false, '', `${was}: Löcher trennen die Platte in mehrere Teile.`);
    else {
      if (S.lForm !== 'keine' && lo.platz < 1.5) ok(false, '', `${was}: kein Platz für Löcher. Randabstände, Reihen oder Stege verringern.`);
      if (lo.eng) ok(false, '', `${was}: Stege zu breit, für die Löcher bleibt kein Platz. Weniger Löcher oder schmalere Stege nehmen.`);
      if (lo.duenn) ok(false, '', `${was}: Stege unter 2,4 mm. Weniger oder schmalere Löcher nehmen.`);
      if (lo.offen < 300) ok(false, '', `${was}: nur ${de(lo.offen / 100, 1)} cm² Lüftung. Wärme staut sich an der Fassung, mindestens 3 cm² vorsehen.`);
      else L.push([1, `Lüftung: ${lo.zahl} Löcher, ${de(lo.offen / 100, 1)} cm².${lo.beschnitten ? ` ${lo.beschnitten} davon an Rand oder Rippenschlitzen gekürzt.` : ''}${lo.rippensteg ? ` Steg an den Rippen in der äußeren Reihe ${de(lo.rippensteg, 1)} mm, damit Schlitz und Schraube Platz haben.` : ''}`]);

    }
  }
  A.pruefung?.(S, { ok, info: t => L.push([1, t]), fehler: t => L.push([0, t]), de, schirm: n * gR + gK + gF + g.PETG, gewicht, hoehe: z1 - z0, kipp, loch: lo, bett });
  if (X.waende < 4 || fuellung('rippe') < 60) ok(false, '', `Stabilität ist mit 4 Wänden und 60 % Füllung gerechnet. Eingestellt sind ${X.waende} Wände und ${fuellung('rippe')} %.`);
  const st = erg.stab; $('stark').hidden = !st || (st.faktor >= 2 && st.weg <= 3);
  if (st === undefined) L.push([1, 'Stabilität wird gerechnet …']);
  else if (!st) L.push([0, 'Stabilität lässt sich für diese Form nicht rechnen.']);
  else {
    const wo = { biegung: 'Biegung im Rahmen', knick: 'seitliches Ausknicken', halter: 'Steckschlitz' }[st.art];
    ok(st.faktor >= 2, `Stabilität geschätzt ausreichend: Faktor ${de(st.faktor, 1)} (Ziel 2), schwächster Punkt ${wo}.`, `Zu schwach: Faktor ${de(Math.floor(st.faktor * 10) / 10, 1)} statt 2, schwächster Punkt ${wo}.`);
    ok(st.weg <= 3, `Verformung auf Dauer ca. ${de(st.weg, 1)} mm.`, `Verformt sich auf Dauer ca. ${de(st.weg, 1)} mm (Ziel höchstens 3).`);
  }
  $('pruefung').replaceChildren(...L.sort((a, b) => a[0] - b[0]).map(([g, t]) => { const l = document.createElement('li'); l.textContent = t; if (!g) l.className = 'nein'; return l; }));
  pruefe.schlecht = L.filter(q => !q[0]).length; const k = $('k-pruef'); k.textContent = pruefe.schlecht ? `${pruefe.schlecht} ${pruefe.schlecht === 1 ? 'Punkt' : 'Punkte'} offen` : st === undefined ? 'rechnet …' : 'alles in Ordnung'; k.className = pruefe.schlecht ? 'rot' : '';
}

// ---------- Export ----------
let dl = null; const speicher = window.claude?.use?.('downloads').then(d => dl = d, () => null);
const J = () => JSON.stringify(JSON.parse(inhalt(S)), null, 1), selbst = p => p;
const fuellung = q => { const id = q.id || q; return S.ex.fuell[id] ?? (id === 'rippe' ? 60 : id === 'ring' ? 40 : id === 'probe' ? 60 : parseInt(q.fuellung) || 25); };
function exTeile() {
  const l = [{ id: 'rippe', name: 'Rippe', datei: 'Rippe', mat: 'PLA', mesh: erg.mesh, f: selbst, zahl: S.anzahl, polys: erg.polys, lage: 'flach' }, { id: 'ring', name: 'Kronenring', datei: 'Kronenring', mat: 'PLA', mesh: teile.ring, f: selbst, zahl: 1, lage: 'flach' }, ...teile.liste.map(q => ({ ...q, f: q.druck || selbst, zahl: 1, lage: (q.fuellung.split(',')[1] || 'flach').trim() }))];
  return l.map(q => ({ ...q, farbe: S[TEILFARBE[q.id]], fuell: fuellung(q), g: gramm(q.mesh, q.mat, S.ex.waende, fuellung(q)) }));
}
const exName = () => dateiname(S.ex.name) || dateiname(S.pname || '') || 'Fadenlampe';
function exBauen() {                                          // [[Dateiname, Inhalt], ...] nach den Einstellungen der Maske
  const X = S.ex, V = '_V' + S.stand, alle = exTeile(), mit = alle.filter(q => !X.aus[q.id]), bett = bettMass(S), aus = [], hinweis = [];
  const k = mat => 1 + X['schrumpf' + mat] / 100, skal = q => { const z = k(q.mat), f = q.f; return z === 1 ? q : { ...q, f: p => f(p).map(x => x * z), polys: q.polys?.map(p => p.map(x => [x[0] * z, x[1] * z])) }; };
  const l = mit.map(skal); if (X.probe) l.push({ id: 'probe', name: 'Passprobe', datei: 'Passprobe', mat: 'PLA', mesh: G.passprobe(S), f: p => p.map(x => x * k('PLA')), zahl: 1 });
  if (X.anordnung === 'platten') {
    const P = platten(l.map(q => ({ ...q, name: q.datei })), bett, X.abstand), n = new Map();
    for (const p of P) { if (p.zuGross) hinweis.push(`${p.name} passt nicht auf das Druckbett.`); const key = p.name + p.mat; n.set(key, [p, (n.get(key)?.[1] || 0) + 1]); }        // gleiche Platten nur einmal schreiben
    let i = 0; for (const [p, mal] of n.values()) { const nm = `Platte_${++i}_${p.name}_${p.mat}${mal > 1 ? `_${mal}mal-drucken` : ''}${V}`; aus.push(X.format === 'stl' ? [nm + '.stl', G.stl(plattenNetz(p), nm)] : [nm + '.3mf', dreimf(nm, p.objekte)]); }
  } else for (const q of l) { const nm = `${q.datei}${q.zahl > 1 ? `_${q.zahl}x` : ''}${V}`; aus.push(X.format === 'stl' ? [nm + '.stl', G.stl(q.mesh, nm, q.f)] : [nm + '.3mf', dreimf(nm, platten([{ ...q, polys: null }], bett, X.abstand)[0].objekte)]); }
  if (X.plan && planDa()) aus.push([`Zeichnung${V}.svg`, zeichnung(S, planDaten())]); if (X.dxf) aus.push([`Rippe${V}.dxf`, G.dxf(erg.polys, erg.nummern?.oben)]); if (X.json) aus.push([`${exName()}_Projekt${V}.json`, J()]); if (X.csv) aus.push([`Stueckliste${V}.csv`, '\ufeff' + stueckliste(alle)]); if (X.txt) aus.push([`Hinweise${V}.txt`, '\ufeff' + hinweise(alle)]);
  return { aus, hinweis };
}
// ---------- Technische Zeichnung ----------
const plan_ = { t: 0, tb: 0, bild: '', bildSig: '', box: null }; let raumBild = null;
function planDaten() {
  const A = G.art(S), K = erg.K, X = S.ex, l = exTeile(), g = l.reduce((a, q) => a + q.g * q.zahl, 0), e = l.reduce((a, q) => a + q.g * q.zahl * X['preis' + q.mat] / 1000, 0), st = erg.stab;
  return { erg, teile, name: S.pname || '', stand: S.stand, datum: new Date().toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit' }), bild: plan_.bild, zahlen: [['Rippen', `${S.anzahl} × ${de(S.dicke, 1)} mm`], ['Rahmenbreite', `${de(S.band, 1)} mm`], ['Rillen gesamt', de(S.anzahl * K.n)], ['Rillentiefe', `${de(S.rTief, 1)} mm`], ['Faden', `${de(Math.ceil(K.laenge))} m, Ø ${de(S.kordel, 1)}`], ['Wolle', garnName(S).slice(0, 24)], ['Sicherung', VERB.find(v => v[0] === G.verbindung(S))[1].replace(' aus Filament', '')], A.haengt ? ['Ring unten', `Ø ${de(S.uD)} mm`] : ['Sockel', A.sockelwahl ? SOCKEL.find(x => x[0] === S.sArt)[1] : A.namen.unten], ['Birne', `${A.birne.name}, Ø ${de(S.birneD)} × ${de(S.birneL)}`], ['Loch für Fassung', `Ø ${de(S.fassung, 1)} mm`], ['Farbe Rippen', farbname(S.fRippe)], ['Farbe ' + A.namen.untenKurz, farbname(A.haengt ? S.fRing : S.fDeck)], ['Druck', `${de(g)} g, ${de(e, 2)} €`], ['Stabilität', st ? `Faktor ${de(Math.floor(st.faktor * 10) / 10, 1)}` : '–']] };
}
const planDa = () => erg && teile.ring && teile.typ === S.typ && sch() === umfeld;
function planBald() { clearTimeout(plan_.t); plan_.t = setTimeout(planZeichnen, 420); }
function planZeichnen(ohneBild) {
  if (!planDa()) return; const el = $('plan'); if (!el.clientWidth) return;
  try { el.innerHTML = zeichnung(S, planDaten()); } catch (e) { console.error(e); el.textContent = 'Zeichnung für diese Form nicht möglich.'; return; }
  const v = el.firstChild; v.removeAttribute('width'); v.removeAttribute('height'); v.setAttribute('role', 'img'); v.setAttribute('aria-label', 'Technische Zeichnung mit Schnitt, Draufsicht und Einzelheiten'); planBlick();
  if (!ohneBild) { clearTimeout(plan_.tb); plan_.tb = setTimeout(() => { const sig = umfeld + JSON.stringify([S.punkte, S.kerben, S.kordel, S.rTief, S.muster, S.versatz, S.rForm, S.breite, S.rahmen, S.gAn, S.birneD, S.birneL]); if (!raumBild || sig === plan_.bildSig || W.spielt) return; const b = raumBild(620, 720); if (b) { plan_.bild = b; plan_.bildSig = sig; planZeichnen(true); } }, 500); }
}
const planBlick = () => { const v = $('plan').firstChild; if (v?.setAttribute) v.setAttribute('viewBox', (plan_.box || [0, 0, 420, 297]).join(' ')); };
{
  const el = $('plan'), mass = () => { const b = plan_.box || [0, 0, 420, 297], r = el.getBoundingClientRect(), m = Math.max(b[2] / r.width, b[3] / r.height); return { b, r, m, x: b[0] + b[2] / 2 - r.width * m / 2, y: b[1] + b[3] / 2 - r.height * m / 2 }; }, finger = new Map(); let weite = 0;
  const zoom = (f, cx, cy) => { const { b, r, m, x, y } = mass(), w = Math.min(560, Math.max(30, b[2] * f)), q = w / b[2], px = x + (cx - r.left) * m, py = y + (cy - r.top) * m; plan_.box = [px - (px - b[0]) * q, py - (py - b[1]) * q, w, b[3] * q]; planBlick(); };
  el.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode ? 33 : 1))) * .0016), e.clientX, e.clientY); }, { passive: false });
  const abst = () => { const [a, b] = [...finger.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); };
  el.onpointerdown = e => { if (e.button) return; e.preventDefault(); el.setPointerCapture(e.pointerId); finger.set(e.pointerId, [e.clientX, e.clientY]); el.classList.add('zieht'); if (finger.size === 2) weite = abst(); };
  el.onpointermove = e => { const a = finger.get(e.pointerId); if (!a) return; finger.set(e.pointerId, [e.clientX, e.clientY]); if (finger.size === 2) { const d = abst(), [p, q] = [...finger.values()]; zoom(weite / d, (p[0] + q[0]) / 2, (p[1] + q[1]) / 2); weite = d; return; } const { b, m } = mass(); plan_.box = [b[0] - (e.clientX - a[0]) * m, b[1] - (e.clientY - a[1]) * m, b[2], b[3]]; planBlick(); };
  el.onpointerup = el.onpointercancel = e => { finger.delete(e.pointerId); if (!finger.size) el.classList.remove('zieht'); };
  el.ondblclick = $('plan-ganz').onclick = () => { plan_.box = null; planBlick(); };
  $('plan-gross').onclick = () => { const a = $('editor').classList.toggle('plan-gross'); $('plan-gross').setAttribute('aria-pressed', a); if (!a) box.fest = false; };
  $('plan-svg').onclick = async () => { await aktuell(); if (planDa()) await ablegen(`${exName()}_Zeichnung_V${S.stand}.svg`, zeichnung(S, planDaten()), $('plan-meld')); setTimeout(() => { $('plan-meld').textContent = ''; }, 5000); };
  new ResizeObserver(() => { if (el.clientWidth && !el.firstChild) planBald(); }).observe(el);
}
// ---------- Statik: verformte Rippe mit Farben ----------
const Q = { an: false, zeit: 'kurz', art: 'spannung', x: 2 }; let raumStatik = null;
const statikFall = () => { const x = erg?.stab?.statik; return x?.[Q.zeit]?.u ? [x, x[Q.zeit]] : null; };
const statikMax = (x, f) => Q.art === 'spannung' ? Math.max(f.max, Q.zeit === 'lang' ? DAUERFEST : 1) : Q.art === 'weg' ? Math.max(.5, f.weg) : 1;
// Wert 0..1 je Knoten, damit Bild und 3D dieselben Farben zeigen
function statikKnoten(x, f) {
  const m = statikMax(x, f), v = new Float32Array(x.ort.length); if (Q.art === 'weg') { for (let k = 0; k < v.length; k++) v[k] = Math.hypot(f.u[2 * k], f.u[2 * k + 1]) / m; return v; }
  if (Q.art === 'kipp') { if (f.kipp) for (let k = 0; k < v.length; k++) v[k] = Math.abs(f.kipp[k]); return v; }
  const n = new Float32Array(v.length); x.ek.forEach((e, z) => { const g = x.zellen[z][2]; for (const k of e) { v[k] += f.vm[z] * g; n[k] += g; } }); for (let k = 0; k < v.length; k++) v[k] = v[k] / (n[k] || 1) / m; return v;
}
const kippMass = f => f.knick > 1.05 ? Math.min(20, 1 / (f.knick - 1)) : null;      // seitliche Auslenkung bei 1 mm Anfangsfehler
function statikZeigen() {
  $('k-statik').textContent = !erg?.stab ? (erg?.stab === undefined ? 'rechnet …' : '–') : `Faktor ${de(Math.floor(erg.stab.faktor * 10) / 10, 1)}`; $('k-statik').className = erg?.stab && erg.stab.faktor < 2 ? 'rot' : '';
  for (const b of $('q-zeit').children) b.setAttribute('aria-pressed', b.dataset.q === Q.zeit); $('q-art').value = Q.art; $('q-x').value = Q.x; for (const i of ['statik', 'q-3d']) $(i).setAttribute('aria-pressed', Q.an);
  const q = statikFall(); raumStatik?.(); if (!q) { $('q-bild').innerHTML = ''; $('q-skala').hidden = true; $('q-werte').innerHTML = ''; $('q-rat').innerHTML = `<li>${erg?.stab === undefined ? 'Wird gerechnet …' : 'Für diese Form nicht rechenbar.'}</li>`; return; }
  const [x, f] = q, K = erg.K, w = statikKnoten(x, f), m = statikMax(x, f), ue = Q.x, hg = G.haengt(S), dz = hg ? -f.ring : 0, P = k => [x.ort[k][0] + ue * f.u[2 * k], x.ort[k][1] + ue * (f.u[2 * k + 1] + dz)], rgb = a => `rgb(${farbton(a).map(Math.round).join(',')})`, pk = p => p[0].toFixed(1) + ' ' + (-p[1]).toFixed(1);
  // Bild: unverformter Umriss gestrichelt, verformte Zellen eingefärbt
  const v = verschiebung(x, f.u), rand = erg.trag.map(p => 'M' + p.map(a => pk(a)).join('L') + 'Z').join(''), neu = erg.trag.map(p => 'M' + p.map(a => { const [dx, dy] = v(...a); return pk([a[0] + ue * dx, a[1] + ue * (dy + dz)]); }).join('L') + 'Z').join('');
  let bk = 0, bw = 0; x.ort.forEach((_, k) => { const d = Math.hypot(f.u[2 * k], f.u[2 * k + 1] + dz); if (d > bw) { bw = d; bk = k; } });
  const alle = [...x.ort.map((_, k) => P(k)), ...x.ort], x0 = Math.min(...alle.map(p => p[0])) - 26, x1 = Math.max(...alle.map(p => p[0])) + 30, y0 = Math.min(...alle.map(p => p[1])) - 10, y1 = Math.max(...alle.map(p => p[1])) + 14, fs = (y1 - y0) / 20, a = x.ort[bk], b = P(bk), st = 'vector-effect="non-scaling-stroke"';
  const zelle = x.ek.map(e => `<path d="M${e.map(k => pk(P(k))).join('L')}Z" fill="${rgb(e.reduce((s, k) => s + w[k], 0) / 4)}"/>`).join(''), wo = Q.art === 'kipp' ? null : f.wo && v(...f.wo), hot = wo && [f.wo[0] + ue * wo[0], f.wo[1] + ue * (wo[1] + dz)];
  $('q-bild').innerHTML = `<svg viewBox="${x0} ${-y1} ${x1 - x0} ${y1 - y0}" role="img" aria-label="Verformte Rippe, ${Q.art === 'spannung' ? 'Spannung' : Q.art === 'weg' ? 'Verschiebung' : 'seitliches Kippen'} als Farbe"><clipPath id="q-k"><path d="${neu}" clip-rule="evenodd"/></clipPath><g clip-path="url(#q-k)" shape-rendering="crispEdges">${zelle}</g><path d="${neu}" fill="none" stroke="#2a1a10" stroke-width="1" ${st}/><path d="${rand}" fill="none" stroke="#2a1a10" stroke-width="1" stroke-dasharray="4 3" opacity=".6" ${st}/><path d="M${pk(a)}L${pk(b)}" stroke="var(--akz)" stroke-width="2.5" ${st}/><circle cx="${b[0]}" cy="${-b[1]}" r="${fs * .28}" fill="var(--akz)"/><text x="${b[0] + (b[0] > (x0 + x1) / 2 ? -fs * .6 : fs * .6)}" y="${-b[1] - fs * .6}" font-size="${fs}" font-weight="600" fill="var(--akz)" stroke="#fff" stroke-width="${fs * .22}" paint-order="stroke" stroke-linejoin="round" text-anchor="${b[0] > (x0 + x1) / 2 ? 'end' : 'start'}">${de(bw, 1)} mm</text>${hot ? `<circle cx="${hot[0]}" cy="${-hot[1]}" r="${fs * .75}" fill="none" stroke="var(--rot)" stroke-width="2.5" ${st}/>` : ''}</svg>`;
  $('q-skala').hidden = false; const gr = Q.zeit === 'lang'; $('q-skala').innerHTML = Q.art === 'kipp' ? `<span>fest</span><i></i><span>kippt am meisten</span><em>${f.kipp ? 'So weicht die Rippe seitlich aus. Die Größe im 3D ist beispielhaft.' : 'Kippt auch bei zwölffachem Zug nicht.'}</em>` : Q.art === 'weg' ? `<span>0</span><i></i><span>${de(m, 1)} mm</span><em>Gestrichelt: unverformt. Blauer Punkt: größte Verschiebung.</em>` : `<span>0</span><i></i><span>${de(m, 1)} N/mm²</span><em>Roter Kreis: höchste Spannung.${gr ? ` Auf Dauer sollen es höchstens ${de(DAUERFEST, 1)} sein.` : ''}</em>`;
  const un = messwert(x, 'unten', f), ob = messwert(x, 'oben', f), ho = messwert(x, 'hoehe', f), grad = f.dreh.map(r => Math.abs(r) * 180 / Math.PI), T = f.T.map(t => t * 102), km = kippMass(f), mm = t => `${de(Math.max(0, t), 1)} mm`;
  $('q-werte').innerHTML = [['Größte Verschiebung', mm(bw)], ['Unten nach innen', mm(un)], ['Oben nach innen', mm(ob)], [ho < 0 ? 'Schirm wird höher' : 'Schirm wird niedriger', mm(Math.abs(ho))], ['Höchste Spannung', `${de(f.max, 1)} N/mm²`], ['Kippt im Schlitz unten / oben', `${de(grad[0], 1)}° / ${de(grad[1], 1)}°`], ['Fadenzug danach', `${de(Math.max(0, Math.min(...T)))} bis ${de(Math.max(...T))} g`], ['Sicherheit gegen seitliches Kippen', f.knick >= 12 ? 'über 12' : de(f.knick, 1)], ['Seitlich erwartet', km == null ? 'kippt weg' : `ca. ${de(km, 1)} mm`]].map(r => `<dt>${r[0]}</dt><dd>${r[1]}</dd>`).join('');
  const L = [], z = Q.zeit === 'lang' ? 'auf Dauer' : 'schon beim Wickeln'; if (f.instabil) L.push([0, `Die Rippe wird ${z} instabil und klappt in der Ebene ein.`]);
  if (f.knick < 1) L.push([0, `Die Rippe kippt ${z} seitlich weg. Am besten hilft mehr Rippendicke.`]); else if (f.knick < 2) L.push([0, `Wenig Reserve gegen seitliches Kippen ${z}. Mehr Rippendicke hilft am meisten.`]);
  if (Q.zeit === 'lang' && f.max > DAUERFEST) L.push([0, 'Spannung über dem Dauerwert: Die Rippe kriecht an der rot markierten Stelle weiter. Rahmen breiter machen.']); if (Math.max(...grad) * Math.PI / 180 > .98 * S.spiel / S.steck && ['steck', 'stift'].includes(G.verbindung(S))) L.push([1, `Das Spiel im Schlitz ist ausgenutzt und macht einen Teil der Verbiegung aus. Mehr Stecktiefe, weniger Spiel oder Klemmnoppen helfen.`]);
  if (!L.length) L.push([1, `Keine instabile Stelle ${z}.`]); $('q-rat').innerHTML = L.map(r => `<li class="${r[0] ? '' : 'nein'}">${r[1]}</li>`).join('');
}
{
  const neu = () => { try { localStorage.setItem('rippen-statik', JSON.stringify({ zeit: Q.zeit, art: Q.art, x: Q.x })); } catch {} statikZeigen(); }; try { const o = JSON.parse(localStorage.getItem('rippen-statik')); if (['kurz', 'lang'].includes(o?.zeit)) Q.zeit = o.zeit; if (['spannung', 'weg', 'kipp'].includes(o?.art)) Q.art = o.art; if ([1, 2, 5, 10].includes(o?.x)) Q.x = o.x; } catch {}
  for (const b of $('q-zeit').children) b.onclick = () => { Q.zeit = b.dataset.q; neu(); }; $('q-art').onchange = e => { Q.art = e.target.value; neu(); }; $('q-x').onchange = e => { Q.x = +e.target.value; neu(); };
  $('statik').onclick = $('q-3d').onclick = () => { Q.an = !Q.an; if (Q.an && W.an) $('binden').click(); if (Q.an) $('rub-statik').open = true; statikZeigen(); };
  $('q-los').onclick = async () => {
    const mm = $('q-mm').valueAsNumber, was = $('q-was').value, m = $('q-meld'), b = $('q-los'); if (!(mm > 0)) { m.textContent = 'Bitte ein Maß in mm eintragen.'; return; } b.disabled = true; m.textContent = 'Rechnet, dauert ein paar Sekunden …'; await aktuell(); const e = erg, r = await festigkeit(S, e, { messen: was, mm }).catch(x => (console.error(x), null)); b.disabled = false; if (e !== erg) { m.textContent = ''; return; }
    if (!r?.zug) { m.textContent = r ? `So viel ergibt die Rechnung auch mit 800 g Zug nicht (höchstens ${de(r.hoechstens, 1)} mm). Prüfe, ob Form, Dicke, Breite und Muster zu deiner Lampe passen.` : 'Ließ sich nicht rechnen.'; return; }
    S.zug = Math.min(800, Math.max(20, r.zug)); zeigeWerte(); neuRechnen(); merken(); m.textContent = `Passt zu etwa ${S.zug} g Zug je Faden. Der Wert ist übernommen, alles ist neu gerechnet.`;
  };
}
function neuRechnen() { neu(); }
const haelt = s => s.rForm !== 'einfach' && s.zwick >= 10;
const stiftText = () => { const { o, u } = G.halter(S); return `${S.anzahl} × ${G.stift(S, o)} mm oben, ${S.anzahl} × ${G.stift(S, u)} mm unten, aus Filament 1,75 mm`; };
const schraubenListe = () => G.verbindung(S) === 'stift' ? [[`Filament 1,75 mm, Länge ${G.stift(S, G.halter(S).o)} mm (oben)`, S.anzahl], [`Filament 1,75 mm, Länge ${G.stift(S, G.halter(S).u)} mm (unten)`, S.anzahl]] : G.verbindung(S) === 'm3' ? [[`Schraube M3 x ${G.schraube(G.halter(S).o)} (oben)`, S.anzahl], [`Schraube M3 x ${G.schraube(G.halter(S).u)} (unten)`, S.anzahl]] : [];
function stueckliste(l) {
  const A = G.art(S), X = S.ex, z = x => String(x).replace('.', ','), r = [['Teil', 'Anzahl', 'Material', 'Farbe', 'Füllung %', 'Gewicht gesamt g', 'Kosten ca. €']]; let sg = 0, se = 0;
  for (const q of l) { const g = q.g * q.zahl, e = g * X['preis' + q.mat] / 1000; sg += g; se += e; r.push([q.name, q.zahl, q.mat, TEILFARBE[q.id] ? farbname(S[TEILFARBE[q.id]]) : '', q.fuell, z(g.toFixed(0)), z(e.toFixed(2))]); } r.push(['Summe Druck', '', '', '', '', z(sg.toFixed(0)), z(se.toFixed(2))], []);
  r.push(['Zukauf', 'Menge'], [`${garnName(S)}, 100 % Wolle, ${garnWahl(S).url}`, `${Math.ceil(erg.K.laenge)} m (${Math.ceil(erg.K.laenge / LAUF)} Knäuel à ${LAUF} m)`], [`LED ${A.birne.name}, max. ${A.birne.watt} W, Ø ${S.birneD} x ${S.birneL} mm`, 1], [`Fassung ${A.birne.name}, Kunststoff, Gewinde für ${z(S.fassung)} mm Loch`, 1], ...schraubenListe(), ...(A.werte?.(S, de) || [])); return r.map(x => x.map(y => /[;"]/.test(y) ? `"${String(y).replace(/"/g, '""')}"` : y).join(';')).join('\r\n') + '\r\n';
}
function hinweise(l) {
  const A = G.art(S), X = S.ex, sr = G.verbindung(S) === 'm3', schr = ['PLA', 'PETG'].filter(m => X['schrumpf' + m]).map(m => `${m} ${de(X['schrumpf' + m], 2)} %`).join(', ');
  return `${A.name}${S.pname ? ` „${S.pname}“` : ''}, Stand V${S.stand}\r\n\r\n${l.map(q => `${q.name}: ${q.zahl} x, ${q.mat}, ${X.waende} Wände, ${q.fuell} % Füllung, ${q.lage}, ca. ${de(q.g * q.zahl)} g\r\n`).join('')}Schichthöhe ${de(X.schicht, 2)} mm. Keine Stützen vorgesehen.\r\n${S.gRing ? 'Platte, Ring und Sockel tragen Rippennummern. Alle Teile so zusammenstecken, dass gleiche Nummern übereinander stehen. Rippe 1 ist der Start der Wicklung.\r\n' : ''}${S.gAn && erg.nummern?.zahl ? `Rillennummern sind in die Rippe graviert (${S.gSeite === 'beide' ? 'beide Seiten' : 'Oberseite'}, ${de(S.gT, 1)} mm tief). Mit Wandstift auslegen macht sie besser lesbar.\r\n` : ''}${schr ? `Schrumpfausgleich ist in den Druckdaten schon enthalten: ${schr}. Im Slicer nicht noch einmal einstellen.\r\n` : ''}${X.probe ? 'Passprobe zuerst drucken: 1 bis 5 Kerben am Rand stehen für 0,2 bis 0,6 mm Spiel. Den Wert, der sich gut stecken lässt, im Generator unter „Spiel in Schlitzen“ eintragen.\r\n' : ''}${sr ? `Schrauben je Rippe: oben M3 x ${G.schraube(G.halter(S).o)}, unten M3 x ${G.schraube(G.halter(S).u)}, zusammen ${2 * S.anzahl} Stück. Von Hand eindrehen, nicht überziehen. Erst schrauben, dann wickeln.\r\n` : ''}${G.verbindung(S) === 'stift' ? `Stifte: ${stiftText()}. Löcher bei Bedarf mit 2 mm nachbohren, Stift einschieben und mit einem Tropfen Kleber sichern. Erst sichern, dann wickeln.\r\n` : ''}${G.verbindung(S) === 'klemm' ? 'Klemmnoppen: Rippe gerade auf die Platte drücken. Geht es zu schwer, die Noppen im Schlitz mit der Feile abnehmen.\r\n' : ''}\r\nWolle: ${garnName(S)}, 100 % Wolle, ca. ${de(erg.K.laenge)} m, ${erg.K.n} Rillen je Rippe\r\nMuster: ${$('muster').selectedOptions[0].text}\r\n${G.wickelfolge(S, erg.K).kordeln > 1 ? 'Wickeln mit zwei Kordeln: A startet an Rippe 1 oben, B an Rippe 1 unten, rundenweise abwechselnd zur Mitte.' : 'Wickeln mit einer Kordel, Start an Rippe 1 in der obersten Rille.'} Schritt für Schritt in der Wickelhilfe des Generators.\r\nNur straff wickeln, höchstens ${S.zug} g Zug je Faden.\r\n\r\nNur LED, max. ${A.birne.watt} W, Birne Ø ${S.birneD} x ${S.birneL} mm. ${A.hinweise(S)}\r\nVor dem Betrieb von einer Elektrofachkraft ansehen lassen.\r\n\r\nPrüfung im Generator:\r\n${[...$('pruefung').children].map(l => '- ' + l.textContent).join('\r\n')}\r\n`;
}
// Maske
const XK = { format: 'x-format', anordnung: 'x-anordnung' };
function exZeigen() {
  const X = S.ex, l = exTeile(); let g = 0, e = 0;
  $('x-teile').replaceChildren(...l.map(q => {
    const tr = document.createElement('tr'), an = !X.aus[q.id], m = q.g * q.zahl, p = m * X['preis' + q.mat] / 1000; if (an) { g += m; e += p; } else tr.className = 'aus';
    tr.innerHTML = `<td><label><input type="checkbox" ${an ? 'checked' : ''}> ${q.zahl > 1 ? q.zahl + ' × ' : ''}${q.name}</label></td><td>${q.mat}</td><td><input type="number" min="5" max="100" step="5" value="${q.fuell}" aria-label="Füllung ${q.name} in Prozent"></td><td>${de(m)} g</td><td>${de(p, 2)} €</td>`;
    const [c, f] = tr.querySelectorAll('input'); c.onchange = () => { if (c.checked) delete X.aus[q.id]; else X.aus[q.id] = true; exNeu(); }; f.onchange = () => { if (Number.isFinite(f.valueAsNumber)) X.fuell[q.id] = Math.min(100, Math.max(5, Math.round(f.valueAsNumber))); exNeu(); }; return tr;
  }));
  $('x-summe').textContent = `${de(g)} g, ca. ${de(e, 2)} €`;
  for (const k in XK) $(XK[k]).value = X[k]; for (const k in EXGRENZEN) $('x-' + k).value = X[k]; for (const k of ['probe', 'dxf', 'plan', 'json', 'txt', 'csv']) $('x-' + k).checked = X[k]; $('x-name').value = X.name; $('x-name').placeholder = exName(); $('z-x-abstand').hidden = X.anordnung !== 'platten';
  $('k-x-teile').textContent = `${l.filter(q => !X.aus[q.id]).length} von ${l.length}`; $('k-x-format').textContent = `${X.format.toUpperCase()}, ${X.anordnung === 'platten' ? 'fertige Platten' : 'Einzelteile'}`; $('k-x-druck').textContent = `${X.waende} Wände, ${de(X.schicht, 2)} mm`; $('k-x-genau').textContent = X.schrumpfPLA || X.schrumpfPETG || X.probe ? [X.schrumpfPLA ? `PLA +${de(X.schrumpfPLA, 2)} %` : '', X.schrumpfPETG ? `PETG +${de(X.schrumpfPETG, 2)} %` : '', X.probe ? 'mit Passprobe' : ''].filter(Boolean).join(', ') : 'ohne Ausgleich'; $('k-x-mehr').textContent = ['plan', 'dxf', 'csv', 'txt', 'json'].filter(k => X[k]).map(k => k === 'plan' ? 'SVG' : k.toUpperCase()).join(', ') || 'keine';
  const offen = l.filter(q => X.aus[q.id] === undefined).length || X.probe || X.dxf || X.plan || X.json || X.txt || X.csv; $('x-los').disabled = !offen; $('ex-warn').textContent = pruefe.schlecht ? `Achtung: ${pruefe.schlecht} ${pruefe.schlecht === 1 ? 'offener Punkt' : 'offene Punkte'} in der Prüfung.` : ''; $('meldung').textContent = `Dieser Export wird V${S.stand}.`;
}
function exNeu() { pruefe(); merken(); exZeigen(); }
for (const k in XK) $(XK[k]).onchange = e => { S.ex[k] = e.target.value; exNeu(); };
for (const k in EXGRENZEN) $('x-' + k).onchange = e => { const x = e.target.valueAsNumber, [a, b] = EXGRENZEN[k]; if (Number.isFinite(x)) S.ex[k] = Math.min(b, Math.max(a, k === 'waende' ? Math.round(x) : x)); exNeu(); };
for (const k of ['probe', 'dxf', 'plan', 'json', 'txt', 'csv']) $('x-' + k).onchange = e => { S.ex[k] = e.target.checked; exNeu(); };
$('x-name').onchange = e => { S.ex.name = dateiname(e.target.value).slice(0, 50); exNeu(); };
$('x-standard').onclick = () => { S.ex = structuredClone(EX); exNeu(); };
async function aktuell() { if (plan) { cancelAnimationFrame(plan); plan = 0; rechne(); } umfeldBauen(); if (erg.stab === undefined) { clearTimeout(rechne.s); await stabilRechnen(); } }
$('export').onclick = async () => { if (!erg) return; await aktuell(); exZeigen(); $('dlg').showModal(); };
$('zu').onclick = () => $('dlg').close();
async function ablegen(filename, data, m) {
  try {
    if (window.claude?.use && !dl) dl = await speicher;
    if (dl) await dl.save({ filename, data });
    else if (!window.claude?.use) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data])); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 9e3); }
    else { m.textContent = 'Speichern ist in dieser Ansicht nicht möglich. Seite im Browser öffnen.'; return false; }
    m.textContent = `${filename} gespeichert.`; return true;
  } catch (e) { m.textContent = e?.code === 'declined' ? 'Nicht gespeichert.' : e?.code === 'rate_limited' ? 'Bitte kurz warten und erneut versuchen.' : 'Speichern hat nicht geklappt. Seite im Browser öffnen und erneut versuchen.'; console.error(e); return false; }
}
$('x-los').onclick = async () => {
  const b = $('x-los'), m = $('meldung'); b.disabled = true; m.textContent = 'Druckdaten werden gebaut …'; await new Promise(f => setTimeout(f, 30));
  try {
    const { aus, hinweis } = exBauen(), einzeln = aus.length === 1 && /\.(stl|json)$/.test(aus[0][0]), [n, d] = einzeln ? aus[0] : [`${exName()}_V${S.stand}.zip`, G.zip(aus)];
    const fest = S.pid && !offenerStand();
    if (await ablegen(n, d, m)) { S.stand++; hist[hi] = JSON.stringify(S); try { localStorage.setItem('rippen-generator', hist[hi]); } catch {} projektTitel(); if (fest) sichern(S.pname); m.textContent += ` ${aus.length > 1 ? aus.length + ' Dateien. ' : ''}Der nächste Export wird V${S.stand}.`; }
    if (hinweis.length) m.textContent += ' ' + hinweis.join(' ');
  } catch (e) { console.error(e); m.textContent = 'Der Export ist fehlgeschlagen. Maße prüfen und erneut versuchen.'; } b.disabled = false;
};
$('laden').onclick = () => $('datei').click();
$('datei').onchange = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try {
    const o = JSON.parse(await f.text()); if (!o || !Array.isArray(o.punkte)) throw 0; delete o.pid; uebernimm(saeubern(o)); $('p-feld').value = f.name.replace(/\.json$/i, '').slice(0, 60); $('p-meld').textContent = 'Datei geladen. Zum Behalten unter einem Namen speichern.'; listeZeigen();
  } catch { $('p-meld').textContent = 'Das ist keine Projektdatei dieses Generators.'; } };

// ---------- Projekte speichern ----------
// Ablage im privaten Bereich des angemeldeten Kontos; ohne Zugriff darauf in diesem Browser
const P = { ort: null, liste: new Map(), dauer: false, frist: 0 };
const inhalt = s => { const { pid, pname, ...r } = s; return JSON.stringify(r); };
const lokal = () => { try { const o = JSON.parse(localStorage.getItem('rippen-projekte')); return o && typeof o === 'object' ? o : {}; } catch { return {}; } };
const lokalSchreiben = o => localStorage.setItem('rippen-projekte', JSON.stringify(o));
const eintrag = (id, d) => d && typeof d.daten === 'string' ? { id, name: String(d.name || 'Ohne Namen').slice(0, 60), daten: d.daten, zeit: +d.zeit || 0, wickel: typeof d.wickel === 'string' ? d.wickel : '' } : null;
function lokalLesen() { for (const [id, d] of Object.entries(lokal())) { const e = eintrag(id, d); if (e && !P.liste.has(id)) P.liste.set(id, { ...e, lokal: true }); } }
const ohneEx = j => inhalt({ ...saeubern(JSON.parse(j)), ex: 0 }), gleich = (a, b) => { try { return a === b || ohneEx(a) === ohneEx(b); } catch { return false; } };
const offenerStand = () => { const e = S.pid && P.liste.get(S.pid); return !e || !gleich(e.daten, inhalt(S)); };
function projektTitel() {
  const offen = offenerStand(); $('p-name').textContent = S.pid ? `${S.pname} V${S.stand}${!P.bereit ? '' : offen ? ' · nicht gespeichert' : ' · gespeichert'}` : '';
}
const datum = z => new Date(z).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
function listeZeigen() {
  projektTitel(); if (!$('pd').open) return; const ul = $('p-liste');
  ul.replaceChildren(...[...P.liste.values()].sort((a, b) => b.zeit - a.zeit).map(e => {
    let s; try { s = saeubern(JSON.parse(e.daten)); } catch { s = null; } const li = document.createElement('li'); if (e.id === S.pid) li.className = 'jetzt';
    const v = document.createElementNS(NS, 'svg'); v.setAttribute('viewBox', '-4 -4 96 108'); v.setAttribute('aria-hidden', 'true');
    if (s) { const q = s.punkte.map(p => [p[0] * s.breite / s.rahmen * 100, 100 - p[1] * 100, p[2]]); let k = G.kurve(q, s.zu); if (!s.zu) k = [[0, q[0][1]], ...k, [0, q.at(-1)[1]]]; const p = document.createElementNS(NS, 'path'); p.setAttribute('d', 'M' + k.map(x => x[0].toFixed(1) + ' ' + x[1].toFixed(1)).join('L') + 'Z'); v.append(p); }
    const t = document.createElement('div'), b = document.createElement('b'), m = document.createElement('small'); b.textContent = `${e.name} V${s?.stand ?? 1}`; m.textContent = `${s ? `${G.art(s).name}, ${s.anzahl} Rippen, ` : ''}${datum(e.zeit)}${e.lokal ? ', nur in diesem Browser' : ''}`; t.append(b, m);
    const auf = document.createElement('button'), weg = document.createElement('button'); auf.type = weg.type = 'button'; auf.textContent = 'Öffnen'; auf.setAttribute('aria-label', `${b.textContent} öffnen`); auf.disabled = !s; weg.textContent = 'Löschen'; weg.className = 'rot'; weg.setAttribute('aria-label', `${b.textContent} löschen`);
    auf.onclick = () => { s.pid = e.id; s.pname = e.name; try { if (e.wickel) localStorage.setItem('rippen-wickeln', e.wickel); else localStorage.removeItem('rippen-wickeln'); } catch {} W.sig = ''; uebernimm(s); $('pd').close(); };
    weg.onclick = async () => { if (weg.dataset.sicher) { weg.disabled = true; await loeschenProjekt(e); } else { weg.dataset.sicher = 1; weg.textContent = 'Wirklich?'; setTimeout(() => { delete weg.dataset.sicher; weg.textContent = 'Löschen'; }, 4000); } };
    li.append(v, t, auf, weg); return li;
  }));
  if (!P.liste.size) { const li = document.createElement('li'); li.style.display = 'block'; li.textContent = P.bereit ? 'Noch nichts gespeichert.' : 'Projekte werden geladen …'; ul.append(li); }
}
function uebernimm(s) { S = s; wahl = -1; box.fest = false; einpassen = true; werkzeug('punkte'); zeigeWerte(); neu(); merken(); projektTitel(); }
function stempeln(alt, id, name) {                             // Projektzuordnung auch im Rückgängig-Verlauf nachziehen
  S.pid = id; S.pname = name; hist = hist.map(j => { const o = JSON.parse(j); if (o.pid !== alt) return j; o.pid = id; o.pname = name; return JSON.stringify(o); });
  hist[hi] = JSON.stringify(S); try { localStorage.setItem('rippen-generator', hist[hi]); } catch {}
}
async function sichern(name, neuesProjekt) {
  if (P.dauer) return false; name = name.trim().slice(0, 60) || 'Ohne Namen'; const alt = S.pid; let id = alt;
  P.dauer = true; for (const i of ['p-ok', 'p-neu', 'p-sichern']) $(i).disabled = true;
  try {
    if (neuesProjekt || !id) id = crypto.randomUUID?.() || 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
    const stand = neuesProjekt ? S.stand + 1 : S.stand, d = { name, daten: inhalt({ ...S, stand }), zeit: Date.now(), wickel: '' }; try { d.wickel = localStorage.getItem('rippen-wickeln') || ''; } catch {}
    let nurHier = !P.ort; if (P.ort) try { await P.ort.doc(id).set(d); } catch (e) { console.error(e); if (e?.code === 'quota_exceeded') throw e; nurHier = true; }
    if (nurHier) lokalSchreiben({ ...lokal(), [id]: d });
    P.liste.set(id, { id, ...d, lokal: nurHier }); S.stand = stand; if (neuesProjekt) { S.pid = id; S.pname = name; merken(); } else stempeln(alt, id, name);
    $('p-feld').value = name; $('p-meld').textContent = `„${name} V${stand}“ gespeichert${nurHier ? ', nur in diesem Browser' : ''}.`; return true;
  } catch (e) { console.error(e); $('p-meld').textContent = 'Speichern hat nicht geklappt. Zur Sicherheit „Als Datei sichern“ nutzen.'; if (!$('pd').open) projekteAuf(true); return false; }
  finally { P.dauer = false; for (const i of ['p-ok', 'p-neu', 'p-sichern']) $(i).disabled = false; listeZeigen(); }
}
async function loeschenProjekt(e) {
  try { if (P.ort && !e.lokal) await P.ort.doc(e.id).delete(); const o = lokal(); if (o[e.id]) { delete o[e.id]; lokalSchreiben(o); } P.liste.delete(e.id); $('p-meld').textContent = `„${e.name}“ gelöscht.`; }
  catch (x) { console.error(x); $('p-meld').textContent = 'Löschen hat nicht geklappt. Bitte erneut versuchen.'; } listeZeigen();
}
function projekteAuf(meldungBehalten) { $('p-feld').value = S.pname || $('p-feld').value; if (!meldungBehalten) $('p-meld').textContent = ''; $('p-neu').hidden = !S.pid; $('pd').showModal(); listeZeigen(); }
$('p-auf').onclick = () => projekteAuf(); $('p-zu').onclick = () => $('pd').close();
$('p-sichern').onclick = async () => { if (S.pid) await sichern(S.pname); else { projekteAuf(); $('p-meld').textContent = 'Namen eingeben und speichern.'; $('p-feld').focus(); } };
$('p-form').onsubmit = async e => { e.preventDefault(); if (!$('p-feld').value.trim()) { $('p-meld').textContent = 'Bitte einen Namen eingeben.'; $('p-feld').focus(); return; } if (await sichern($('p-feld').value)) $('p-neu').hidden = false; };
$('p-neu').onclick = () => sichern($('p-feld').value || S.pname || '', true);
const neuesProjekt = assistent($('neu'), { projekte: () => projekteAuf(), fertig: async (s, name, zeichnen) => {
  if (offenerStand() && inhalt(saeubern(S)) !== inhalt(saeubern(null))) await sichern(`${S.pname || G.art(S).name} (nicht gespeicherter Stand)`.slice(0, 60), true);      // bisherige Arbeit nicht verlieren
  const n = saeubern(s); delete n.merk; hist = []; hi = -1; W.sig = ''; try { localStorage.removeItem('rippen-wickeln'); } catch {} uebernimm(n); if (zeichnen) werkzeug('frei'); else if (bereit) try { await aktuell(); } catch (e) { console.error(e); }
  await sichern(name); } });
$('p-leer').onclick = () => { $('pd').close(); neuesProjekt.auf(S); }; $('p-neuproj').onclick = () => neuesProjekt.auf(S);
$('p-datei').onclick = () => ablegen(`${exName()}_Projekt_V${S.stand}.json`, J(), $('p-meld'));
async function projekteLaden() {
  lokalLesen(); if (!window.claude?.use) { P.bereit = true; listeZeigen(); return; }
  P.frist = setTimeout(() => { P.bereit = true; if ($('pd').open && !P.liste.size) $('p-meld').textContent = 'Ablage im Konto gerade nicht erreichbar.'; listeZeigen(); }, 10000);
  const [db, user] = await Promise.all([window.claude.use('db').catch(() => null), window.claude.use('user').catch(() => null)]), id = db && await user?.id?.();
  if (!id) { clearTimeout(P.frist); P.bereit = true; listeZeigen(); return; }
  const ort = db.collection('data/users/' + id); let erst = true;
  ort.onSnapshot(q => {
    for (const [k, e] of P.liste) if (!e.lokal && !q.metadata.fromCache) P.liste.delete(k); for (const d of q.docs) { const e = eintrag(d.id, d.data()); if (e) P.liste.set(d.id, e); }
    if (!q.metadata.fromCache) { clearTimeout(P.frist); P.bereit = true; P.ort = ort; if (erst) { erst = false; umziehen(ort); } } listeZeigen();
  }, e => { console.error(e); clearTimeout(P.frist); P.ort = null; P.bereit = true; listeZeigen(); });
}
async function umziehen(ort) {                                 // früher nur im Browser Gespeichertes ins Konto übernehmen
  for (const [id, d] of Object.entries(lokal())) { const e = eintrag(id, d); if (!e) continue; try { const da = await ort.doc(id).get(); if (!da.exists || (+da.data().zeit || 0) < e.zeit) await ort.doc(id).set({ name: e.name, daten: e.daten, zeit: e.zeit, wickel: e.wickel }); const o = lokal(); delete o[id]; lokalSchreiben(o); const x = P.liste.get(id); if (x) x.lokal = false; } catch (x) { console.error(x); return; } } listeZeigen();
}

// ---------- Wickelhilfe ----------
const W = { an: false, pos: 0, folge: null, spielt: 0, sig: '', zeige: null, wahl: null, spur: [] };       // pos = fertige Fadenstücke, beim Abspielen mit Bruchteil
const wsig = () => [S.anzahl, S.muster, S.versatz, erg?.K.n, S.typ].join();
function wickelNeu() {
  if (!erg?.K.n) return; W.wahl = null; W.folge = G.wickelfolge(S, erg.K); const n = W.folge.schritte.length, sig = wsig();
  if (sig !== W.sig) { W.sig = sig; W.pos = 0; try { const m = JSON.parse(localStorage.getItem('rippen-wickeln')); if (m?.sig === sig && m.pos > 0 && m.pos <= n) W.pos = Math.floor(m.pos); } catch {} }
  W.pos = Math.min(W.pos, n); $('w-pos').max = n; wickelZeigen();
}
function wickelZeigen() {
  const f = W.folge; if (!f) return; const N = f.schritte.length, n = S.anzahl, K = erg.K.n, nr = i => G.rillenNr(S, K, i), j = Math.ceil(W.pos - 1e-9), x = f.schritte[j - 1], kn = f.kordeln > 1, name = i => kn ? `Kordel ${'AB'[i]}` : 'Kordel';
  { const w = W.wahl, p = $('w-punkt'); p.hidden = w == null; if (w != null) { const q = (w + 1) / Math.max(1, N); p.style.left = `calc(${q * 100}% + ${(8 - 16 * q).toFixed(2)}px)`; p.title = `Angeklickter Faden: Schritt ${w + 1}, ${Math.floor(q * 100)} %`; } }      // Lage des angeklickten Fadens auf dem Schieber
  $('w-pos').value = j; $('w-proz').textContent = `${j >= N ? 100 : Math.floor(j / Math.max(1, N) * 100)} %`; $('w-z').disabled = $('w-rz').disabled = j < 1; $('w-v').disabled = $('w-rv').disabled = j >= N;
  if (!x) $('w-text').textContent = kn ? `Start: Kordel A an Rippe 1 in Rille ${nr(0)} festmachen, Kordel B an Rippe 1 in Rille ${nr(K - 1)}.` : `Start: Kordel an Rippe 1 in Rille ${nr(0)} festmachen.`;
  else {
    const y = f.schritte[j], w = y && y.kordel === x.kordel ? y : f.schritte.slice(j).find(q => q.kordel === x.kordel);
    let t = `Rippe ${x.rippe + 1}, <mark class="von">Rille ${nr(x.von)}</mark> → Rippe ${x.ziel + 1}, <mark class="nach">Rille ${nr(x.nach)}</mark>`;
    if (j === N) t += '. Fertig, Enden an Rippe 1 festmachen.';
    else if (y.start) t += w ? (y.kordel !== x.kordel ? `. ${name(x.kordel)} hinter Rippe 1 zu Rille ${nr(w.von)} legen und parken, weiter mit ${name(y.kordel)}.` : `. Dann hinter Rippe 1 weiter zu Rille ${nr(w.von)}.`) : `. ${name(x.kordel)} ist fertig, jetzt ${name(y.kordel)}.`;
    $('w-text').innerHTML = t;
  }
  if (W.wahl != null && W.wahl >= j) W.wahl = null;
  const c = x || f.schritte[0], je = f.je.map((g, i) => { let m = 0; for (let q = j - 1; q >= 0; q--) if (f.schritte[q].kordel === i) { m = f.schritte[q].meter; break; } return g - m; });
  $('w-info').textContent = `${kn ? name(c.kordel) + ' · ' : ''}Runde ${c.runde} von ${f.runden} · Schritt ${j} von ${N} · Rest ${kn ? `A ${de(je[0], 1)} m, B ${de(je[1], 1)} m` : `${de(je[0], 1)} m`} · Rillen von ${S.nVon} gezählt · Faden anklicken zum Prüfen`;
  pruefwegZeigen(nr, name);
  W.zeige?.();
}
// Einen Faden prüfen: der angeklickte Faden und sein Weg auf derselben Kordel bis x m zurück, ältester zuerst
function pruefwegZeigen(nr, name) {
  const f = W.folge.schritte, an = W.wahl != null; $('w-knopf').hidden = an; $('w-pruef').hidden = !an; W.spur = []; if (!an) return;
  const x = f[W.wahl], weit = Math.max(.1, $('w-weg').valueAsNumber || 1); for (let i = W.wahl; i >= 0; i--) if (f[i].kordel === x.kordel) { if (x.meter - f[i].meter >= weit) break; W.spur.unshift(i); }
  $('w-text').innerHTML = `Rippe ${x.rippe + 1}, <mark class="wahl">Rille ${nr(x.von)}</mark> → Rippe ${x.ziel + 1}, <mark class="wahl">Rille ${nr(x.nach)}</mark>`;
  $('w-info').textContent = `${name(x.kordel)} · Runde ${x.runde} · Schritt ${W.wahl + 1} von ${f.length} · bei ${de(x.meter, 1)} m · Weg (Rippe/Rille): ${W.spur.map(i => `${f[i].rippe + 1}/${nr(f[i].von)}`).join(' → ')} → ${x.ziel + 1}/${nr(x.nach)}`;
}
function waehle(i) { spielen(false); W.wahl = i; wickelZeigen(); }
$('w-weg').oninput = () => wickelZeigen(); $('w-frei').onclick = () => waehle(null); $('w-hin').onclick = () => wickelZu(W.wahl + 1);
function wickelZu(p, halt = true) { W.wahl = null; if (halt) spielen(false); W.pos = Math.max(0, Math.min(W.folge?.schritte.length || 0, p)); wickelZeigen(); wickelMerken(); }
const wickelMerken = () => { try { localStorage.setItem('rippen-wickeln', JSON.stringify({ sig: W.sig, pos: Math.floor(W.pos) })); } catch {} };
function spielen(an) {
  cancelAnimationFrame(W.spielt); W.spielt = 0; $('w-spiel').textContent = an ? 'Pause' : 'Abspielen'; if (!an) { if (W.pos % 1) { W.pos = Math.ceil(W.pos); wickelZeigen(); } wickelMerken(); return; }
  W.wahl = null; if (W.pos >= W.folge.schritte.length) W.pos = 0; let t0 = performance.now();
  const lauf = t => { W.pos = Math.min(W.folge.schritte.length, W.pos + Math.min(100, t - t0) / 1000 * +$('w-tempo').value); t0 = t; wickelZeigen(); if (W.pos >= W.folge.schritte.length) spielen(false); else W.spielt = requestAnimationFrame(lauf); };
  W.spielt = requestAnimationFrame(lauf);
}
$('w-pos').oninput = e => wickelZu(e.target.valueAsNumber);
$('w-z').onclick = () => wickelZu(Math.ceil(W.pos) - 1); $('w-v').onclick = () => wickelZu(Math.floor(W.pos) + 1);
$('w-rz').onclick = () => wickelZu((Math.ceil(W.pos / S.anzahl) - 1) * S.anzahl); $('w-rv').onclick = () => wickelZu((Math.floor(W.pos / S.anzahl) + 1) * S.anzahl);
$('w-spiel').onclick = () => spielen(!W.spielt); $('w-farbe').onchange = () => wickelZeigen();
const dick = () => ($('w-dick').valueAsNumber || 100) / 100;      // nur Darstellung, ändert nicht die Kordelstärke
for (const i of ['w-nah', 'w-fern', 'w-dick']) { try { const v = localStorage.getItem('rippen-' + i); if (v) $(i).value = v; } catch {} $(i).addEventListener(i === 'w-fern' ? 'change' : 'input', () => { $('w-dicktext').textContent = `Fadendicke ${$('w-dick').value} %`; $('w-nah').disabled = $('w-fern').value === 'normal'; try { localStorage.setItem('rippen-' + i, $(i).value); } catch {} wickelZeigen(); }); }
$('w-nah').disabled = $('w-fern').value === 'normal'; $('w-dicktext').textContent = `Fadendicke ${$('w-dick').value} %`;
addEventListener('keydown', e => {
  if (!W.an || e.ctrlKey || e.metaKey || /INPUT|SELECT|BUTTON/.test(e.target.tagName) || document.querySelector('dialog[open]')) return;
  if (e.key === 'Escape' && W.wahl != null) waehle(null); else if (e.key === 'ArrowRight') $('w-v').click(); else if (e.key === 'ArrowLeft') $('w-z').click(); else if (e.key === ' ') $('w-spiel').click(); else return; e.preventDefault();
});

// ---------- 3D ----------
let raumGarn = null, raumNeu = null, raumUmfeld = null, raumEinpassen = null, einpassen = true;
async function raum() {
  const T = await import('three'), { OrbitControls } = await import('./vendor/OrbitControls.js'), el = $('raum');
  const r = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: false }); r.setPixelRatio(Math.min(2, devicePixelRatio)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.ACESFilmicToneMapping;
  el.append(r.domElement); $('lade').remove();
  const sz = new T.Scene(); sz.background = new T.Color('#2a1a10');
  const k = new T.PerspectiveCamera(33, 1, 3, 9000); k.up.set(0, 0, 1); k.position.set(300, -820, 430);
  const c = new OrbitControls(k, r.domElement); c.target.set(0, 0, 172); c.minPolarAngle = 0; c.maxPolarAngle = Math.PI; c.minDistance = 30;      // frei von ganz oben bis ganz unten c.maxDistance = 2200; c.update();
  const holz = new T.MeshStandardMaterial({ color: '#d8a466', roughness: .75, flatShading: true }), nuss = new T.MeshStandardMaterial({ color: '#80502f', roughness: .7, flatShading: true }), fussMat = holz.clone(), ringMat = nuss.clone(), rohrMat = new T.MeshStandardMaterial({ color: '#d6b36a', metalness: .35, roughness: .4 }), garn = new T.MeshStandardMaterial({ color: '#f4ecda', roughness: .9 });
  const boden = new T.Mesh(new T.CircleGeometry(2600, 64), new T.MeshStandardMaterial({ color: '#8a6a50', roughness: .95 })); boden.receiveShadow = true; boden.position.z = -.5; sz.add(boden);
  const wand = new T.Mesh(new T.PlaneGeometry(6000, 3000), new T.MeshStandardMaterial({ color: '#b99b80', roughness: 1 })); wand.rotation.x = Math.PI / 2; wand.position.set(0, 520, 1400); wand.receiveShadow = true; sz.add(wand);
  const him = new T.HemisphereLight('#fff4e6', '#6b4a33', 1), sonne = new T.DirectionalLight('#fff3e0', 1.6); sonne.position.set(-500, -800, 1100); sz.add(him, sonne);
  const unten = new T.DirectionalLight('#fff3e0', 0); sz.add(unten, unten.target);                   // Aufhellung, sobald die Kamera unter der Lampe steht
  const lampe = new T.PointLight('#ffc98a', 0, 0, 1.1); lampe.position.set(0, 0, 216); lampe.castShadow = true; lampe.shadow.mapSize.set(1024, 1024); lampe.shadow.camera.near = 34; lampe.shadow.camera.far = 3000; lampe.shadow.bias = -.004; sz.add(lampe);
  const glas = new T.MeshStandardMaterial({ color: '#fff3dc', emissive: '#ffd9a0', emissiveIntensity: 0, roughness: .4 }), birne = new T.Group();
  const kug = new T.Mesh(new T.SphereGeometry(30, 32, 24), glas); kug.position.z = 76; const hals = new T.Mesh(new T.CylinderGeometry(24, 14, 26, 32), glas); hals.rotation.x = Math.PI / 2; hals.position.z = 44; const fas = new T.Mesh(new T.CylinderGeometry(21, 21, 34, 32), new T.MeshStandardMaterial({ color: '#e9e4db' })); fas.rotation.x = Math.PI / 2; fas.position.z = 16; birne.add(kug, hals, fas); sz.add(birne);
  const birneFormen = () => { const f = S.birneD / 60, m = S.birneL - 6 - S.birneD / 2, a = Math.max(3, m - 4 - 31), e = Math.min(1, S.fassung / 41); kug.scale.setScalar(f); kug.position.z = m; hals.scale.set(Math.max(.6, Math.min(f, 1.3)), a / 26, Math.max(.6, Math.min(f, 1.3))); hals.position.z = 31 + a / 2; fas.scale.set(e, 1, e); return m; };
  const kabel = new T.Group(), km = new T.MeshStandardMaterial({ color: '#e9e4db' }); { const a = new T.Mesh(new T.CylinderGeometry(3.2, 3.2, 1500, 16), km), b = new T.Mesh(new T.CylinderGeometry(8, 21, 32, 32), km); a.rotation.x = b.rotation.x = Math.PI / 2; a.position.z = 780; b.position.z = 18; kabel.add(a, b); } sz.add(kabel);
  const geo = m => { let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(m.v, 3)); g.setIndex(new T.BufferAttribute(m.i, 1)); g = g.toNonIndexed(); g.computeVertexNormals(); return g; };
  // Garnfarben: Jedes Fadenstück kennt seine Lage auf der Kordel, der Shader liest daraus die Farbe
  const garnU = { uBand: { value: null }, uWdh: { value: 1 }, uAn: { value: 1 } }, wickU = { ...garnU, uAn: { value: 0 } };
  const garnShader = (mat, U) => { mat.customProgramCacheKey = () => 'garn'; mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U); sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 aLage; varying float vLage;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvLage = aLage.x + (position.z + .5) * aLage.y;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uBand; uniform float uWdh, uAn; varying float vLage;')
      .replace('#include <color_fragment>', `#include <color_fragment>
      if (uAn > .5) diffuseColor.rgb = texture2D(uBand, vec2(vLage / uWdh, .5)).rgb;`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb;'); }; };
  garn.color.set('#fff'); garnShader(garn, garnU);
  raumGarn = () => {
    garnU.uBand.value?.dispose(); const b = new T.DataTexture(farbband(S), 1024, 1, T.RGBAFormat); b.colorSpace = T.SRGBColorSpace; b.wrapS = T.RepeatWrapping; b.magFilter = T.LinearFilter; b.minFilter = T.LinearMipmapLinearFilter; b.generateMipmaps = true; b.needsUpdate = true; garnU.uBand.value = b;
    garnU.uWdh.value = S.wRapport; male();
  };
  const tinteGeo = (lagen, breit) => { const v = [], b = breit / 2; for (const [l, z] of lagen) for (const q of l) for (let i = 1; i < q.length; i++) { const [a, c] = [q[i - 1], q[i]], n = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, x = (c[0] - a[0]) / n * b, y = (c[1] - a[1]) / n * b, p = (o, s, e) => [o[0] + e * x * .6 - s * y, o[1] + e * y * .6 + s * x, z]; v.push(...p(a, 1, -1), ...p(a, -1, -1), ...p(c, -1, 1), ...p(a, 1, -1), ...p(c, -1, 1), ...p(c, 1, 1)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(v, 3)); return g; };
  let tinten = []; const beschriften = (m, n, z, dick) => { if (!m || !n?.striche.length) return; const x = new T.Mesh(tinteGeo([[n.striche, z - Math.min(S.gT, dick / 4) * .5]], G.strichbreite(S, S.gRH)), m === ring ? hellRing : hell); m.add(x); tinten.push(x); }, hell = new T.MeshBasicMaterial({ color: '#e9c48f', side: T.DoubleSide }), hellRing = hell.clone();
  let gravur = null; const tinte = new T.MeshBasicMaterial({ color: '#3a2212', side: T.DoubleSide });
  let rippen = [], ring = null, koerper = [], rohr = null, faden = null; const zyl = new T.CylinderGeometry(1, 1, 1, 8, 1).rotateX(Math.PI / 2);
  let nurBild = null; const an = i => nurBild ? nurBild[i] : $(i).getAttribute('aria-pressed') === 'true';
  // ---------- Ansichtsarten ----------
  // Kanten: zweiter Durchgang schreibt Kennung, Tiefe und Normale, ein Vollbild-Shader zieht daraus gleichmäßig feine Linien
  const STILE = {
    real: { name: 'Realistisch' }, kante: { name: 'Mit Kanten', linien: true },
    farbe: { name: 'Flächig', linien: true, flach: true, grund: '#f4eee3' }, strich: { name: 'Strichzeichnung', linien: true, flach: true, weiss: true, grund: '#ffffff' },
    glas: { name: 'Durchsichtig', linien: true, klar: true, grund: '#e6e9ea' } };
  let stil = 'real', kante = 1; try { const a = localStorage.getItem('rippen-stil'), b = +localStorage.getItem('rippen-kante'); if (Object.hasOwn(STILE, a)) stil = a; if (b >= .5 && b <= 4) kante = b; } catch {}
  const kennMat = new T.ShaderMaterial({ side: T.DoubleSide, vertexShader: `
      attribute vec2 aLage; varying vec3 vN; varying float vT, vId;
      void main() { vec4 p = vec4(position, 1.); vec3 n = normal;
        #ifdef USE_INSTANCING
          p = instanceMatrix * p; vId = 1. + fract(sin(aLage.x * 12.9898 + 1.7) * 43758.5453); n = vec3(0.);
        #else
          vId = .1 + .8 * fract(sin(dot(modelMatrix[1].xyz, vec3(12.9898, 78.233, 37.719)) + modelMatrix[3].z * .731) * 437.5453);
        #endif
        vN = normalMatrix * n; vec4 m = modelViewMatrix * p; vT = -m.z; gl_Position = projectionMatrix * m; }`,
    fragmentShader: 'varying vec3 vN; varying float vT, vId; void main() { vec3 n = vId > 1. ? vec3(0.) : normalize(vN); gl_FragColor = vec4(vId, vT, n.xy); }' });
  const kennung = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.NearestFilter, magFilter: T.NearestFilter });
  const linU = { uB: { value: kennung.texture }, uP: { value: new T.Vector2() }, uW: { value: 1 }, uF: { value: 1 }, uD: { value: .3 }, uFarbe: { value: new T.Color('#000') } };
  const linSz = new T.Scene(), linK = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1), linBild = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ uniforms: linU, transparent: true, depthTest: false, depthWrite: false, toneMapped: false,
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: `uniform sampler2D uB; uniform vec2 uP; uniform float uW, uF, uD; uniform vec3 uFarbe; varying vec2 vU;
      float tiefe(vec4 a) { return a.x < .05 ? 1e4 : a.y; }
      float rand(vec2 u) { vec4 c = texture2D(uB, u); float s = 0.;
        for (int i = 0; i < 2; i++) { vec2 o = (i == 0 ? vec2(uP.x, 0.) : vec2(0., uP.y)) * uW * .5; vec4 a = texture2D(uB, u + o), b = texture2D(uB, u - o);
          for (int j = 0; j < 2; j++) { vec4 q = j == 0 ? a : b; if (abs(q.x - c.x) > .003) { float t = min(tiefe(q), tiefe(c)); s = max(s, max(q.x, c.x) > 1. ? clamp(uF / t / uW * uD, .12, 1.) : 1.); } else if (c.x > .05 && c.x < 1. && distance(q.zw, c.zw) > .45) s = max(s, .85); }
          if (c.x > .05 && c.x < 1. && a.x > .05 && b.x > .05 && a.x < 1. && b.x < 1. && abs(a.y + b.y - 2. * c.y) > .005 * c.y) s = 1.; }
        return s; }
      void main() { float s = (rand(vU + uP * vec2(-.25, -.25)) + rand(vU + uP * vec2(.25, -.25)) + rand(vU + uP * vec2(-.25, .25)) + rand(vU + uP * vec2(.25, .25))) * .25; if (s < .01) discard; gl_FragColor = vec4(uFarbe, s * .92); }` })); linBild.frustumCulled = false; linSz.add(linBild);
  const zeichne3d = () => {
    if (!STILE[stil].linien) { k.layers.enableAll(); r.render(sz, k); return; }
    sz.traverse(o => { if (o.isSprite || o.userData.schild) o.layers.set(1); else if (o === boden || o === wand || o.material === tinte || o.material === hell || o.material === hellRing) o.layers.set(2); });
    const g = sz.background, g2 = r.getDrawingBufferSize(new T.Vector2()), pr = r.getPixelRatio(), f = pr < 2 ? 2 : 1, sch = r.shadowMap.autoUpdate; if (kennung.width !== g2.x * f || kennung.height !== g2.y * f) kennung.setSize(g2.x * f, g2.y * f);
    linU.uP.value.set(1 / g2.x, 1 / g2.y); linU.uD.value = STILE[stil].weiss ? .3 : .15; linU.uW.value = Math.max(1, kante * pr); linU.uF.value = g2.y / 2 / Math.tan(k.fov * Math.PI / 360) * S.kordel;
    k.layers.set(0); k.layers.enable(2); r.render(sz, k);
    r.shadowMap.autoUpdate = false; sz.background = null; sz.overrideMaterial = kennMat; k.layers.set(0); r.setRenderTarget(kennung); r.setClearColor(0, 0); r.clear(); r.render(sz, k); r.setRenderTarget(null); sz.overrideMaterial = null;
    r.autoClear = false; r.render(linSz, linK); k.layers.set(1); r.render(sz, k); r.autoClear = true; k.layers.enableAll(); sz.background = g; r.shadowMap.autoUpdate = sch;       // Schilder zuletzt, damit keine Linie darüberläuft
  };
  const stilSetzen = () => {
    const t = STILE[stil], frei = !!t.grund; sz.background.set(t.grund || '#2a1a10'); r.toneMapping = t.flach ? T.NoToneMapping : T.ACESFilmicToneMapping; boden.visible = !frei;
    for (const m of [holz, nuss, ringMat, fussMat, glas, km, fas.material, rohrMat]) if (m) { m.userData.f ??= { c: m.color.getHex(), m: m.metalness }; m.color.setHex(t.weiss ? 0xffffff : m.userData.f.c); m.metalness = t.flach ? 0 : m.userData.f.m; }
    for (const m of [holz, nuss, ringMat, fussMat]) if (m.transparent !== !!t.klar) { m.transparent = !!t.klar; m.opacity = t.klar ? .28 : 1; m.depthWrite = !t.klar; m.needsUpdate = true; }
    hell.color.set(t.weiss || t.klar ? '#3a2212' : kontrast(S.fDeck)); hellRing.color.set(t.weiss || t.klar ? '#3a2212' : kontrast(S.fRing)); tinte.color.set(t.weiss || t.klar ? '#3a2212' : kontrast(S.fRippe)); garnU.uAn.value = t.weiss ? 0 : 1;
    if (t.flach) { him.color.set('#fff'); him.groundColor.set('#fff'); him.intensity = Math.PI; sonne.intensity = lampe.intensity = glas.emissiveIntensity = 0; garn.emissive.set('#000'); } else { him.color.set('#fff4e6'); him.groundColor.set('#6b4a33'); }
    $('licht').disabled = !!t.flach; $('stil-k').hidden = !t.linien; for (const b of $('stile').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.stil === stil);
  };
  let ausst = 0; const male = () => { if (!ausst) ausst = requestAnimationFrame(() => { ausst = 0; const tief = (c.target.z - k.position.z) / Math.max(1, k.position.distanceTo(c.target)); unten.intensity = Math.max(0, Math.min(1, tief * 2.5)) * (STILE[stil].flach ? 0 : 1.3); unten.position.copy(k.position); unten.target.position.copy(c.target); wand.visible = !W.an && !STILE[stil].grund && tief < .15; zeichne3d(); }); };
  c.addEventListener('change', male);
  // Eigener Mausrad-Zoom: OrbitControls springt bei Browser-Zoom unter 100 % sofort an den Anschlag
  let ziel = 0, lauf = 0; const abstand = () => k.position.distanceTo(c.target);
  const gleiten = () => {
    const d = abstand(), n = Math.abs(ziel / d - 1) < .002 ? ziel : d * (ziel / d) ** .28;
    k.position.sub(c.target).multiplyScalar(n / d).add(c.target); c.update(); male();
    lauf = n === ziel ? 0 : requestAnimationFrame(gleiten);
  };
  el.addEventListener('wheel', e => {
    e.preventDefault(); e.stopPropagation();
    const px = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1), w = Math.max(-120, Math.min(120, px)) * (e.ctrlKey ? 4 : 1);
    ziel = Math.min(c.maxDistance, Math.max(c.minDistance, (lauf ? ziel : abstand()) * Math.exp(w * .0007)));
    if (!lauf) lauf = requestAnimationFrame(gleiten);
  }, { capture: true, passive: false });
  c.addEventListener('start', () => { cancelAnimationFrame(lauf); lauf = 0; });
  el.abstand = abstand;
  // Wickelhilfe: eigene Fäden in Wickelreihenfolge, Rippennummern und Fadenspitze
  let wick = null, grund = null, lagen = [], schild = [], drehe = 0; const wickMat = new T.MeshBasicMaterial({ color: '#fff', toneMapped: false }), lageAn = (m, l) => { m.geometry = zyl.clone(); m.geometry.setAttribute('aLage', new T.InstancedBufferAttribute(l, 2)); }; garnShader(wickMat, wickU);
  // Verlauf an den Rippen: durch jede Rille und beim Rundenwechsel hinter Rippe 1 zur nächsten Rille. [Schritt, von, bis]
  const innenTeile = f => {
    const K = erg.K, da = 2 * Math.PI / S.anzahl, h = S.dicke / 2 + .5, ort = (r, i, y) => { const c = Math.cos(r * da), s = Math.sin(r * da), x = K.F[i][0]; return new T.Vector3(x * c - y * s, x * s + y * c, K.F[i][1]); }, l = [], letzt = {};
    f.forEach((x, i) => { const q = letzt[x.kordel]; if (x.start && q) l.push([i, ort(0, q.nach, -h), ort(0, x.von, -h)]); l.push([i, ort(x.rippe, x.von, -h), ort(x.rippe, x.von, h)]); letzt[x.kordel] = x; }); return l;
  };
  const legO = new T.Object3D(), legZ = new T.Vector3(0, 0, 1), legD = new T.Vector3();
  const legen = (m, i, a, b, w) => { legD.copy(b).sub(a); const l = legD.length() || .01; legO.position.copy(a).addScaledVector(legD, .5); legO.quaternion.setFromUnitVectors(legZ, legD.divideScalar(l)); legO.scale.set(S.kordel / 2 * w, S.kordel / 2 * w, w ? l + S.kordel * .6 : 0); legO.updateMatrix(); m.setMatrixAt(i, legO.matrix); };
  const innenNetz = (mat, f) => { const teile = innenTeile(f), m = new T.InstancedMesh(zyl, mat, Math.max(1, teile.length)), l = new Float32Array(teile.length * 2); teile.forEach(([i, a, b], q) => { l[2 * q] = f[i].meter - f[i].stueck; l[2 * q + 1] = S.dicke / 1000; legen(m, q, a, b, 1); }); lageAn(m, l); m.userData.teile = teile; m.castShadow = true; m.frustumCulled = false; return m; };
  let innen = null, fadenInnen = null;
  const WEISS = new T.Color('#fff'), FARBE = { garn: new T.Color('#cdbb9c'), rot: new T.Color('#ff2a1a'), a: new T.Color('#ff3b2a'), b: new T.Color('#3f93ff'), wahl: new T.Color('#1377ff'), spur: new T.Color('#8fd0ff') };
  const spitze = new T.Mesh(new T.SphereGeometry(4.2, 20, 14), new T.MeshBasicMaterial({ color: '#ffd21f' })); spitze.visible = false; sz.add(spitze);
  const nummer = i => { const c = document.createElement('canvas'); c.width = c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#f3d9a4'; x.beginPath(); x.arc(48, 48, 44, 0, 7); x.fill(); x.fillStyle = '#2a1a10'; x.font = '700 56px Barlow, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(i + 1, 48, 52); const m = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false })); m.scale.setScalar(24); m.renderOrder = 9; return m; };
  // Rillennummern neben der Rippenkante: aktuelle groß und farbig, dazu eine Skala an beiden Rippen
  const strichHell = new T.MeshBasicMaterial({ color: '#f8eada', depthTest: false, toneMapped: false }), strichDunkel = new T.MeshBasicMaterial({ color: '#2a1a10', depthTest: false, toneMapped: false });
  const bilder = new Map(), zettel = new T.Group(); let zettelSig = ''; sz.add(zettel);
  const textBild = (text, art) => {
    const key = art + text; if (bilder.has(key)) return bilder.get(key); const c = document.createElement('canvas'), x = c.getContext('2d'), h = 104, f = '700 75px Barlow, sans-serif'; x.font = f; const w = Math.max(h, Math.ceil(x.measureText(text).width) + 42); c.width = w; c.height = h; x.font = f; x.textAlign = 'center'; x.textBaseline = 'middle';
    if (art !== 'skala') { x.fillStyle = { von: '#ffd21f', wahl: '#1377ff', spur: '#bfe3ff' }[art] || '#ff2a1a'; x.beginPath(); x.roundRect(1, 1, w - 2, h - 2, 26); x.fill(); } else { x.strokeStyle = '#2a1a10'; x.lineWidth = 13; x.lineJoin = 'round'; x.strokeText(text, w / 2, h / 2 + 6); }
    x.fillStyle = { von: '#2a1a10', nach: '#fff', wahl: '#fff', spur: '#0c2f57' }[art] || '#f8eada'; x.fillText(text, w / 2, h / 2 + 6); const b = new T.SpriteMaterial({ map: new T.CanvasTexture(c), depthTest: false }); b.userData.w = w / h; b.map.colorSpace = T.SRGBColorSpace; b.toneMapped = false; bilder.set(key, b); return b;
  };
  const nummern = x => {
    const art = S.nArt, K = erg.K, mm = 2 * k.position.distanceTo(c.target) * Math.tan(k.fov * Math.PI / 360) / Math.max(1, el.clientHeight), stufe = Math.round(Math.log(mm) * 8), px = Math.exp(stufe / 8), gross = 25 * px, sig = [art, x?.rippe, x?.von, x?.nach, x?.ziel, K.n, K.teilung, stufe, S.gJe, S.gStr, 16, 25, S.nVon, S.anzahl, W.wahl, W.spur.length].join(); if (sig === zettelSig && zettel.userData.K === K) return; zettelSig = sig; zettel.userData.K = K; for (const m of zettel.children) if (m.isInstancedMesh) m.dispose(); zettel.clear(); if (!x || (art === 'aus' && W.wahl == null)) return;
    const setze = (rippe, i, stil, h, ab, text) => { const w = rippe * 2 * Math.PI / S.anzahl, m = textBild(text ?? String(G.rillenNr(S, K.n, i)), stil), q = new T.Sprite(m), r = K.p[i][0] + K.nrm[i][0] * ab; q.scale.set(h * m.userData.w, h, 1); q.position.set(Math.cos(w) * r, Math.sin(w) * r, K.p[i][1] + K.nrm[i][1] * ab); q.renderOrder = stil === 'skala' ? 10 : 12; zettel.add(q); };
    if (W.wahl != null) {                                     // geprüfter Faden: an jeder durchlaufenen Rippe „Rippe/Rille“
      const f = W.folge.schritte, h = Math.max(15, 25 * .8) * px, z = f[W.wahl], rillen = Array.from({ length: S.anzahl }, () => new Set());
      for (const i of W.spur) { rillen[f[i].rippe].add(f[i].von); rillen[f[i].ziel].add(f[i].nach); }
      rillen.forEach((m, rippe) => {                          // dicht liegende Rillen in einem Schild zusammenfassen
        const selbst = [[z.rippe, z.von], [z.ziel, z.nach]].filter(q => q[0] === rippe).map(q => q[1]), l = [...m].filter(i => !selbst.includes(i)).sort((a, b) => a - b), gr = []; for (const i of l) { const g = gr.at(-1); if (g && (i - g.at(-1)) * K.teilung < h * 1.15) g.push(i); else gr.push([i]); }
        for (const g of gr) { const n = g.map(i => G.rillenNr(S, K.n, i)), a = Math.min(...n), b = Math.max(...n), mitte = g[g.length >> 1], eng = selbst.some(i => Math.abs(i - mitte) * K.teilung < h * 1.2); setze(rippe, mitte, 'spur', h * .9, h * (eng ? 2.1 : .95), `${rippe + 1}/${a === b ? a : b - a === n.length - 1 ? `${a}–${b}` : [...n].sort((x, y) => x - y).join('·')}`); }
      });
      setze(z.rippe, z.von, 'wahl', h, h * .95, `${z.rippe + 1}/${G.rillenNr(S, K.n, z.von)}`); setze(z.ziel, z.nach, 'wahl', h, h * .95, `${z.ziel + 1}/${G.rillenNr(S, K.n, z.nach)}`); return;
    }
    if (art === 'skala' && (S.gJe || S.gStr)) {
      const je = S.gJe || 1, h = 16 * px, spalten = Math.min(2, Math.max(1, Math.ceil(h * .8 / (K.teilung * je)))), takt = Math.max(1, Math.ceil(h * .8 / (K.teilung * je * spalten))), sj = S.gStr && S.gStr * Math.ceil(4 * px / (K.teilung * S.gStr)), striche = [];      // eng stehende Nummern auf Spalten verteilen
      for (const [rippe, akt] of [[x.rippe, x.von], [x.ziel, x.nach]]) for (let i = 0; i < K.n; i++) {
        const nr = G.rillenNr(S, K.n, i), m = G.marke(nr, S.gJe && je * takt, sj), nah = Math.abs(i - akt) * K.teilung <= gross * .75; if (m === 'zahl' && !nah) setze(rippe, i, 'skala', h, h * .8 + (Math.floor(nr / (je * takt)) % spalten) * h * 1.35); else if (m && i !== akt) striche.push([rippe * 2 * Math.PI / S.anzahl, i]);
      }
      if (striche.length) for (const [mat, dick, rand] of [[strichDunkel, 2.1, 1.1], [strichHell, 1, 0]]) { const m = new T.InstancedMesh(zyl, mat, striche.length); striche.forEach(([w, i], q) => { const ort = ab => { const r = K.p[i][0] + K.nrm[i][0] * ab; return new T.Vector3(Math.cos(w) * r, Math.sin(w) * r, K.p[i][1] + K.nrm[i][1] * ab); }, a = ort((3 - rand) * px), b = ort(3 * px + h * .55 + rand * px); legD.copy(b).sub(a); const l = legD.length(); legO.position.copy(a).addScaledVector(legD, .5); legO.quaternion.setFromUnitVectors(legZ, legD.divideScalar(l)); legO.scale.set(dick * px, dick * px, l); legO.updateMatrix(); m.setMatrixAt(q, legO.matrix); }); m.userData.schild = true; m.frustumCulled = false; m.renderOrder = rand ? 8 : 9; zettel.add(m); }
    }
    setze(x.rippe, x.von, 'von', gross, gross * .95); setze(x.ziel, x.nach, 'nach', gross, gross * .95);
  };
  c.addEventListener('change', () => { if (W.an && W.folge) { const f = W.folge.schritte; nummern(f[Math.ceil(W.pos - 1e-9) - 1] || f[0]); } });
  // Rippennummern: sonst alle, beim Prüfen nur die durchlaufenen Rippen
  function schilderZeigen() { const auf = W.wahl == null ? null : new Set(W.spur.flatMap(i => [W.folge.schritte[i].rippe, W.folge.schritte[i].ziel])); schild.forEach((x, i) => { x.visible = W.an && !an('einzeln') && (auf ? auf.has(i) : true); }); }
  // Faden anklicken: nächster Faden am Zeiger, vorn liegende zuerst; erneutes Klicken an derselben Stelle nimmt den nächsten dahinter
  let druck = null, zuletzt = null; const zeiger = new Set();
  r.domElement.addEventListener('pointerdown', e => { zeiger.add(e.pointerId); druck = zeiger.size > 1 || e.button ? null : [e.clientX, e.clientY, performance.now()]; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, e => zeiger.delete(e.pointerId));
  r.domElement.addEventListener('pointerup', e => {
    const d = druck; druck = null; if (!d || !W.an || !wick || an('einzeln') || Math.hypot(e.clientX - d[0], e.clientY - d[1]) > 6 || performance.now() - d[2] > 600) return;
    const b = r.domElement.getBoundingClientRect(), mx = e.clientX - b.left, my = e.clientY - b.top, weit = e.pointerType === 'touch' ? 18 : 9, treffer = [], a = new T.Vector3(), c2 = new T.Vector3(), bild = v => [(v.x + 1) / 2 * b.width, (1 - v.y) / 2 * b.height];
    for (let i = 0; i < wick.count; i++) { if (!wick.instanceMatrix.array[i * 16 + 15] || Math.abs(wick.instanceMatrix.array[i * 16 + 10]) + Math.abs(wick.instanceMatrix.array[i * 16 + 9]) + Math.abs(wick.instanceMatrix.array[i * 16 + 8]) < 1e-6) continue;
      a.copy(lagen[i][0]).project(k); c2.copy(lagen[i][1]).project(k); if (a.z > 1 || c2.z > 1) continue; const p = bild(a), q = bild(c2), x = q[0] - p[0], y = q[1] - p[1], t = Math.max(0, Math.min(1, ((mx - p[0]) * x + (my - p[1]) * y) / (x * x + y * y || 1))), s = Math.hypot(p[0] + x * t - mx, p[1] + y * t - my); if (s <= weit) treffer.push([i, s, a.z + (c2.z - a.z) * t]); }
    if (!treffer.length) { if (W.wahl != null) waehle(null); zuletzt = null; return; }
    const min = Math.min(...treffer.map(q => q[1])), nah = treffer.filter(q => q[1] <= min + 2.5).sort((p, q) => p[2] - q[2]), rest = treffer.filter(q => !nah.includes(q)).sort((p, q) => p[1] - q[1]), liste = [...nah, ...rest].map(q => q[0]);
    const gleich = zuletzt && W.wahl != null && Math.hypot(zuletzt[0] - mx, zuletzt[1] - my) < 5, pos = gleich ? liste.indexOf(W.wahl) : -1; zuletzt = [mx, my]; waehle(liste[(pos + 1) % liste.length]);
  });
  const wickBauen = () => {
    if (wick) { for (const m of [wick, innen]) { sz.remove(m); m.geometry.dispose(); m.dispose(); } wick = innen = null; } for (const x of schild) { sz.remove(x); x.material.map.dispose(); x.material.dispose(); } schild = []; if (!W.an || !W.folge) return;
    const K = erg.K, da = 2 * Math.PI / S.anzahl, f = Array.from({ length: K.n }, (_, i) => G.feld(S, K, i).map(p => new T.Vector3(...p))), z = new T.Vector3(0, 0, 1);
    lagen = W.folge.schritte.map(x => { const a = f[x.von][0].clone().applyAxisAngle(z, x.rippe * da), b = f[x.von][1].clone().applyAxisAngle(z, x.rippe * da); return [a, b]; });
    wick = new T.InstancedMesh(zyl, wickMat, lagen.length); { const l = new Float32Array(lagen.length * 2); W.folge.schritte.forEach((x, i) => { l[2 * i] = x.meter - x.stueck; l[2 * i + 1] = x.stueck; }); lageAn(wick, l); } wick.castShadow = true; wick.frustumCulled = false; const o = new T.Object3D();
    lagen.forEach(([a, b], i) => { const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(z, d.divideScalar(l)); o.scale.set(S.kordel / 2, S.kordel / 2, l); o.updateMatrix(); wick.setMatrixAt(i, o.matrix); wick.setColorAt(i, FARBE.garn); }); grund = wick.instanceMatrix.array.slice();
    sz.add(wick); wick.userData.teil = -1; innen = innenNetz(wickMat, W.folge.schritte); innen.userData.teile.forEach((_, q) => innen.setColorAt(q, FARBE.garn)); sz.add(innen);
    const x = Math.max(...erg.umriss.map(p => p[0])), top = Math.max(...erg.umriss.map(p => p[1])); for (let i = 0; i < S.anzahl; i++) { const m = nummer(i); m.position.set(Math.cos(i * da) * x * .8, Math.sin(i * da) * x * .8, top + 16); sz.add(m); schild.push(m); }
  };
  const breiteSetzen = (i, w) => { const m = wick.instanceMatrix.array, o = i * 16; for (let q = 0; q < 6; q++) m[o + (q < 3 ? q : q + 1)] = grund[o + (q < 3 ? q : q + 1)] * w; if (!w) for (let q = 8; q < 11; q++) m[o + q] = 0; else for (let q = 8; q < 11; q++) m[o + q] = grund[o + q]; };     // Fadenstärke je Stück ändern
  const staerke = i => W.wahl == null ? null : i === W.wahl ? 2.2 : W.spur.includes(i) ? 1.5 : .28;
  const setzeTeil = (i, teil) => { const [a, b] = lagen[i], z = new T.Vector3(0, 0, 1), o = new T.Object3D(), d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, teil / 2); o.quaternion.setFromUnitVectors(z, d.clone().divideScalar(l)); const u = i === Math.ceil(W.pos) - 1 ? (staerke(i) ?? 1.9) * dick() : dick(); o.scale.set(S.kordel / 2 * u, S.kordel / 2 * u, Math.max(.01, l * teil)); o.updateMatrix(); wick.setMatrixAt(i, o.matrix); return a.clone().addScaledVector(d, teil); };
  W.zeige = () => {
    if (!wick || !W.an) return; const f = W.folge.schritte, j = Math.ceil(W.pos - 1e-9), art = $('w-farbe').value, akt = f[j - 1], teil = j ? W.pos - (j - 1) : 0;
    wickU.uAn.value = art === 'wolle' && W.wahl == null ? 1 : 0; wick.count = j; const alt = wick.userData.teil; if (alt >= 0 && alt < lagen.length && alt !== j - 1) setzeTeil(alt, 1);
    if (j) { spitze.position.copy(setzeTeil(j - 1, teil)); wick.userData.teil = j - 1; } 
    const nah = Math.max(0, $('w-nah').valueAsNumber || 0), fern = $('w-fern').value, da = j ? f[j - 1].gesamt - (1 - teil) * (f[j - 1].gesamt - (f[j - 2]?.gesamt || 0)) : 0;
    const breite = i => W.wahl != null ? (fern === 'weg' && staerke(i) < 1 ? 0 : staerke(i)) : i === j - 1 ? 1.9 : fern === 'normal' || da - f[i].gesamt <= nah ? 1 : fern === 'duenn' ? .28 : 0;
    const farbe = i => { const x = f[i]; return W.wahl != null ? (i === W.wahl ? FARBE.wahl : W.spur.includes(i) ? FARBE.spur : FARBE.garn) : art === 'wolle' ? WEISS : art === 'kordel' ? (x.kordel ? FARBE.b : FARBE.a) : art === 'erste' ? (x.runde === 1 ? FARBE.rot : FARBE.garn) : x.runde === akt.runde ? FARBE.rot : FARBE.garn; };
    const dk = dick(); spitze.scale.setScalar(Math.max(.6, Math.min(1.6, dk))); for (let i = 0; i < j - 1; i++) breiteSetzen(i, breite(i) * dk); for (let i = 0; i < j; i++) wick.setColorAt(i, farbe(i));
    innen.userData.teile.forEach(([i, a, b], q) => { legen(innen, q, a, b, i < j ? Math.min(1.35, breite(i)) * dk : 0); if (i < j) innen.setColorAt(q, farbe(i)); }); innen.instanceMatrix.needsUpdate = true; if (innen.instanceColor) innen.instanceColor.needsUpdate = true;
    wick.instanceColor.needsUpdate = wick.instanceMatrix.needsUpdate = true;
    spitze.visible = !!j && !an('einzeln') && W.wahl == null; schilderZeigen(); nummern(akt || f[0]);
    if (an('w-folgt') && W.wahl == null) { const w0 = Math.PI * 2 / S.anzahl, x = akt || f[0], ziel = (x.rippe + (W.spielt ? .3 + .4 * teil : .5)) * w0; dreheZu(ziel); }
    male();
  };
  const dreheZu = ziel => {                                    // Kamera um die Lampe führen, Höhe und Abstand bleiben
    W.ziel = ziel; if (drehe) return; const schritt = () => { const p = k.position.clone().sub(c.target), w = Math.atan2(p.y, p.x); let d = W.ziel - w; d = Math.atan2(Math.sin(d), Math.cos(d)); const q = Math.abs(d) < .004 ? d : d * .16, r0 = Math.hypot(p.x, p.y); k.position.x = c.target.x + r0 * Math.cos(w + q); k.position.y = c.target.y + r0 * Math.sin(w + q); c.update(); male(); drehe = Math.abs(d) < .004 || !W.an || !an('w-folgt') ? 0 : requestAnimationFrame(schritt); }; drehe = requestAnimationFrame(schritt);
  };
  $('w-folgt').onclick = () => { $('w-folgt').setAttribute('aria-pressed', !an('w-folgt')); wickelZeigen(); };
  let vorher = null;                                           // Kamerastand vor der Wickelhilfe
  const rahmen = () => {
    const z = erg.umriss.map(p => p[1]), unten = G.haengt(S) || G.art(S).frei ? Math.min(...z, G.halter(S).u.v - 20) : 0, oben = Math.max(...z) + 30, breit = 2 * Math.max(...erg.umriss.map(p => p[0])), w = el.clientWidth, h = el.clientHeight, frei = Math.max(120, h - $('hilfe').offsetHeight - 60) / h, tn = Math.tan(k.fov * Math.PI / 360);
    const d = Math.max((oben - unten) / 2 / tn / frei, breit / 2 / tn / (w / h)) * 1.06 + breit * .38, r = k.position.clone().sub(c.target).setZ(0).normalize(); c.target.set(0, 0, (oben + unten) / 2); k.position.set(r.x * d * .96, r.y * d * .96, c.target.z + d * .28); c.maxDistance = Math.max(2200, d * 1.5); c.update();
  };
  $('w-mehr').open = innerWidth > 640;                            // am Handy eingeklappt, damit die Lampe Platz hat
  $('w-mehr').addEventListener('toggle', () => { if (W.an) { versatz(); rahmen(); male(); } });
  $('binden').onclick = () => { W.an = !W.an; if (W.an && Q.an) { Q.an = false; statikZeigen(); } $('faeden').disabled = W.an; $('binden').setAttribute('aria-pressed', W.an); $('hilfe').hidden = !W.an; if (W.an) { $('stil').setAttribute('aria-pressed', false); $('stile').hidden = true; if (an('einzeln')) $('einzeln').setAttribute('aria-pressed', false); if (an('licht')) $('licht').setAttribute('aria-pressed', false); W.sig = W.sig || ''; wickelNeu(); wickBauen(); } else { spielen(false); wickBauen(); } versatz(); wand.visible = !W.an; if (W.an) { vorher = [k.position.clone(), c.target.clone()]; rahmen(); } else if (vorher) { k.position.copy(vorher[0]); c.target.copy(vorher[1]); c.update(); } sicht(); wickelZeigen(); };
  const sicht = () => {
    $('r-info').hidden = !an('infos') || W.an;
    const e = an('einzeln'), l = an('licht') && !e && !(qRippen.length && !nurBild); if (ring) ring.visible = !e; if (teile.typ === S.typ) G.art(S).teile(S).forEach((q, i) => koerper[i]?.position.setZ(q.z)); for (const q of koerper) q.visible = !e; if (rohr) rohr.visible = !e; birne.visible = !e; kabel.visible = !e && !!G.art(S).szene(S).pendel;
    { const A = G.art(S), h = A.haengt, H = G.halter(S), rm = H.o.z, m = birneFormen(), z = h ? rm + 2.5 : G.deck(S); birne.scale.z = h ? -1 : 1; birne.position.z = z; lampe.position.z = z + (h ? -m : m); lampe.shadow.camera.near = S.birneD * .55; kabel.position.z = rm; boden.position.z = A.szene(S).boden - .5; wand.position.z = A.szene(S).boden + 1400; if (ring) { const q = h ? H.u : H.o; ring.position.z = q.z - q.d / 2; } } if (faden) faden.visible = an('faeden') && !e && !W.an; if (wick) wick.visible = innen.visible = W.an && !e; if (fadenInnen) fadenInnen.visible = an('faeden') && !e && !W.an; schilderZeigen(); zettel.visible = W.an && !e; spitze.visible = W.an && !e && W.pos > 0 && W.wahl == null; const qa = qRippen.length > 0 && !nurBild && !W.an; rippen.forEach((x, i) => x.visible = !qa && (!e || !i)); qRippen.forEach((x, i) => x.visible = qa && (!e || !i)); if (qa) { if (faden) faden.visible = false; if (fadenInnen) fadenInnen.visible = false; if (ring) ring.position.z += qRing; } if (qFaden) qFaden.visible = qa && an('faeden') && !e;
    lampe.intensity = l ? 900 : 0; glas.emissiveIntensity = l ? 2.2 : 0; him.intensity = l ? (rohr ? 1.5 : .95) : 1.5; sonne.intensity = l ? .75 : 2; garn.emissive.set(l ? '#5a3c1c' : '#000'); stilSetzen(); male();
  };
  raumNeu = () => {
    const g = geo(erg.mesh); rippen[0]?.geometry.dispose(); rippen.forEach(x => sz.remove(x)); rippen = [];
    // Gravierte Nummern dunkel auslegen, damit sie in der Ansicht lesbar sind
    gravur?.dispose(); gravur = null; if (erg.nummern?.zahl) { const d = Math.min(S.gT, S.dicke / 4); gravur = tinteGeo([[erg.nummern.oben, S.dicke - d * .5], ...(S.gSeite === 'beide' ? [[erg.nummern.unten, d * .5]] : [])], G.strichbreite(S)); }
    for (let i = 0; i < S.anzahl; i++) { const m = new T.Mesh(g, holz), h = new T.Group(); if (gravur) m.add(new T.Mesh(gravur, tinte)); m.rotation.x = Math.PI / 2; m.position.y = S.dicke / 2; m.castShadow = m.receiveShadow = true; h.add(m); h.geometry = g; h.rotation.z = i * 2 * Math.PI / S.anzahl; sz.add(h); rippen.push(h); }
    for (const m of [faden, fadenInnen]) if (m) { sz.remove(m); m.geometry.dispose(); m.dispose(); } fadenInnen = null;
    const K = erg.K; faden = new T.InstancedMesh(zyl, garn, Math.max(1, K.n * S.anzahl)); faden.castShadow = true; const o = new T.Object3D(), a = new T.Vector3(), b = new T.Vector3(), z = new T.Vector3(0, 0, 1), q = new T.Matrix4(); let w = 0;
    for (let i = 0; i < K.n; i++) { const f = G.feld(S, K, i); a.set(...f[0]); b.set(...f[1]); const d = b.clone().sub(a), l = d.length(); o.position.copy(a).addScaledVector(d, .5); o.quaternion.setFromUnitVectors(z, d.divideScalar(l)); o.scale.set(S.kordel / 2, S.kordel / 2, l); o.updateMatrix(); for (let j = 0; j < S.anzahl; j++) faden.setMatrixAt(w++, q.makeRotationZ(j * 2 * Math.PI / S.anzahl).multiply(o.matrix)); }
    { const l = new Float32Array(Math.max(1, K.n * S.anzahl) * 2); if (K.n) for (const x of G.wickelfolge(S, K).schritte) { const q = (x.von * S.anzahl + x.rippe) * 2; l[q] = x.meter - x.stueck; l[q + 1] = x.stueck; } lageAn(faden, l); if (K.n) { fadenInnen = innenNetz(garn, G.wickelfolge(S, K).schritte); sz.add(fadenInnen); } } raumGarn();
    faden.count = w; faden.frustumCulled = false; sz.add(faden); if (W.an) { spielen(false); wickelNeu(); wickBauen(); } raumFarben(); if (W.an) wickelZeigen();
  };
  raumUmfeld = () => {
    for (const m of [ring, rohr, ...koerper]) if (m) { sz.remove(m); m.geometry.dispose(); } rohr = null; ring = new T.Mesh(geo(teile.ring), ringMat);
    koerper = teile.liste.map(q => { const m = new T.Mesh(geo(q.mesh), q.id === 'fuss' ? fussMat : nuss); m.position.set(0, q.y || 0, q.z); return m; });
    const ro = G.art(S).szene(S).rohr; if (ro) { rohr = new T.Mesh(new T.CylinderGeometry(ro.d / 2, ro.d / 2, ro.z1 - ro.z0, 40), rohrMat); rohr.rotation.x = Math.PI / 2; rohr.position.z = (ro.z0 + ro.z1) / 2; }
    for (const x of tinten) x.geometry.dispose(); tinten = []; { const H = G.halter(S), d = (G.haengt(S) ? H.u : H.o).d; beschriften(ring, teile.ring.nummern, d, d); if (G.haengt(S)) beschriften(koerper[0], teile.liste[0].mesh.nummern, S.oH, S.oH); else beschriften(koerper[0], teile.deckNr, G.deck(S), S.uH); }
    for (const m of [ring, rohr, ...koerper]) if (m) { m.castShadow = m.receiveShadow = true; sz.add(m); } sicht(); if (einpassen) raumEinpassen();
  };
  raumFarben = () => { for (const [m, k] of [[holz, 'fRippe'], [ringMat, 'fRing'], [nuss, 'fDeck'], [fussMat, 'fFuss'], [rohrMat, 'fRohr'], [km, 'fKabel'], [fas.material, 'fKabel']]) { m.color.set(S[k]); m.userData.f = { c: m.color.getHex(), m: m.userData.f?.m ?? m.metalness }; } sicht(); };
  // Statik: eigene, fein unterteilte Rippe, verformt und eingefärbt, dazu die mitbewegten Fäden
  const qMat = new T.MeshStandardMaterial({ vertexColors: true, flatShading: true, roughness: .8, side: T.DoubleSide }); let qNetz = null, qZu = null, qRippen = [], qFaden = null, qRing = 0;
  raumStatik = () => {
    for (const m of qRippen) sz.remove(m); qRippen[0]?.geometry.dispose(); qRippen = []; if (qFaden) { sz.remove(qFaden); qFaden.geometry.dispose(); qFaden.dispose(); qFaden = null; } qRing = 0;
    const q = Q.an && statikFall(); if (!q) { sicht(); return; } const [x, f] = q, hg = G.haengt(S), ue = Q.x, dz = hg ? -f.ring : 0; if (qZu !== erg) { qNetz = verfeinert(erg.mesh, 7); qZu = erg; }
    const kipp = Q.art === 'kipp' && f.kipp, km = kippMass(f), seit = kipp ? (km == null ? 25 : Math.max(4, km * ue)) : 0, werte = statikKnoten(x, f), feld = new Float32Array(x.ort.length * 4); for (let k = 0; k < x.ort.length; k++) feld.set([f.u[2 * k], f.u[2 * k + 1], kipp ? f.kipp[k] : 0, werte[k]], 4 * k);
    const v = verschiebung(x, feld, 4), n = qNetz.v.length / 3, p = new Float32Array(3 * n), c = new Float32Array(3 * n), fb = new T.Color(); for (let i = 0; i < n; i++) { const a = qNetz.v[3 * i], b = qNetz.v[3 * i + 1], [dx, dy, ds, w] = v(a, b); p[3 * i] = a + ue * dx; p[3 * i + 1] = b + ue * (dy + dz); p[3 * i + 2] = qNetz.v[3 * i + 2] + seit * ds; const [r1, g1, b1] = farbton(w); fb.setRGB(r1 / 255, g1 / 255, b1 / 255, T.SRGBColorSpace); c[3 * i] = fb.r; c[3 * i + 1] = fb.g; c[3 * i + 2] = fb.b; }
    let g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('color', new T.BufferAttribute(c, 3)); g.setIndex(new T.BufferAttribute(qNetz.i, 1)); g.computeVertexNormals();
    for (let i = 0; i < S.anzahl; i++) { const m = new T.Mesh(g, qMat), h = new T.Group(); m.rotation.x = Math.PI / 2; m.position.y = S.dicke / 2; m.castShadow = m.receiveShadow = true; h.add(m); h.geometry = g; h.rotation.z = i * 2 * Math.PI / S.anzahl; sz.add(h); qRippen.push(h); }
    const K = erg.K, zp = K.F.map(a => v(...a)), F = K.F.map((a, i) => [a[0] + ue * zp[i][0], a[1] + ue * (zp[i][1] + dz)]), Kn = { ...K, F }, w0 = 2 * Math.PI / S.anzahl, a = new T.Vector3(), b = new T.Vector3(), l = new Float32Array(K.n * S.anzahl * 2); qFaden = new T.InstancedMesh(zyl, garn, Math.max(1, K.n * S.anzahl)); let w = 0;
    for (let i = 0; i < K.n; i++) { const q = G.feld(S, Kn, i), sa = -seit * zp[i][2], sb = -seit * zp[K.nach(i)][2]; for (let j = 0; j < S.anzahl; j++) { const cw = Math.cos(j * w0), s = Math.sin(j * w0), cb = Math.cos((j + 1) * w0), s2 = Math.sin((j + 1) * w0), dreh = (r, [X1, Y1, Z1]) => r.set(X1 * cw - Y1 * s, X1 * s + Y1 * cw, Z1); dreh(a, q[0]); dreh(b, q[1]); a.x -= s * sa; a.y += cw * sa; b.x -= s2 * sb; b.y += cb * sb; l[2 * w] = i * .13; l[2 * w + 1] = .2; legen(qFaden, w++, a, b, 1); } }
    lageAn(qFaden, l); qFaden.frustumCulled = false; qFaden.castShadow = true; sz.add(qFaden); qRing = ue * (hg ? -f.ring : f.ring); sicht();
  };
  // Strichbild der ganzen Lampe für die technische Zeichnung, ohne die Ansicht zu verändern
  raumBild = (b, h) => {
    if (!ring || !faden || W.an || r.getContext().isContextLost()) return ''; const pos = k.position.clone(), zi = c.target.clone(), fov = k.fov, asp = k.aspect, far = k.far, st0 = stil, k0 = kante, pr = r.getPixelRatio(), gr = r.getSize(new T.Vector2()); let url = '';
    try {
      nurBild = { licht: false, einzeln: false, faeden: true, infos: true, ganz: true }; stil = 'strich'; kante = 1; sicht(); kabel.visible = wand.visible = false;
      const z = erg.umriss.map(p => p[1]), H = G.halter(S), u = G.haengt(S) ? Math.min(...z, H.u.v) : Math.min(...z, G.art(S).szene(S).boden), o = Math.max(...z, H.o.b), x = Math.max(...erg.umriss.map(p => p[0])), m = (o + u) / 2; k.clearViewOffset(); k.fov = 10; k.aspect = b / h; k.far = 60000;
      const tn = Math.tan(5 * Math.PI / 180), d = Math.max((Math.cos(.6) * (o - u) / 2 + Math.sin(.6) * x) / tn, x / tn / k.aspect) * 1.06 + x; k.position.set(.58 * d * .825, -.815 * d * .825, m + d * .565); k.lookAt(0, 0, m); k.updateProjectionMatrix(); r.setPixelRatio(1); r.setSize(b, h, false); zeichne3d(); url = r.domElement.toDataURL('image/png');
    } catch (e) { console.error(e); } finally {
      nurBild = null; stil = st0; kante = k0; k.fov = fov; k.aspect = asp; k.far = far; k.position.copy(pos); c.target.copy(zi); k.lookAt(zi); r.setPixelRatio(pr); r.setSize(gr.x, gr.y); versatz(); c.update(); sicht(); zeichne3d();
    } return url;
  };
  // Lampe ins Bild rücken: ganz oder nur der Schirm
  raumEinpassen = () => {
    if (!erg) return; const sc = G.art(S).szene(S), H = G.halter(S), x = Math.max(...erg.umriss.map(p => p[0])); $('ganz').hidden = !sc.rohr; if (W.an) return; einpassen = false;
    const ganz = !sc.rohr || an('ganz'), unten = ganz && !G.haengt(S) ? sc.boden : H.u.v - 60, oben = H.o.b + 20 + (ganz && sc.rohr ? 190 : 0), tn = Math.tan(k.fov * Math.PI / 360), d = Math.max((oben - unten) / 2 / tn * 1.15, x / tn / k.aspect * 1.1) + x * .6, r = k.position.clone().sub(c.target).setZ(0).normalize();
    c.maxDistance = Math.max(2200, d * 1.8); c.target.set(0, 0, (unten + oben) / 2); k.position.set(r.x * d * .93, r.y * d * .93, c.target.z + d * (sc.rohr && ganz ? .2 : .37)); c.update(); male();
  };
  if (innerWidth <= 640) $('infos').setAttribute('aria-pressed', false);      // am Handy verdeckt die Infobox zu viel
  $('infos').onclick = () => { $('infos').setAttribute('aria-pressed', !an('infos')); sicht(); };
  $('stile').prepend(...Object.entries(STILE).map(([i, t]) => { const b = document.createElement('button'); b.textContent = t.name; b.dataset.stil = i; b.onclick = () => { stil = i; try { localStorage.setItem('rippen-stil', i); } catch {} sicht(); }; return b; }));
  $('kante').value = kante; $('kante').oninput = () => { kante = $('kante').valueAsNumber; try { localStorage.setItem('rippen-kante', kante); } catch {} male(); };
  const stilAuf = a => { $('stil').setAttribute('aria-pressed', a); $('stile').hidden = !a; }; stilAuf(false); $('stil').onclick = () => stilAuf(!an('stil'));
  $('ganz').onclick = () => { $('ganz').setAttribute('aria-pressed', !an('ganz')); raumEinpassen(); };
  for (const i of ['licht', 'einzeln', 'faeden']) $(i).onclick = () => { $(i).setAttribute('aria-pressed', !an(i)); sicht(); };
  // Lampe über dem Bedienfeld der Wickelhilfe zeigen
  function versatz() { const w = el.clientWidth, h = el.clientHeight, u = W.an ? $('hilfe').offsetHeight : 0; if (u) k.setViewOffset(w, h, 0, (u - 60) / 2, w, h); else k.clearViewOffset(); k.updateProjectionMatrix(); }
  new ResizeObserver(() => { const w = el.clientWidth, h = el.clientHeight; if (!w || !h) return; r.setSize(w, h); k.aspect = w / h; k.fov = w / h < 1 ? 33 / Math.sqrt(w / h) : 33; versatz(); male(); }).observe(el);
  $('ganz').setAttribute('aria-pressed', true); raumFarben(); if (erg) raumNeu(); if (teile.ring) raumUmfeld(); statikZeigen(); plan_.bildSig = ''; planBald();
}

// ---------- Start ----------
async function start(d) {
  let alt = d; if (!alt?.punkte) try { alt = JSON.parse(localStorage.getItem('rippen-generator')); } catch {}
  const frisch = !d?.punkte; if (alt) S = saeubern(alt);
  zeigeWerte(); werkzeug('punkte'); merken(); projekteLaden().catch(e => { console.error(e); P.bereit = true; listeZeigen(); });
  if (frisch) neuesProjekt.auf(alt ? S : null);                 // jeder Start beginnt mit der Maske, der letzte Stand ist einen Klick entfernt
  try { await G.init(); } catch (e) { console.error(e); $('hinweis').textContent = 'Der Geometriekern lädt in diesem Browser nicht. Bitte Chrome, Edge, Firefox oder Safari aktuell halten.'; return; }
  bereit = true; rechne(); umfeldBauen();
  raum().catch(e => { console.error(e); const l = $('lade'); if (l) l.textContent = 'Keine 3D-Vorschau möglich (WebGL fehlt). Zeichnen und Export gehen trotzdem.'; });
}
window.claude?.hot?.snapshot?.(() => S);
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data);
