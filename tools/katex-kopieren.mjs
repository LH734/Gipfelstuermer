// Kopiert die benötigten KaTeX-Dateien aus node_modules nach lib/katex (nur woff2-Schriften).
import { cpSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
const q = 'node_modules/katex/dist', z = 'lib/katex';
rmSync(z, { recursive: true, force: true });
mkdirSync(`${z}/fonts`, { recursive: true });
mkdirSync(`${z}/contrib`, { recursive: true });
for (const f of ['katex.min.js', 'katex.min.css', 'LICENSE']) cpSync(`${q}/${f}`.replace('dist/LICENSE', 'LICENSE'), `${z}/${f}`);
cpSync(`${q}/contrib/auto-render.min.js`, `${z}/contrib/auto-render.min.js`);
for (const f of readdirSync(`${q}/fonts`)) if (f.endsWith('.woff2')) cpSync(`${q}/fonts/${f}`, `${z}/fonts/${f}`);
console.log('KaTeX nach', z, 'kopiert');
