import { cp, mkdir, rm } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
const require=createRequire(import.meta.url), root=dirname(require.resolve('pdfjs-dist/package.json'));
await rm('dist',{recursive:true,force:true});await mkdir('dist/vendor',{recursive:true});
for(const f of ['index.html','style.css','core.js','office.js','projection.js','historical-import.js','projection-layout.js','app.js','vault.js','session.js']) await cp(f,join('dist',f));
for(const f of ['pdf.min.mjs','pdf.worker.min.mjs']) await cp(join(root,'build',f),join('dist/vendor',f));
for(const dir of ['cmaps','standard_fonts','wasm']) await cp(join(root,dir),join('dist/vendor',dir),{recursive:true});
await cp(join(root,'LICENSE'),'dist/vendor/PDFJS-LICENSE.txt');
