import { stabil } from './fem.js';
onmessage = e => { let r = null; try { r = stabil(e.data); } catch (x) { console.error(x); } postMessage({ id: e.data.id, r }); };
