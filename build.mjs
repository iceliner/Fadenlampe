// Packt src/ in eine einzige index.html, die ohne Server und ohne Internet läuft.
import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';

const gemeinsam = { bundle: true, minify: true, format: 'esm', write: false, target: 'es2022', legalComments: 'none', external: ['module', 'fs', 'path', 'url'], alias: { three: './src/vendor/three.module.min.js' } };
const pack = async o => (await build({ ...gemeinsam, ...o })).outputFiles[0].text;

const worker = await pack({ entryPoints: ['src/worker.js'] });
let app = readFileSync('src/app.js', 'utf8');
const aufruf = "new Worker('./worker.js', { type: 'module' })";
if (!app.includes(aufruf)) throw Error('Aufruf des Workers in src/app.js nicht gefunden');
app = app.replace(aufruf, () => `new Worker(URL.createObjectURL(new Blob([${JSON.stringify(worker)}], { type: 'text/javascript' })), { type: 'module' })`);
const js = (await pack({ stdin: { contents: app, resolveDir: 'src', sourcefile: 'app.js' } })).replace(/<\/script/gi, '<\\/script');

const html = readFileSync('src/index.html', 'utf8')
  .replace('<link rel="stylesheet" href="./schrift.css">', () => `<style>${readFileSync('src/schrift.css', 'utf8')}</style>`)
  .replace(/<script type="importmap">.*?<\/script>\s*/s, '')
  .replace('<script type="module" src="./app.js"></script>', () => `<script type="module">${js}</script>`);
if (/(src|href)="\.\//.test(html.split('<script type="module">')[0])) throw Error('In src/index.html ist noch eine Datei verlinkt, die nicht eingebettet wurde');
writeFileSync('index.html', html);
console.log(`index.html geschrieben, ${(html.length / 1048576).toFixed(1)} MB`);
