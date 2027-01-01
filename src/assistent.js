// Maske „Neues Projekt“: Lampenart, Form, Größe
import * as G from './geo.js';
import { seite } from './bild.js';
import { SOCKEL, BETTEN, BIRNEN, bettMass, neuerStand, artWechseln, gesamt, setzeDurchmesser, setzeSchirm, setzeHoehe, hoehenRegler, skaliere, vorlageAnwenden } from './werte.js';

const el = (t, a = {}, ...k) => { const e = document.createElement(t); for (const [n, w] of Object.entries(a)) n in e && n !== 'list' ? e[n] = w : e.setAttribute(n, w); e.append(...k); return e; };
export function vorlagenBild(v) {
  const f = G.vorlage(v.id, v.a?.[3] ?? 0, v.b?.[3] ?? 0), q = f.punkte.map(p => [p[0] * 60, 100 - p[1] * 100, p[2]]); let k = G.kurve(q, f.zu); if (!f.zu) k = [[0, q[0][1]], ...k, [0, q.at(-1)[1]]];
  return `<svg viewBox="-9 -4 74 108" aria-hidden="true"><path d="M${k.map(p => p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join('L')}Z"/></svg>${v.name}`;
}
// Welches Teil ist für das Druckbett zu groß? (schnelle Prüfung ohne Geometriekern, 3 mm Reserve)
export function zuGross(s) {
  const A = G.art(s), { o, u } = G.halter(s), [x, y] = bettMass(s), xi = z => z <= u.b ? u.x : z >= o.v ? o.x : Math.min(o.x, u.x), m = Math.min(x, y) - 6;
  if (!G.passt([...gesamt(s).form.map(p => [Math.max(p[0], xi(p[1])), p[1]]), [o.x, o.b], [o.hub, o.b], [u.x, u.v], [u.hub, u.v]], x - 3, y - 3)) return 'Rippe';
  if (2 * o.ra > m) return A.namen.obenKurz; if (A.haengt ? 2 * u.ra > m : 2 * (u.ra + 2) > m) return A.namen.untenKurz; if (A.fuss && 2 * A.fuss(s) > m) return A.frei ? 'Fuß' : A.namen.untenKurz; return '';
}
export function einpassen(s) { if (s.fussD && G.art(s).frei) s.fussD = Math.min(s.fussD, Math.floor(Math.min(...bettMass(s).slice(0, 2)) - 6)); for (let i = 0; i < 50 && zuGross(s); i++) { const a = zuGross(s), f = s.fussD; skaliere(s, .98); if (a !== 'Fuß' && f) s.fussD = f; } }

