// Nur echte, kaufbare Wolle. Kauni Wool 8/2: 100 % Wolle, 150 g = ca. 600 m.
// Farben, Reihenfolge und Anteile sind aus den Strickproben des Herstellers abgelesen (ein Farbdurchlauf, 14 Stützstellen).
// Lieferbar und Preise geprüft am 01.01.2027 auf kauni.com. Neue Farbe: Zeile ergänzen, Farben als Hexwerte in Laufrichtung.
export const STAND = '01.01.2027';
const SHOP = 'https://kauni.com/shop/';
export const GARNE = [
  { id: 'EA', name: 'Mauve, Violett, Limette, Petrol', preis: 13.5, farben: '5e5c64 7d616d 8b636f 845a6d 6a4562 5c395b 5c3d55 786451 959251 9ca44e 88954d 5d6c50 455651 3b4d50' },
  { id: 'EB', name: 'Orange, Gelb, Braun, Grau', preis: 12.95, farben: 'd3712a dc7014 e48616 e9951a eb9b1d ea9b1d bc8231 8a653d 745941 6c533f 68503d 736151 a49d93 c1bfb7' },
  { id: 'EC', name: 'Hellgrau, Schwarz', preis: 12.95, farben: 'cecfc8 cbcdc7 c1c5c1 979d9c 4a5051 1e2221 1e2221 212524 212524 252929 353a3a 6f7676 d4d7cf e3e5db' },
  { id: 'EE', name: 'Pink, Rosa, Creme', preis: 12.95, farben: 'f82e69 fa568b fc72a5 fc7aab fc7dae fb81b2 fb89b8 fba4c4 fccbd6 fde3e0 fdeee4 fdf2e3 fcebdc f592a3' },
  { id: 'EG', name: 'Beere, Pink, Flieder', preis: 12.95, farben: '904261 b04876 e8539f f859b3 fa52b4 fa53b8 fa56bb f36fc1 d88bcc c497cf bb9bce b397c8 9f7faa 7c506c' },
  { id: 'EK', name: 'Gelb, Grün, Tannengrün', preis: 12.95, farben: '717c46 d2c84d fcf253 fcf153 f9ec4e e9e14d cbd24e a9c04a a0b947 9ab245 89a041 6c813d 415134 2f3b2a' },
  { id: 'EL', name: 'Nachtblau, Kobalt, Aubergine', preis: 12.95, farben: '463d5a 42405a 41425c 3b4876 32539c 2e58ae 2b59b4 3153a9 443e7c 492c5a 49244d 492248 44294a 40344f' },
  { id: 'EU', name: 'Rot, Gelb, Orange', preis: 12.95, farben: 'ae2117 bb3a1d d06e28 e2a331 e9b532 eaaf30 ea9c2b e88326 e46b23 dd5c21 d14a1e c1321a b42117 b01d17' },
  { id: 'EX', name: 'Violett, Orange, Rot, Limette', preis: 13.5, farben: '9e9b4c 795b5e 724764 8c504d e67b30 fc8d20 fc8121 fa5620 f22822 ef3224 e1592c caa93f bed44d b2c54c' },
  { id: 'EZ', name: 'Türkis, Blau, Petrol', preis: 12.95, farben: '0db8af 0dcdc1 0dd0c9 0ebdd2 25b2d9 4aacdc 50a5d6 3a839e 276774 1f5861 1c545b 195056 0b6969 0c968e' },
  { id: 'AA', name: 'Weiß, einfarbig', preis: 10.55, farben: 'ece8dd' }
].map(g => ({ ...g, farben: g.farben.split(' ').map(f => '#' + f), url: SHOP + (g.id === 'AA' ? 'pure-wool-yarn/solid-colour-wool-yarn/classic-wool-yarn-8-2/wool-yarn-solid-colour-aa-white/' : `gradient-colour-wool-yarn/gradient-wool-yarn-8-2/wool-yarn-gradient-colour-${g.id.toLowerCase()}/`) }));
export const LAUF = 600, GRAMM = .25, DICKE = 1;              // m je Knäuel, g je m, Fadendicke in mm (geschätzt)
export const garnStart = { wGarn: 'AA', wRapport: 60, wStart: 0 };
export const garn = s => GARNE.find(g => g.id === s.wGarn) || GARNE.at(-1);
export const garnSaeubern = (s, o) => { s.wGarn = GARNE.some(g => g.id === o.wGarn) ? o.wGarn : 'AA'; };
export const garnName = s => `Kauni ${garn(s).id === 'AA' ? 'Wool' : 'Effektgarn'} 8/2, Farbe ${garn(s).id} (${garn(s).name})`;
export const verlaufCss = g => g.farben.length < 2 ? g.farben[0] : `linear-gradient(90deg,${[...g.farben, g.farben[0]].join(',')})`;
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
// Farbband mit n Bildpunkten über einen Farbdurchlauf, RGBA, nahtlos wiederholbar
export function farbband(s, n = 1024) {
  const F = garn(s).farben.map(rgb), k = F.length, d = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) { const x = ((i + .5) / n + s.wStart / 100) * k, a = Math.floor(x), t = x - a, p = F[a % k], q = F[(a + 1) % k]; d.set([...p.map((c, j) => Math.round(c + (q[j] - c) * t)), 255], i * 4); }
  return d;
}
