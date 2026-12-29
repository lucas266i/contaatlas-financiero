import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const ctx=vm.createContext({console,structuredClone,Date,TextEncoder,TextDecoder,Blob, safe:String});
for(const f of ['core.js','projection.js','projection-layout.js'])vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ctx,{filename:f});
const run=x=>vm.runInContext(x,ctx);
run("var company={meta:{actual:'2026',anterior:'2025'},values:{},projectionHistory:{}}; var p=projDefaults(); p.mode='pct'; p.year=2026; Object.assign(p.fields,{revenue:1000000000,assets:100000000,capital:10000000});");
test('fixed goal conflict exposes the exact deficit without modifying any inputs',()=>{
 const r=run('projectionCalculate(company,p)'),d=run('projectionResolution(projectionCalculate(company,p))');
 assert(r.errors.length>0);assert.equal(r.calc.assetBudget,100000000);assert.equal(r.calc.cap,10000000);
 assert.equal(r.calc.neto,110500000);assert.equal(r.calc.pat,120500000);assert.equal(d.shortfall,20500000);
 assert.equal(d.capacity,90000000);assert.equal(d.minAssets,120500000);
 assert.equal(run('p.fields.costRate'),65);assert.equal(run('p.fields.assets'),100000000);
 assert(run('projectionResolutionPanel(projectionCalculate(company,p))').includes('Resultado neto máximo compatible'));
});
test('optional cost simulation reconciles fixed asset, capital and original revenue',()=>{
 const d=run('projectionResolution(projectionCalculate(company,p))');assert(d.alternative);
 const x=run('var candidate=structuredClone(p);candidate.fields.costRate=projectionResolution(projectionCalculate(company,p)).alternative.rate;projectionCalculate(company,candidate)');
 assert.deepEqual(Array.from(x.errors),[]);assert.equal(x.a.act,100000000);assert.equal(x.a.cap,10000000);assert.equal(x.a.ing,1000000000);
 assert.equal(x.a.act,x.a.pas+x.a.pat);assert(x.a.pas>=0);assert.equal(x.a.neto,x.a.utilpat);assert.equal(x.a.neto,d.alternative.net);
 assert.equal(run('p.fields.costRate'),65);
});
test('a valid projection is preserved without adjustment',()=>{
 const r=run('var q=structuredClone(p);q.fields.assets=400000000;projectionCalculate(company,q)');
 assert.deepEqual(Array.from(r.errors),[]);assert.equal(r.a.act,400000000);assert.equal(r.a.neto,110500000);assert.equal(r.a.pat+r.a.pas,r.a.act);
 assert.equal(run('projectionResolutionPanel(projectionCalculate(company,q))'),'');
});
test('if opening equity exceeds assets no automatic cost or capital adjustment is offered',()=>{
 const d=run('var bad=structuredClone(p);bad.fields.capital=200000000;projectionResolution(projectionCalculate(company,bad))');
 assert(d.capacity<0);assert.equal(d.alternative,null);assert.equal(run('bad.fields.capital'),200000000);
});
test('explicit current asset amount respects rounded accounting totals',()=>{
 const r=run('var z=structuredClone(q);z.acMethod="amount";z.fields.currentAssets=400000499;projectionCalculate(company,z)');
 assert.deepEqual(Array.from(r.errors),[]);assert.equal(r.a.ac,400000000);assert.equal(r.a.anc,0);assert.equal(r.a.act,400000000);
});