export function assistent(dlg, { fertig, weiter, projekte }) {
  const q = i => dlg.querySelector(i); let N = null, schritt = 0, zeichnen = false, faktor = 1, name = '', eigenerName = false;
  const TITEL = ['Lampenart', 'Form', 'Größe'];
  const namen = () => `${G.art(N).name} ${zeichnen ? 'eigene Form' : G.VORLAGEN.find(v => v.id === N.tpl)?.name || ''}`.trim();
  const bild = () => { q('#a-bild').innerHTML = seite(N, { masse: true }); const gross = zuGross(N), ok = !gross || (zeichnen && gross === 'Rippe'); q('#a-passt').textContent = N.bett === 'ohne' ? 'Ohne Druckbett-Begrenzung.' : ok ? 'Alle Teile passen aufs Druckbett.' : `Für das Druckbett zu groß: ${gross}.`; q('#a-passt').className = ok ? '' : 'rot'; const k = q('#a-ein'); if (k) k.hidden = ok; };
  const basis = f => { const t = { tpl: N.tpl, a: N.a, b: N.b, bauch: N.bauch, bett: N.bett, bettX: N.bettX, bettY: N.bettY, bettZ: N.bettZ, anzahl: N.anzahl, birneD: N.birneD, birneL: N.birneL, sArt: N.sArt }, typ = N.typ; N = neuerStand(typ); Object.assign(N, t); vorlageAnwenden(N); if (f !== 1) skaliere(N, f); faktor = f; };
  const zahl = (text, eh, wert, min, max, st, tun) => { const i = el('input', { type: 'number', min, max, step: st, value: Math.round(wert), id: 'a-' + text.replace(/\W/g, '') }), z = el('div', { className: 'r' }, el('label', { htmlFor: i.id }, text + ' ', el('span', {}, eh)), i); i.onchange = () => { if (Number.isFinite(i.valueAsNumber)) tun(Math.min(max, Math.max(min, i.valueAsNumber))); zeige(); }; return z; };
  const regler = (k, text, min, max, st = 1) => { const i = el('input', { type: 'range', min, max, step: st, value: N[k], id: 'a-' + k }), o = el('output', {}, String(N[k])); i.oninput = () => { N[k] = i.valueAsNumber; o.textContent = N[k]; vorlageAnwenden(N); bild(); }; return el('div', { className: 'a-regler' }, el('label', { htmlFor: i.id }, text), o, i); };
  const auswahl = (text, l, wert, tun) => { const s = el('select', { id: 'a-' + text.replace(/\W/g, '') }, ...l.map(([v, n]) => new Option(n, v, false, v === wert))); s.onchange = () => { tun(s.value); zeige(); }; return el('div', { className: 'w' }, el('label', { htmlFor: s.id }, text), s); };
  const seiten = [
    () => [el('div', { className: 'karten' }, ...G.ARTEN.map(a => { const s = neuerStand(a.id), g = gesamt(s), b = el('button', { type: 'button' }); b.setAttribute('aria-pressed', a.id === N.typ); b.innerHTML = `${seite(s)}<b>${a.name}</b><small>${a.birne.name}, Ø ${Math.round(g.d / 10)} × ${Math.round(g.h / 10)} cm</small>`; b.onclick = () => { artWechseln(N, a.id); basis(1); zeige(); }; return b; }))],
    () => {
      const v = G.VORLAGEN.find(x => x.id === N.tpl), g = el('div', { className: 'vorlagen' }, ...G.VORLAGEN.map(x => { const b = el('button', { type: 'button' }); b.innerHTML = vorlagenBild(x); b.setAttribute('aria-pressed', !zeichnen && x.id === N.tpl); b.onclick = () => { zeichnen = false; N.tpl = x.id; N.a = x.a?.[3] ?? 0; N.b = x.b?.[3] ?? 0; N.bauch = 0; vorlageAnwenden(N); zeige(); }; return b; }));
      const z = el('button', { type: 'button', className: 'a-frei' }, el('b', {}, 'Selbst zeichnen'), el('small', {}, 'Nach dem Anlegen freihand oder als Linienzug auf der Zeichenfläche')); z.setAttribute('aria-pressed', zeichnen); z.onclick = () => { zeichnen = true; zeige(); };
      const l = [g, z]; if (!zeichnen) { if (v?.a) l.push(regler('a', v.a[0], v.a[1], v.a[2])); if (v?.b) l.push(regler('b', v.b[0] + ' %', v.b[1], v.b[2])); l.push(regler('bauch', 'Schwerpunkt', -60, 60)); } return l;
    },
    () => {
      const g = gesamt(N), A = G.art(N), gr = el('div', { className: 'dreier' }, ...[[.75, 'Klein'], [1, 'Standard'], [1.25, 'Groß']].map(([f, t]) => { const b = el('button', { type: 'button' }, t); b.setAttribute('aria-pressed', faktor === f); b.onclick = () => { basis(f); zeige(); }; return b; }));
      const ein = el('button', { type: 'button', id: 'a-ein' }, 'Auf Druckbett verkleinern'); ein.onclick = () => { einpassen(N); faktor = 0; zeige(); };
      const nm = el('input', { type: 'text', maxLength: 60, id: 'a-name', value: eigenerName ? name : namen(), autocomplete: 'off' }); nm.oninput = () => { name = nm.value; eigenerName = !!nm.value.trim(); };
      const birne = BIRNEN.find(b => b[0] === `${N.birneD}x${N.birneL}`)?.[0] || 'eigen';
      const l = [gr, zahl('Durchmesser', 'mm', g.d, 120, 640, 1, x => { setzeDurchmesser(N, x); faktor = 0; }), zahl('Schirmhöhe', 'mm', g.schirm, 70, 420, 1, x => { setzeSchirm(N, x); faktor = 0; })];
      if (hoehenRegler(N)) l.push(zahl('Gesamthöhe', 'mm', g.h, 130, 2200, 1, x => { setzeHoehe(N, x); faktor = 0; }));
      if (A.sockelwahl) l.push(auswahl('Sockel', SOCKEL, N.sArt, v => { N.sArt = v; }));
      l.push(zahl('Anzahl Rippen', '', N.anzahl, 3, 16, 1, x => { N.anzahl = Math.round(x); }), auswahl('Birne', BIRNEN.filter(b => b[0] !== 'eigen' || birne === 'eigen'), birne, v => { if (v !== 'eigen') [N.birneD, N.birneL] = v.split('x').map(Number); }), auswahl('Druckbett', BETTEN.filter(b => b[0] !== 'eigen'), N.bett, v => { N.bett = v; }), ein, el('div', { className: 'a-name' }, el('label', { htmlFor: 'a-name' }, 'Projektname'), nm)); return l;
    }];
  function zeige() {
    q('#a-titel').textContent = `${schritt + 1}. ${TITEL[schritt]}`; q('#a-schritte').replaceChildren(...TITEL.map((t, i) => { const b = el('button', { type: 'button', disabled: i > schritt }, `${i + 1} ${t}`); if (i === schritt) b.setAttribute('aria-current', 'step'); b.onclick = () => { schritt = i; zeige(); }; return el('li', {}, b); }));
    const fokus = document.activeElement?.id; q('#a-inhalt').replaceChildren(...seiten[schritt]()); if (fokus?.startsWith('a-')) document.getElementById(fokus)?.focus();
    q('#a-zurueck').hidden = !schritt; q('#a-weiter').textContent = schritt === 2 ? 'Projekt anlegen' : 'Weiter'; bild();
  }
  q('#a-zurueck').onclick = () => { schritt--; zeige(); q('#a-inhalt').scrollTop = 0; };
  q('#a-weiter').onclick = () => { if (schritt < 2) { schritt++; zeige(); q('#a-inhalt').scrollTop = 0; return; } dlg.close(); fertig(N, (eigenerName ? name : namen()).trim(), zeichnen); };
  q('#a-letztes').onclick = () => { dlg.close(); weiter?.(); }; q('#a-projekte').onclick = () => { dlg.close(); projekte(); };
  return { auf(alt) { N = neuerStand(alt?.typ || 'tisch'); if (alt) { N.bett = alt.bett; N.bettX = alt.bettX; N.bettY = alt.bettY; N.bettZ = alt.bettZ; } schritt = 0; zeichnen = false; faktor = 1; eigenerName = false; q('#a-letztes').hidden = !alt; if (alt) q('#a-letztes').textContent = alt.pname ? `Weiter mit „${alt.pname}“` : 'Weiter mit letztem Stand'; zeige(); dlg.showModal(); q('#a-weiter').focus({ focusVisible: false }); q('#a-inhalt').scrollTop = 0; } };
}
