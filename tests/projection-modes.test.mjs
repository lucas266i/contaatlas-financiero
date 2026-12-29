import {test} from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import fs from 'node:fs';
const ctx=vm.createContext({console,structuredClone,Date,TextEncoder,TextDecoder,Blob,safe:String});
for(const f of ['core.js','office.js','projection.js','projection-layout.js'])vm.runInContext(fs.readFileSync(new URL('../'+f,import.meta.url),'utf8'),ctx,{filename:f});
const run=x=>vm.runInContext(x,ctx);
run("var company={meta:{nombre:'Escenario de prueba',actual:'2026',anterior:'2025'},values:{},projectionHistory:{}}; var p=projDefaults(); p.year=2026; Object.assign(p.fields,{revenue:1000000000,capital:10000000});");
function verify(r){assert.deepEqual(Array.from(r.errors),[]);assert.equal(r.a.act,r.a.pyp);assert.equal(r.a.neto,r.a.utilpat);assert(r.checks.every(x=>x[1]));}
test('automatic derives assets from equity, liabilities by difference, and distributes exactly',()=>{
 const r=run('projectionCalculate(company,p)');verify(r);assert.equal(r.a.neto,110500000);assert.equal(r.a.pat,120500000);assert.equal(r.a.act,365152000);assert.equal(r.a.pas,244652000);assert(r.a.ac/r.a.act>=.68&&r.a.ac/r.a.act<=.75);assert(r.a.pnc/r.a.pas>=.68&&r.a.pnc/r.a.pas<=.75);
});
test('100 pesos at 33% yields 303 pesos assets; conservative rounding keeps valid proportions',()=>{
 const r=run('var small=structuredClone(p);small.unit=1;small.fields.revenue=0;small.fields.capital=100;projectionCalculate(company,small)');verify(r);assert.equal(r.a.pat,100);assert.equal(r.a.act,303);assert.equal(r.a.pas,203);
});
test('all edited limits maintain structure after rounding',()=>{
 for(let e of [30,33,35])for(let a of [68,75])for(let l of [68,75]){
 const r=run('var q=structuredClone(p);Object.assign(q.fields,{equityShare:'+e+',currentAssetShare:'+a+',nonCurrentLiabShare:'+l+'});projectionCalculate(company,q)');verify(r);assert(r.a.pat*100>=r.a.act*30&&r.a.pat*100<=r.a.act*35);
 }
});
test('invalid auto input and nonpositive equity are blocked without changing original inputs',()=>{
 assert(run('var q=structuredClone(p);q.fields.equityShare=29;projectionCalculate(company,q).errors.length')>0);
 assert(run('q=structuredClone(p);q.fields.revenue=0;q.fields.capital=0;projectionCalculate(company,q).errors.length')>0);
 assert(run('q=structuredClone(p);q.fields.revenue=0;q.fields.capital=1000;projectionCalculate(company,q).errors.length')>0);
});
run("var manual=projDefaults();manual.mode='manual';manual.year=2026;for(let d of inputs)manual.manual[d.id]=0;Object.assign(manual.manual,{ventas:100000,material:60000,renta:10000,cap:20000,caja:70000,prove:20000});");
test('manual uses actual entered amounts, without automatic percentages, and transfers profit',()=>{
 const r=run('projectionCalculate(company,manual)');verify(r);assert.equal(r.a.neto,30000);assert.equal(r.a.utilpat,30000);assert.equal(r.a.pat,50000);assert.equal(r.a.act,70000);assert.equal(r.a.pas,20000);assert.equal(r.a.pnc,0);assert.equal(r.a.ac,70000);assert.equal(r.a.renta,10000);
 assert.equal(run('projectionState({projection:manual}).manual.caja'),70000);
 assert.equal(run('projectionState({projection:{mode:"pct"}}).mode'),'pct');
});
test('manual shows real imbalance and incomplete entry; export remains blocked',()=>{
 const r=run('var m=structuredClone(manual);m.manual.caja=69000;m.manual.bancos=null;projectionCalculate(company,m)');assert(r.errors.length>=2);assert.equal(r.a.act-r.a.pyp,-1000);
 assert(run('projectionOutput(projectionCalculate(company,m))').includes('Diferencia por conciliar'));
 assert(run('projectionExportBar(projectionCalculate(company,m))').includes(' disabled'));
 assert.throws(()=>run('projectionWorkbook(company,projectionCalculate(company,m))'));
 assert(!run('projectionExportBar(projectionCalculate(company,manual))').includes(' disabled'));
});
test('both modes export real Office documents, formulas, validation and original layouts',async()=>{
 for(const mode of ['p','manual']){
  const r=run('projectionCalculate(company,'+mode+')');verify(r);
  const x=await run('unzip(projectionWorkbook(company,projectionCalculate(company,'+mode+')))'), xml=new TextDecoder();
  const texts=Object.fromEntries(Object.entries(x).map(([k,v])=>[k,xml.decode(v)]));
  assert(texts['xl/workbook.xml'].includes('BALANCE GENERAL'));assert(texts['xl/workbook.xml'].includes('ESTADO DE RESULTADOS'));
  assert(texts['xl/worksheets/sheet1.xml'].includes('<f>'));assert(texts['xl/worksheets/sheet2.xml'].includes('DIFERENCIA ECUACIÓN CONTABLE'));assert(texts['xl/worksheets/sheet5.xml'].includes('TODAS LAS VALIDACIONES'));
  assert(texts['xl/worksheets/sheet6.xml'].includes(mode==='p'?'ROUNDUP':'m_')||mode==='manual'&&texts['xl/worksheets/sheet3.xml'].includes('m_ventas'));
  assert(!texts['xl/worksheets/sheet6.xml'].includes('@'));
  const w=await run('unzip(projectionWordReport(company,projectionCalculate(company,'+mode+')))');assert(xml.decode(w['word/document.xml']).includes('ESTADO DE SITUACIÓN FINANCIERA COMPARATIVO'));
  const report=run('projectionReportData(company,projectionCalculate(company,'+mode+'))');assert.equal(report.check,0);assert.equal(report.sections.length,2);
 }
});
