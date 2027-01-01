import { bewerte, kalibriere } from './statik.js';
onmessage = e => { let r = null; const d = e.data; try { r = d.messen ? kalibriere(d, d.messen, d.mm) : bewerte(d); } catch (x) { console.error(x); } postMessage({ id: d.id, r }); };
