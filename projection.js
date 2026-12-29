/* Planned financial scenario, isolated from factual ledger and certificates. */
const projectionGroups = [
 {id:'costSplit',label:'Distribución del costo total',target:'costBudget',items:[['material','Material directo',60],['mano','Mano de obra directa',30],['indirecto','Costos indirectos / materiales indirectos',10]]},
 {id:'adminSplit',label:'Gastos de administración',target:'adminBudget',items:ga.map((n,i)=>['ga'+i,n,[40,12,5,10,4,6,1,5,5,4,8][i]])},
 {id:'salesSplit',label:'Gastos de ventas',target:'salesBudget',items:gv.map((n,i)=>['gv'+i,n,[35,8,3,4,5,1,6,12,8,18][i]])},
 {id:'otherExpSplit',label:'Otros gastos',target:'otherExpenseBudget',items:[['interes','Intereses y gastos financieros',60],['comision','Comisiones y demás gastos',20],['otroga','Otros gastos',20]]},
 {id:'otherIncSplit',label:'Otros ingresos',target:'otherIncomeBudget',items:[['inting','Ingresos financieros',60],['otrosing','Otros ingresos',40]]},
 {id:'opSplit',label:'Distribución de gastos operacionales (modo indicadores)',target:'opBudget',mode:'ratio',items:[['adminBudget','Administración',70],['salesBudget','Ventas',30]]},
 {id:'assetSplit',label:'Activo total',target:'assetBudget',mode:'pct',items:[['acBudget','Activo corriente',68],['ancBudget','Activo no corriente',32]]},
 {id:'acSplit',label:'Activo corriente',target:'acBudget',items:[['cashBudget','Disponible / efectivo',50],['invcp','Inversiones corrientes',2],['clientes','Clientes',25],['anticipos','Anticipos entregados',4],['taxact','Impuestos a favor',3],['socios','Cuentas por cobrar a socios',0],['deud','Otros deudores',1],['invBudget','Inventarios',15]]},
 {id:'cashSplit',label:'Disponible (efectivo)',target:'cashBudget',items:[['bancos','Bancos',72],['caja','Caja',28]]},
 {id:'inventorySplit',label:'Inventarios',target:'invBudget',items:[['mat','Materiales',60],['rep','Repuestos',25],['otinv','Otros inventarios',15]]},
 {id:'ancSplit',label:'Activo no corriente',target:'ancBudget',items:[['ppeBudget','Propiedad, planta y equipo neto',70],['clientelp','Cuentas por cobrar largo plazo',8],['invlp','Inversiones no corrientes',8],['diferidos','Otros activos / diferidos',4],['valoract','Otros activos / valorización',0],['intang','Intangibles',10]]},
 {id:'ppeSplit',label:'Propiedad, planta y equipo bruto',target:'ppeGross',items:[['terrenos','Terrenos',20],['edif','Edificaciones',30],['maquina','Maquinaria y equipo',25],['oficina','Equipo de oficina',8],['computo','Equipo de cómputo y comunicación',7],['transporte','Flota y equipo de transporte',10]]},
 {id:'liabSplit',label:'Pasivo total',target:'liabBudget',items:[['pcBudget','Pasivo corriente',30],['pncBudget','Pasivo no corriente',70]]},
 {id:'pcSplit',label:'Pasivo corriente',target:'pcBudget',items:[['pagare','Pagarés',12],['tarjeta','Tarjetas y otros créditos',3],['prove','Proveedores',32],['comercial','Cuentas por pagar comerciales',12],['costopagar','Costos y gastos por pagar',8],['ret','Retenciones',4],['nomina','Aportes de nómina',3],['acreedor','Otros acreedores',3],['iva','Impuestos por pagar',8],['salarios','Salarios',4],['prestac','Prestaciones sociales',5],['provprest','Provisiones de prestaciones',1],['provtax','Provisiones de impuestos',3],['anticrec','Anticipos recibidos',2]]},
 {id:'pncSplit',label:'Pasivo no corriente',target:'pncBudget',items:[['deudalp','Obligaciones financieras largo plazo',80],['otroplp','Otros pasivos no corrientes',20]]}
];
const projGroupById=Object.fromEntries(projectionGroups.map(g=>[g.id,g]));
const projMoneyFields=[['revenue','Ingresos netos proyectados (COP)',null],['assets','Activo total objetivo (COP)',null],['currentAssets','Activo corriente objetivo (COP)',null],['capital','Capital inicialmente aportado / pagado (COP)',null],['reserves','Reservas (COP)',0],['premium','Prima de emisión (COP)',0],['retained','Resultados acumulados de ejercicios anteriores (COP)',0],['otherEquity','Otros componentes del patrimonio (COP)',0]];
const projRateFields=[['costRate','Costo de ventas / ingresos (%)',65],['adminRate','Administración / ingresos (%)',12],['salesRate','Ventas / ingresos (%)',5],['otherExpRate','Otros gastos / ingresos (%)',2],['otherIncRate','Otros ingresos / ingresos (%)',1],['taxRate','Provisión de renta / utilidad antes de impuestos (%)',35],['deprRate','Depreciación acumulada / PPE neto (%)',0]];
const projTargetFields=[['grossTarget','Margen bruto objetivo (%)',35],['opTarget','Margen operacional objetivo (%)',18],['netTarget','Margen neto objetivo (%)',10],['debtTarget','Endeudamiento objetivo (%)',50],['currentTarget','Razón corriente objetivo (veces)',2],['otherBaseRate','Base común otros ingresos y gastos / ingreso (%)',1]];
const projAutoFields=[['equityShare','Patrimonio / activo total (%)',33],['currentAssetShare','Activo corriente / activo total (%)',68],['nonCurrentLiabShare','Pasivo no corriente / pasivo total (%)',70]];
const projAllFields=[...projMoneyFields,...projRateFields,...projTargetFields,...projAutoFields];
const projModes={equity:'Automático desde patrimonio',manual:'Manual: cuenta por cuenta',pct:'Activo objetivo fijo',ratio:'Por indicadores objetivo'};
const manualBounds=d=>d.id==='dep'?[-1e13,0]:['retenida','valorp','ori','renta'].includes(d.id)?[-1e13,1e13]:[0,1e13];
const projDefaults=()=>({mode:'equity',manual:Object.fromEntries(inputs.map(d=>[d.id,null])),acMethod:'pct',year:new Date().getFullYear(),unit:1000,history:'auto',fields:Object.fromEntries(projAllFields.map(([k,l,v])=>[k,v])),weights:Object.fromEntries(projectionGroups.map(g=>[g.id,Object.fromEntries(g.items.map(([id,l,w])=>[id,w]))]))});
function projectionState(c){let d=projDefaults(),p=c.projection;if(!p||typeof p!=='object')p={};return {mode:Object.hasOwn(projModes,p.mode)?p.mode:d.mode,manual:Object.fromEntries(inputs.map(d=>[d.id,validNumber(p.manual?.[d.id])?p.manual[d.id]:null])),acMethod:p.acMethod==='amount'?'amount':'pct',year:Number.isInteger(p.year)?p.year:d.year,unit:[1,1000].includes(p.unit)?p.unit:d.unit,history:['auto','0','1','none'].includes(p.history)||/^year:\d{4}$/.test(p.history||'')?p.history:'auto',fields:Object.fromEntries(projAllFields.map(([k])=>[k,typeof p.fields?.[k]==='number'&&Number.isFinite(p.fields[k])?p.fields[k]:p.fields?.[k]===null?null:d.fields[k]])),weights:Object.fromEntries(projectionGroups.map(g=>[g.id,Object.fromEntries(g.items.map(([id])=>[id,typeof p.weights?.[g.id]?.[id]==='number'&&Number.isFinite(p.weights[g.id][id])?p.weights[g.id][id]:p.weights?.[g.id]?.[id]===null?null:d.weights[g.id][id]]))]))}}
// Historical comparison may use the actual ledger, or independently captured statements by year.
// A captured statement is authoritative for that side: no silent merge of unrelated source balances.
function projectionHistoryYears(c,p){
 const allowed=y=>Number.isInteger(Number(y))&&Number(y)>=1900&&Number(y)<p.year;
 return [...new Set([p.year-1,...Object.keys(c.projectionHistory||{}),c.meta?.actual,c.meta?.anterior,...(/^year:\d{4}$/.test(p.history)?[p.history.slice(5)]:[])].filter(allowed).map(Number))].sort((a,b)=>b-a);
}
function projectedHistory(c,p){
 const eligible=[0,1].filter(i=>{let n=Number(c.meta?.[i?'anterior':'actual']);return Number.isInteger(n)&&n>=1900&&n<p.year});
 const hasLedger=i=>inputs.some(d=>validNumber(c.values?.[d.id]?.[i]))||Object.keys(c.reportedHistory?.[c.meta?.[i?'anterior':'actual']]||{}).length>0;
 const years=projectionHistoryYears(c,p);
 let year=p.history==='none'?null:p.history.startsWith('year:')?Number(p.history.slice(5)):['0','1'].includes(p.history)?(eligible.includes(Number(p.history))?Number(c.meta[Number(p.history)?'anterior':'actual']):null):years.find(y=>!!c.projectionHistory?.[y]?.bs||!!c.projectionHistory?.[y]?.pl||eligible.some(i=>Number(c.meta[i?'anterior':'actual'])===y&&hasLedger(i)))??(years.includes(p.year-1)?p.year-1:years[0]);
 if(!Number.isInteger(year)||year<1900||year>=p.year)return {year:null,vals:{},index:null,reported:[],warnings:[],sources:{},details:{},totals:{}};
 const idx=eligible.find(i=>Number(c.meta[i?'anterior':'actual'])===year),capture=c.projectionHistory?.[year]||{},details={},totals={},sources={};
 for(let [kind,ds] of [['bs',bs],['pl',projectedPL]]){
   const doc=capture[kind];
   sources[kind]=doc?'Documento importado':idx!==undefined&&hasLedger(idx)?'Expediente contable':'Sin datos';
   for(let d of ds){
     if(!d.expr){let n=doc?doc.details?.[d.id]:idx!==undefined?c.values?.[d.id]?.[idx]:null;if(validNumber(n))details[d.id]=n;}
     else {let rec=doc?doc.totals?.[d.id]:idx!==undefined?c.reportedHistory?.[year]?.[d.id]:null;if(validNumber(rec?.value))totals[d.id]=rec.value;}
   }
 }
 const lookup=Object.fromEntries([...bs,...projectedPL].map(d=>[d.id,d])),vals={},reported=[],warnings=[];
 function resolve(id){
   if(Object.hasOwn(vals,id))return vals[id];let d=lookup[id];if(!d)return null;
   if(!d.expr)return vals[id]=validNumber(details[id])?details[id]:null;
   let deps=d.expr.match(/[a-z][a-z0-9]*/g),numbers=deps.map(resolve),calc=null;
   if(numbers.every(validNumber)){let terms=d.expr.match(/[+-]?[a-z][a-z0-9]*/g);calc=round(terms.reduce((sum,t)=>sum+(t[0]==='-'?-1:1)*vals[t.replace(/^[+-]/,'')],0))}
   if(validNumber(totals[id])){
      reported.push(id);
      if(validNumber(calc)&&Math.abs(calc-totals[id])>.01)warnings.push(d.label+': total informado '+money(totals[id])+' no coincide con detalle '+money(calc)+'. Se conserva la cifra reportada.');
      return vals[id]=totals[id];
   }
   return vals[id]=calc;
 }
 for(let d of [...bs,...projectedPL])resolve(d.id);
 if(validNumber(vals.act)&&validNumber(vals.pyp)&&Math.abs(vals.act-vals.pyp)>.01)warnings.push('El histórico '+year+' no cuadra: activos menos pasivo y patrimonio = '+money(vals.act-vals.pyp)+' COP.');
 return {year:String(year),index:idx??null,vals,reported,warnings,sources,details,totals};
}
const projectorActiveGroups=p=>p.mode==='manual'?[]:projectionGroups.filter(g=>(!g.mode||g.mode===p.mode)&&!(g.id==='assetSplit'&&p.acMethod==='amount')&&!(p.mode==='equity'&&g.id==='liabSplit'));
const projectionMoneyFields=p=>p.mode==='manual'?[]:projMoneyFields.filter(([k])=>['ratio','equity'].includes(p.mode)?!['assets','currentAssets'].includes(k):k!=='currentAssets'||p.acMethod==='amount');
const projectionRates=p=>p.mode==='manual'?[]:projRateFields.filter(([k])=>p.mode!=='ratio'||['taxRate','deprRate'].includes(k));
const projectionFields=p=>[...projectionMoneyFields(p),...projectionRates(p),...(p.mode==='ratio'?projTargetFields:p.mode==='equity'?projAutoFields:[])];
function projectionManualCalculate(c,p){
 const u=p.unit,errors=[],warnings=[],data={},records=[],calc={};
 const add=(id,label,value,formula)=>{calc[id]=value;records.push({id,label,value,formula})};
 const missing=inputs.filter(d=>!validNumber(p.manual?.[d.id]));
 if(missing.length)errors.push('Faltan '+missing.length+' cuentas. Digita los valores o confirma cero en las cuentas sin movimiento.');
 if(![1,1000].includes(u))errors.push('Unidad de redondeo inválida.');
 if(!Number.isInteger(p.year)||p.year<1901||p.year>2200)errors.push('Año proyectado inválido.');
 for(const d of inputs){
  const n=p.manual?.[d.id], [min,max]=manualBounds(d);
  if(validNumber(n)&&(n<min||n>max))errors.push('Revisa '+d.label+' ('+d.group+'): debe estar entre '+money(min)+' y '+money(max)+' COP.');
  const raw=validNumber(n)?n:0, val=(raw<0?-Math.round(-raw/u):Math.round(raw/u))*u;
  data[d.id]=[val,null];add(d.id,d.label,val,'ROUND(@m_'+d.id+'/@unit,0)*@unit');
 }
 const a=compute(data,0);a.otrosg=a.interes+a.comision+a.otroga;a.otrosi=a.inting+a.otrosing;
 for(const d of [...defs,...projectedPL.filter(d=>['otrosg','otrosi'].includes(d.id))])if(d.expr)add(d.id,d.label,a[d.id],d.expr.replace(/[a-z][a-z0-9]*/g,k=>'@'+k));
 const checks=[
 ['Detalle diligenciado',missing.length===0,'Los blancos no se asumen como valores definitivos.'],
 ['Ecuación contable',a.act===a.pyp,'Activo − pasivo − patrimonio: '+money(a.act-a.pyp)+' COP.'],
 ['Activos y pasivos válidos',a.act>0&&a.ac>=0&&a.anc>=0&&a.pc>=0&&a.pnc>=0&&a.ppe>=0,'Activo total positivo y subtotales no negativos.'],
 ['Resultado del ejercicio',a.neto===a.utilpat,'La utilidad o pérdida se traslada automáticamente al patrimonio.'],
 ['Redondeo',inputs.every(d=>a[d.id]%u===0),'Cada saldo se redondea según la unidad seleccionada.']];
 for(const [l,ok,d] of checks)if(!ok&&l!=='Detalle diligenciado')errors.push(l+': '+d);
 const history=projectedHistory(c,p);warnings.push('Modo manual: no se imponen porcentajes de estructura, renta ni rentabilidad. Los totales son fórmulas de los valores digitados.',...history.warnings);
 return {p,data,a,calc,records,checks,errors,warnings,history};
}
const projectedPL=pl.flatMap(d=>d.id==='otroga'?[d,{id:'otrosg',label:'Total otros gastos',expr:'interes+comision+otroga'}]:d.id==='otrosing'?[d,{id:'otrosi',label:'Total otros ingresos',expr:'inting+otrosing'}]:[d]);
const validNumber=x=>typeof x==='number'&&Number.isFinite(x);
const pctSum=(g,p)=>g.items.reduce((n,[id])=>n+(p.weights[g.id][id]??0),0);
function projectionCalculate(c,override){
 const p=override||projectionState(c);if(p.mode==='manual')return projectionManualCalculate(c,p);const fields=p.fields,u=p.unit,errors=[],warning=[],data={},records=[],calc={};const isRatio=p.mode==='ratio',isEquity=p.mode==='equity';
 const err=t=>{if(!errors.includes(t))errors.push(t)};
 const get=k=>fields[k]??0;
 const roundP=x=>{let n=x/u;return (n<0?-Math.round(-n):Math.round(n))*u};
 const xr=expr=>'ROUND(('+expr+')/@unit,0)*@unit';
 const ref=x=>'@'+x;
 const add=(id,label,value,f)=>{calc[id]=value;records.push({id,label,value,formula:f});return value};
 const q=(id,label,expression,value)=>add(id,label,value,expression);
 const s=(id,label,expression,value)=>q(id,label,xr(expression),roundP(value));
 const checkField=(k,min,max,required=true)=>{let n=fields[k],label=projAllFields.find(x=>x[0]===k)?.[1]||k;if((required&&!validNumber(n))||(validNumber(n)&&(n<min||n>max)))err('Revisa '+label+' (valor '+min+' a '+max+').')};
 ['revenue','capital','reserves','premium'].forEach(k=>checkField(k,0,1e13));['retained','otherEquity'].forEach(k=>checkField(k,-1e13,1e13));
 if(!isRatio){if(isEquity){checkField('equityShare',30,35);checkField('currentAssetShare',68,75);checkField('nonCurrentLiabShare',68,75);}else{checkField('assets',1,1e13);if(p.acMethod==='amount')checkField('currentAssets',0,1e13);}['costRate','adminRate','salesRate','otherExpRate','otherIncRate'].forEach(k=>checkField(k,0,100));}
 else{checkField('grossTarget',0,100);checkField('opTarget',-100,100);checkField('netTarget',-100,100);checkField('debtTarget',0,99.99);checkField('currentTarget',0.01,100);checkField('otherBaseRate',0,100);if(get('opTarget')>get('grossTarget'))err('El margen operacional no puede superar el margen bruto con gastos operacionales no negativos.');if(get('revenue')<=0)err('Para calcular indicadores objetivo, los ingresos deben ser positivos.')}
 checkField('taxRate',0,isRatio?99.99:100);checkField('deprRate',0,1000);
 if(!Number.isInteger(p.year)||p.year<1901||p.year>2200)err('El año proyectado debe estar entre 1901 y 2200.');
 if(![1,1000].includes(u))err('Unidad de redondeo inválida.');
 const groups=projectorActiveGroups(p);for(let g of groups){let ws=g.items.map(([id])=>p.weights[g.id][id]);if(ws.some(x=>!validNumber(x)||x<0||x>100)||Math.abs(pctSum(g,p)-100)>1e-6)err(g.label+': los porcentajes deben ser válidos y sumar exactamente 100%.');}
 function alloc(gid){let g=projGroupById[gid],total=calc[g.target],cum=0,prev=0,refs=[];for(let [id,label] of g.items){let w=p.weights[gid][id]??0;cum+=w;refs.push('@w_'+gid+'_'+id);let next=roundP(total*cum/100),expr=xr(ref(g.target)+'*SUM('+refs.join(',')+')/100');if(refs.length>1)expr+='-'+xr(ref(g.target)+'*SUM('+refs.slice(0,-1).join(',')+')/100');q(id,label,expr,next-prev);prev=next;}}
 if(errors.length)return {p,errors,warnings:warning,calc,records,history:projectedHistory(c,p)};
 s('ventas','Ingresos netos (redondeados)','@revenue',get('revenue'));q('descuentos','Devoluciones: incluidas en ingresos netos','0',0);q('descuentos2','Otros descuentos: incluidos en ingresos netos','0',0);q('ing','Ingresos netos','@ventas-@descuentos-@descuentos2',calc.ventas);
 if(isRatio&&calc.ing<=0)err('El ingreso redondeado es cero; no es posible calcular márgenes objetivo.');
 s('costBudget','Costo total objetivo','@ing*'+(isRatio?'(100-@grossTarget)':'@costRate')+'/100',calc.ing*(isRatio?100-get('grossTarget'):get('costRate'))/100);
 alloc('costSplit');q('costo','Costo de ventas','@material+@mano+@indirecto',calc.material+calc.mano+calc.indirecto);q('bruta','Utilidad bruta','@ing-@costo',calc.ing-calc.costo);
 if(isRatio){s('opProfitTarget','Resultado operacional objetivo','@ing*@opTarget/100',calc.ing*get('opTarget')/100);q('opBudget','Total gasto operacional requerido','@bruta-@opProfitTarget',calc.bruta-calc.opProfitTarget);if(calc.opBudget<0)err('Los gastos de operación requeridos serían negativos.');alloc('opSplit');}
 else{s('adminBudget','Gasto de administración objetivo','@ing*@adminRate/100',calc.ing*get('adminRate')/100);s('salesBudget','Gasto de ventas objetivo','@ing*@salesRate/100',calc.ing*get('salesRate')/100);}
 alloc('adminSplit');alloc('salesSplit');
 const adminIds=ga.map((_,i)=>'ga'+i),salesIds=gv.map((_,i)=>'gv'+i);q('admin','Gasto administración total',adminIds.map(ref).join('+'),adminIds.reduce((n,k)=>n+calc[k],0));q('venta','Gasto de venta total',salesIds.map(ref).join('+'),salesIds.reduce((n,k)=>n+calc[k],0));q('oper','Utilidad operacional','@bruta-@admin-@venta',calc.bruta-calc.admin-calc.venta);
 if(isRatio){s('netProfitTarget','Resultado neto objetivo','@ing*@netTarget/100',calc.ing*get('netTarget')/100);s('preTaxTarget','Resultado antes de impuesto requerido','IF(@netProfitTarget>0,@netProfitTarget/(1-@taxRate/100),@netProfitTarget)',calc.netProfitTarget>0?calc.netProfitTarget/(1-get('taxRate')/100):calc.netProfitTarget);q('otherNetRequired','Otros resultados netos requeridos','@preTaxTarget-@oper',calc.preTaxTarget-calc.oper);s('otherBase','Base común de otros ingresos y gastos','@ing*@otherBaseRate/100',calc.ing*get('otherBaseRate')/100);q('otherExpenseBudget','Otros gastos requeridos','@otherBase+MAX(0,-@otherNetRequired)',calc.otherBase+Math.max(0,-calc.otherNetRequired));q('otherIncomeBudget','Otros ingresos requeridos','@otherBase+MAX(0,@otherNetRequired)',calc.otherBase+Math.max(0,calc.otherNetRequired));}
 else{s('otherExpenseBudget','Otros gastos objetivo','@ing*@otherExpRate/100',calc.ing*get('otherExpRate')/100);s('otherIncomeBudget','Otros ingresos objetivo','@ing*@otherIncRate/100',calc.ing*get('otherIncRate')/100);}
 alloc('otherExpSplit');alloc('otherIncSplit');
 q('otrosg','Otros gastos totales','@interes+@comision+@otroga',calc.interes+calc.comision+calc.otroga);q('otrosi','Otros ingresos totales','@inting+@otrosing',calc.inting+calc.otrosing);
 q('antes','Utilidad antes de impuestos','@oper+@otrosi-@otrosg',calc.oper+calc.otrosi-calc.otrosg);
 s('renta','Provisión de impuesto de renta','MAX(0,@antes)*@taxRate/100',Math.max(0,calc.antes)*get('taxRate')/100);
 q('neto','Resultado del ejercicio','@antes-@renta',calc.antes-calc.renta);q('ori','Otro resultado integral (no proyectado)','0',0);q('integral','Resultado integral','@neto+@ori',calc.neto);
 for(let [id,key,l] of [['cap','capital','Capital pagado'],['reserva','reserves','Reservas'],['prima','premium','Prima de emisión'],['retenida','retained','Resultados acumulados'],['valorp','otherEquity','Otros componentes de patrimonio']])s(id,l,'@'+key,get(key));
 q('utilpat','Resultado del ejercicio trasladado al patrimonio','@neto',calc.neto);q('pat','Patrimonio total','@cap+@reserva+@prima+@retenida+@valorp+@utilpat',calc.cap+calc.reserva+calc.prima+calc.retenida+calc.valorp+calc.utilpat);
 function boundedShare(id,label,totalKey,shareKey,min,max,inverse=false){
  const n=calc[totalKey]/u,lo=inverse?Math.ceil(n*100/max):Math.ceil(n*min/100),hi=inverse?Math.floor(n*100/min):Math.floor(n*max/100);
  if(lo>hi){err('El redondeo seleccionado no permite respetar el rango de '+label+'. Intenta redondear a pesos.');return;}
  const base='@'+totalKey+'/@unit', low=inverse?base+'*100/'+max:base+'*'+min+'/100', high=inverse?base+'*100/'+min:base+'*'+max+'/100', target=inverse?base+'*100/@'+shareKey:base+'*@'+shareKey+'/100';
  const desired=inverse?n*100/get(shareKey):n*get(shareKey)/100;
  return q(id,label,'MAX(ROUNDUP('+low+',0),MIN(ROUNDDOWN('+high+',0),ROUND('+target+',0)))*@unit',Math.max(lo,Math.min(hi,Math.round(desired)))*u);
 }
 if(isEquity){
  if(calc.pat<=0)err('El patrimonio proyectado debe ser positivo para calcular un activo a partir del porcentaje de patrimonio. Revisa los supuestos o utiliza el modo manual.');
  else boundedShare('assetBudget','Activo derivado del patrimonio','pat','equityShare',30,35,true);
  if(errors.length)return {p,errors,warnings:warning,calc,records,history:projectedHistory(c,p)};
 }
 else if(isRatio){if(calc.pat<=0)err('El patrimonio proyectado debe ser positivo para determinar activos a partir del endeudamiento objetivo inferior al 100%.');s('assetBudget','Activo total derivado del endeudamiento','@pat/(1-@debtTarget/100)',calc.pat/(1-get('debtTarget')/100));}
 else{s('assetBudget','Activo total objetivo fijo','@assets',get('assets'));}
 if(calc.assetBudget<=0)err('El activo total redondeado debe ser superior a cero.');
 q('liabBudget','Pasivo total requerido (activo menos patrimonio)','@assetBudget-@pat',calc.assetBudget-calc.pat);
 if(calc.liabBudget<0)err('El patrimonio proyectado ('+money(calc.pat)+' COP) supera el activo total fijo ('+money(calc.assetBudget)+' COP) en '+money(-calc.liabBudget)+' COP. Revisa la conciliación que aparece junto a los datos iniciales. No se generan pasivos negativos.');
 if(isEquity){
  boundedShare('pncBudget','Pasivo no corriente','liabBudget','nonCurrentLiabShare',68,75);
  boundedShare('acBudget','Activo corriente','assetBudget','currentAssetShare',68,75);
  if(errors.length)return {p,errors,warnings:warning,calc,records,history:projectedHistory(c,p)};
  q('pcBudget','Pasivo corriente por diferencia','@liabBudget-@pncBudget',calc.liabBudget-calc.pncBudget);
  q('ancBudget','Activo no corriente por diferencia','@assetBudget-@acBudget',calc.assetBudget-calc.acBudget);
 }else alloc('liabSplit');
 if(isEquity){}else if(isRatio){if(calc.pcBudget<=0)err('El pasivo corriente es cero; la razón corriente objetivo no es calculable.');s('acBudget','Activo corriente derivado de la razón corriente','@pcBudget*@currentTarget',calc.pcBudget*get('currentTarget'));q('ancBudget','Activo no corriente por diferencia','@assetBudget-@acBudget',calc.assetBudget-calc.acBudget);if(calc.ancBudget<0)err('La razón corriente objetivo exige más activo corriente que el activo total disponible.');}
 else if(p.acMethod==='amount'){s('acBudget','Activo corriente objetivo en COP','@currentAssets',get('currentAssets'));q('ancBudget','Activo no corriente por diferencia','@assetBudget-@acBudget',calc.assetBudget-calc.acBudget);if(calc.ancBudget<0)err('El activo corriente objetivo no puede superar el activo total.');}
 else alloc('assetSplit');
 if(errors.length)return {p,errors,warnings:warning,calc,records,history:projectedHistory(c,p)};
 alloc('acSplit');alloc('cashSplit');alloc('inventorySplit');alloc('ancSplit');
 s('depAbs','Depreciación acumulada estimada (magnitud)','@ppeBudget*@deprRate/100',calc.ppeBudget*get('deprRate')/100);
 q('ppeGross','PPE bruto requerido','@ppeBudget+@depAbs',calc.ppeBudget+calc.depAbs);
 alloc('ppeSplit');q('dep','Depreciación acumulada (contraactivo)','-@depAbs',-calc.depAbs);
 alloc('pcSplit');alloc('pncSplit');
 for(let d of inputs){if(!Object.hasOwn(calc,d.id))err('Cuenta no modelada: '+d.label);else data[d.id]=[calc[d.id],null]}
 let a=compute(data,0);a.otrosg=calc.otrosg;a.otrosi=calc.otrosi;
 // All presentation totals use the same established accounting definitions.
 const accounted=new Set(records.map(x=>x.id));for(let d of defs)if(d.expr&&!accounted.has(d.id)){let f=d.expr.replace(/[a-z][a-z0-9]*/g,x=>ref(x));q(d.id,d.label,f,a[d.id])}
 const checks=[
 ['Distribuciones activas',groups.every(g=>Math.abs(pctSum(g,p)-100)<1e-6),'Todos los grupos deben sumar 100%.'],
 ['Valores redondeados',inputs.every(d=>Number.isFinite(a[d.id])&&a[d.id]%u===0),'Cada cuenta se expresa en múltiplos de '+money(u)+' COP.'],
 ['Activo objetivo',a.act===calc.assetBudget,'Diferencia: '+money(a.act-calc.assetBudget)],
 ['Costo y subcuentas',a.costo===calc.costBudget,'Diferencia: '+money(a.costo-calc.costBudget)],
 ['Pasivo total',a.pas===calc.liabBudget,'Diferencia: '+money(a.pas-calc.liabBudget)],
 ['Ecuación contable',a.act===a.pyp,'Activo − pasivo − patrimonio: '+money(a.act-a.pyp)],
 ['Utilidad y patrimonio',a.utilpat===a.neto,'Resultado ERI − resultado en patrimonio: '+money(a.neto-a.utilpat)],
 ['Pasivos no negativos',a.pc>=0&&a.pnc>=0,'Pasivo corriente y no corriente no pueden ser negativos.'],
 ['Activo corriente y no corriente',a.ac===calc.acBudget&&a.anc===calc.ancBudget,'Totales frente al presupuesto de activos.']
 ];
 if(isEquity)checks.push(['Patrimonio / activo entre 30% y 35%',a.pat*100>=a.act*30&&a.pat*100<=a.act*35,pct(ratio(a.pat,a.act))],['Activo corriente entre 68% y 75%',a.ac*100>=a.act*68&&a.ac*100<=a.act*75,pct(ratio(a.ac,a.act))],['Pasivo no corriente entre 68% y 75%',a.pnc*100>=a.pas*68&&a.pnc*100<=a.pas*75,pct(ratio(a.pnc,a.pas))]);
 checks.filter(x=>!x[1]).forEach(x=>err(x[0]+': '+x[2]));
 for(let g of groups){let items=g.items.map(([id])=>calc[id]);if(items.some(n=>!Number.isFinite(n)||n<0)||items.reduce((x,y)=>x+y,0)!==calc[g.target])err('Revisa las sumas de '+g.label+'.')}
 if(get('capital')!==calc.cap)warning.push('El capital registrado se conserva como supuesto original; el estado proyectado muestra '+money(calc.cap)+' COP por redondeo.');
 if(calc.antes<0)warning.push('Resultado antes de impuestos negativo: el cálculo simplificado no reconoce activo por impuesto diferido.');
 if(a.neto<0)warning.push('La proyección genera pérdida. Revisa los supuestos.');
 if(isEquity)warning.push('El activo se deriva del patrimonio y los porcentajes editables. El redondeo respeta los rangos de estructura; el porcentaje efectivo puede diferir levemente del objetivo.');
 if(p.mode==='ratio')warning.push('Los indicadores son objetivos: las razones realizadas pueden diferir levemente por redondeo.');
 if(a.pas>0)warning.push('El pasivo requerido es una necesidad estimada de financiación; no acredita obligaciones reales.');
 const history=projectedHistory(c,p);
 warning.push(...history.warnings);
 return {p,data,a,calc,records,checks,errors,warnings:warning,history};
}

function projectionStyles(){return styles.replace('<fonts count="3">','<fonts count="5">').replace('</fonts>','<font><b/><color rgb="FF174B54"/><sz val="14"/><name val="Calibri"/></font><font><b/><color rgb="FF174B54"/><sz val="11"/><name val="Calibri"/></font></fonts>').replace('<fills count="3">','<fills count="5">').replace('</fills>','<fill><patternFill patternType="solid"><fgColor rgb="FFDCEBEB"/><bgColor indexed="64"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEFF5F5"/><bgColor indexed="64"/></patternFill></fill></fills>').replace('<cellXfs count="6">','<cellXfs count="12">').replace('</cellXfs>','<xf numFmtId="0" fontId="3" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf><xf numFmtId="0" fontId="4" fillId="3" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="0" fontId="4" fillId="4" borderId="0" xfId="0" applyFill="1" applyFont="1"/><xf numFmtId="164" fontId="4" fillId="4" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1"/><xf numFmtId="165" fontId="4" fillId="4" borderId="0" xfId="0" applyNumberFormat="1" applyFill="1" applyFont="1"/></cellXfs>')}
function projectionPack(sheets){ let files={'[Content_Types].xml':xmlHead+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>'+sheets.map((_,i)=>'<Override PartName="/xl/worksheets/sheet'+(i+1)+'.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>').join('')+'</Types>','_rels/.rels':xmlHead+'<Relationships xmlns="'+rels+'"><Relationship Id="rId1" Type="'+docrels+'/officeDocument" Target="xl/workbook.xml"/></Relationships>','xl/workbook.xml':xmlHead+'<workbook xmlns="'+ss+'" xmlns:r="'+docrels+'"><bookViews><workbookView activeTab="0"/></bookViews><sheets>'+sheets.map((s,i)=>'<sheet name="'+esc(s.name)+'" sheetId="'+(i+1)+'" r:id="rId'+(i+1)+'"/>').join('')+'</sheets><definedNames>'+sheets.map((s,i)=>s.options?.printTitle?'<definedName name="_xlnm.Print_Titles" localSheetId="'+i+'">'+esc("'"+s.name+"'!$1:$"+s.options.printTitle)+'</definedName>':'').join('')+'</definedNames><calcPr calcId="191029" fullCalcOnLoad="1" forceFullCalc="1"/></workbook>','xl/_rels/workbook.xml.rels':xmlHead+'<Relationships xmlns="'+rels+'">'+sheets.map((_,i)=>'<Relationship Id="rId'+(i+1)+'" Type="'+docrels+'/worksheet" Target="worksheets/sheet'+(i+1)+'.xml"/>').join('')+'<Relationship Id="rIdStyles" Type="'+docrels+'/styles" Target="styles.xml"/></Relationships>','xl/styles.xml':projectionStyles()};sheets.forEach((s,i)=>files['xl/worksheets/sheet'+(i+1)+'.xml']=worksheet(s.rows,s.w,s.options));return zip(files)
}
function projectionIndicatorRows(a){
 const rows=[['Margen bruto',a.bruta,a.ing,'pct','bruta','ing'],['Margen operacional',a.oper,a.ing,'pct','oper','ing'],['Margen neto',a.neto,a.ing,'pct','neto','ing'],['Endeudamiento',a.pas,a.act,'pct','pas','act'],['Razón corriente',a.ac,a.pc,'ratio','ac','pc'],['Capital de trabajo',a.ac-a.pc,null,'money','ac-pc',null],['Prueba ácida',a.ac-a.inventarios,a.pc,'ratio','ac-inventarios','pc'],['ROA',a.neto,a.act,'pct','neto','act'],['ROE',a.neto,a.pat,'pct','neto','pat'],['Autonomía',a.pat,a.act,'pct','pat','act'],['Activo corriente / activo',a.ac,a.act,'pct','ac','act'],['Pasivo no corriente / pasivo',a.pnc,a.pas,'pct','pnc','pas'],['Apalancamiento',a.pas,a.pat,'ratio','pas','pat'],['Margen costo',a.costo,a.ing,'pct','costo','ing'],['Cobertura de intereses',a.oper,a.interes,'ratio','oper','interes'],['Rotación de activos (saldo cierre)',a.ing,a.act,'ratio','ing','act']];
 return rows.map(([label,n,d,type,nn,dd])=>({label,value:type==='money'?n:ratio(n,d),type,num:nn,den:dd}))
}
function projectionWorkbook(c,result){
 const r=result||projectionCalculate(c);if(r.errors.length)throw Error('Corrige los supuestos antes de exportar.');const p=r.p,a=r.a,history=r.history,active=projectorActiveGroups(p),sheets=[],inputsRows=[],refs={},calcRows=[],historyRows=[],histRefs={},valRows=[];
 const add=(name,rows,w)=>sheets.push({name,rows,w});const head=(name,columns)=>[[V(name,1)],[V((c.meta.nombre||'Empresa sin configurar')+' · PROYECCIÓN / ESTIMACIÓN · NO CERTIFICADA')],columns.map(x=>V(x,1))];
 const param=head('SUPUESTOS EDITABLES PARA PROYECCIÓN',['Clave','Supuesto','Valor editable','Unidad / indicación']);const validation=head('VALIDACIÓN DE PROYECCIÓN',['Clave','Control','Resultado (1 = válido)']);
 function input(id,label,v,annotation){refs[id]="'SUPUESTOS'!C"+(param.length+1);param.push([id,label,V(v,3),annotation])}
 input('year','Año proyectado',p.year,'Año; no modifica periodos históricos');
 input('unit','Redondeo',p.unit,'1 = pesos; 1000 = miles de COP');
 const keys=projectionFields(p);
 for(let [id,l] of keys)input(id,l,p.fields[id],projMoneyFields.some(x=>x[0]===id)?'COP sin redondear':id==='currentTarget'?'Veces':'Porcentaje de 0 a 100 (salvo márgenes negativos y depreciación)');
 if(p.mode==='manual')for(const d of inputs)input('m_'+d.id,d.group+' · '+d.label,p.manual[d.id],'COP digitados, antes de redondear');
 for(let g of active){param.push([V('GRUPO',1),V(g.label,1),V('Porcentaje',1),V('Debe sumar 100',1)]);for(let [id,label] of g.items)input('w_'+g.id+'_'+id,label,p.weights[g.id][id],g.label);let w=g.items.map(([id])=>refs['w_'+g.id+'_'+id]);param.push(['Suma','TOTAL '+g.label,F('SUM('+w.join(',')+')',100,2),'Debe ser 100']);}
 const calcSheet=head('CÁLCULO INTERMEDIO · PROYECCIÓN',['Código','Concepto','COP redondeados','Origen']);
 for(let rec of r.records)refs[rec.id]="'CALCULO'!C"+(calcSheet.length+1),calcSheet.push([rec.id,rec.label,null,'Fórmula']);
 const expanded=f=>f.replace(/@([a-zA-Z_][a-zA-Z0-9_]*)/g,(_,k)=>{if(!refs[k])throw Error('Referencia inexistente: '+k);return refs[k]});
 r.records.forEach((rec,i)=>{calcSheet[i+3][2]=F('IFERROR('+expanded(rec.formula)+',"")',rec.value)});
 const hist=head('HISTÓRICO INFORMADO · REFERENCIA',['Código','Concepto',history.year?'Año '+history.year:'Sin histórico anterior seleccionado','Estado']);
 for(let d of [...bs,...projectedPL]){let n=history.vals[d.id]??null;histRefs[d.id]="'HISTORICO'!C"+(hist.length+1);hist.push([d.id,d.label,n==null?null:V(n,3),n==null?'No disponible':history.reported?.includes(d.id)?'Total reportado (sin detalle)':'Saldo informado / total calculado'])}
 const validations=[];function test(id,label,expr){validations.push({id,label,expr})};
 test('year','Año proyectado','AND(ISNUMBER(@year),@year>=1901,@year<=2200,MOD(@year,1)=0)');
 test('unit','Unidad de redondeo','OR(@unit=1,@unit=1000)');
 function bounds(k,min,max){test('input_'+k,'Rango: '+keys.find(x=>x[0]===k)?.[1],'AND(ISNUMBER(@'+k+'),@'+k+'>='+min+',@'+k+'<='+max+')')}
 if(p.mode==='manual'){for(const d of inputs){const [lo,hi]=manualBounds(d);test('manual_'+d.id,d.group+' · '+d.label,'AND(ISNUMBER(@m_'+d.id+'),@m_'+d.id+'>='+lo+',@m_'+d.id+'<='+hi+')')}}else{
 ['revenue','capital','reserves','premium'].forEach(k=>bounds(k,0,1e13));['retained','otherEquity'].forEach(k=>bounds(k,-1e13,1e13));bounds('taxRate',0,p.mode==='ratio'?99.99:100);bounds('deprRate',0,1000);
 if(p.mode==='equity'){bounds('equityShare',30,35);bounds('currentAssetShare',68,75);bounds('nonCurrentLiabShare',68,75);for(let k of ['costRate','adminRate','salesRate','otherExpRate','otherIncRate'])bounds(k,0,100);test('equityRanges','Estructura automática dentro de los rangos','AND(@pat>0,@pat*100>=@act*30,@pat*100<=@act*35,@ac*100>=@act*68,@ac*100<=@act*75,@pas>0,@pnc*100>=@pas*68,@pnc*100<=@pas*75)')}else if(p.mode==='pct'){bounds('assets',1,1e13);if(p.acMethod==='amount'){bounds('currentAssets',0,1e13);test('current_asset_input','Activo corriente redondeado no supera activo total','@acBudget<=@assetBudget')}['costRate','adminRate','salesRate','otherExpRate','otherIncRate'].forEach(k=>bounds(k,0,100))}
 else{bounds('grossTarget',0,100);bounds('opTarget',-100,100);bounds('netTarget',-100,100);bounds('debtTarget',0,99.99);bounds('currentTarget',0.01,100);bounds('otherBaseRate',0,100);test('margenes','Margen operativo no supera margen bruto','AND(@opTarget<=@grossTarget,@ing>0)');test('patr','Patrimonio positivo y pasivo corriente positivo','AND(@pat>0,@pcBudget>0,@ancBudget>=0,@opBudget>=0)')}
 }
 for(let g of active){let names=g.items.map(([id])=>'@w_'+g.id+'_'+id);test('sum_'+g.id,g.label+' suma 100% y pesos válidos','AND(COUNT('+names.join(',')+')='+names.length+',MIN('+names.join(',')+')>=0,MAX('+names.join(',')+')<=100,ABS(SUM('+names.join(',')+')-100)<0.000001)');test('dist_'+g.id,g.label+' cuadra al distribuir','AND(COUNT('+g.items.map(([id])=>'@'+id).join(',')+')='+g.items.length+',MIN('+g.items.map(([id])=>'@'+id).join(',')+')>=0,SUM('+g.items.map(([id])=>'@'+id).join(',')+')=@'+g.target+')')}
 test('balance','Activo = pasivo + patrimonio','AND(ISNUMBER(@act),ISNUMBER(@pyp),@act=@pyp,@act>0,@pas>=0,@pc>=0,@pnc>=0'+(p.mode==='manual'?',@ppe>=0':',@act=@assetBudget')+')');
 test('asset','Distribución del activo corriente y no corriente',p.mode==='manual'?'AND(@ac>=0,@anc>=0)':'AND(@ac=@acBudget,@anc=@ancBudget,@ac>=0,@anc>=0)');
 test('utilidad','Resultado del ejercicio = resultado en patrimonio','AND(ISNUMBER(@neto),@neto=@utilpat)');
 for(let test of validations)validation.push([test.id,test.label,F('IFERROR(IF('+expanded(test.expr)+',1,0),0)',1)]);
 let last=validation.length,validRef="'VALIDACIONES'!C"+(last+1);validation.push([V('ESTADO',1),V('TODAS LAS VALIDACIONES',1),F('IF(SUM(C4:C'+last+')=ROWS(C4:C'+last+'),1,0)',1)]);
 param.splice(0,1,[V('SUPUESTOS EDITABLES · PROYECCIÓN NO CERTIFICADA',1),V('Validación global (1 = apto)',1),F(validRef,1)]); // same row count, stable references
 const valid=f=>'IF('+validRef+'=1,'+f+',"")';
 const inds=head('INDICADORES DE LA PROYECCIÓN',['Indicador','Proyectado',history.year?'Histórico '+history.year:'Histórico','Objetivo según método','Unidad']);
 const targetKey=p.mode==='equity'?{'Autonomía':'equityShare','Activo corriente / activo':'currentAssetShare','Pasivo no corriente / pasivo':'nonCurrentLiabShare'}:{'Margen bruto':'grossTarget','Margen operacional':'opTarget','Margen neto':'netTarget','Endeudamiento':'debtTarget','Razón corriente':'currentTarget'};
 const expr=x=>x.replace(/[a-z][a-z0-9]*/g,k=>refs[k]);const hx=x=>x.replace(/[a-z][a-z0-9]*/g,k=>projectionStatementRef(k,1));
 for(let ind of projectionIndicatorRows(a)){
  let t=targetKey[ind.label],has=['ratio','equity'].includes(p.mode)&&t,fmt=ind.type==='pct'?4:2,parts=[ind.num,...(ind.den?[ind.den]:[])].flatMap(x=>x.match(/[a-z][a-z0-9]*/g)),hr=[...new Set(parts)].map(k=>projectionStatementRef(k,1)),histValue=historicalIndicatorValue(ind,history);
  let hf='IF(COUNT('+hr.join(',')+')='+hr.length+','+(ind.type==='money'?hx(ind.num):'IFERROR(('+hx(ind.num)+')/('+hx(ind.den)+'),"")')+',"")';
  inds.push([ind.label,F(valid(ind.type==='money'?expr(ind.num):'IFERROR(('+expr(ind.num)+')/('+expr(ind.den)+'),"")'),ind.value,fmt),F(hf,histValue,fmt),has?F(refs[t]+(ind.type==='pct'?'/100':''),ind.type==='pct'?p.fields[t]/100:p.fields[t],fmt):null,ind.type==='pct'?'%':ind.type==='money'?'COP':'Veces']);
 }
 sheets.push(...projectionSheetRows(c,r,refs,histRefs,valid));add('SUPUESTOS',param,[27,66,25,65]);add('INDICADORES',inds,[45,23,23,28,15]);add('VALIDACIONES',validation,[28,75,24]);add('CALCULO',calcSheet,[28,68,24,20]);add('HISTORICO',hist,[24,55,24,40]);
 return projectionPack(sheets);
}
// Diagnostic only: the scenario inputs and factual historical accounts are not changed.
function projectionResolution(r){
 const c=r.calc||{},p=r.p;if(p.mode!=='pct'||![c.assetBudget,c.pat,c.neto,c.cap,c.reserva,c.prima,c.retenida,c.valorp,c.ing].every(validNumber))return null;
 const initial=c.cap+c.reserva+c.prima+c.retenida+c.valorp,capacity=c.assetBudget-initial,shortfall=Math.max(0,c.pat-c.assetBudget),minAssets=Math.max(p.unit,c.pat,p.acMethod==='amount'?(c.acBudget??0):0);
 let alternative=null;
 // Search the lowest cost percentage at 0.01-point precision that satisfies
 // the fixed asset and equity assumptions, with the same rounding and tax.
 if(shortfall>0&&capacity>=0&&c.ing>0&&[c.admin,c.venta,c.otrosi,c.otrosg].every(validNumber)&&!(p.acMethod==='amount'&&c.acBudget>c.assetBudget)){
  const u=p.unit,round=x=>(x<0?-Math.round(-x/u):Math.round(x/u))*u;
  const at=bp=>{let cost=round(c.ing*bp/10000),before=c.ing-cost-c.admin-c.venta+c.otrosi-c.otrosg,tax=round(Math.max(0,before)*p.fields.taxRate/100);return {cost,before,tax,net:before-tax}};
  let lo=Math.max(0,Math.ceil(p.fields.costRate*100)),hi=10000;
  if(lo<=hi&&at(hi).net<=capacity){
   while(lo<hi){let mid=Math.floor((lo+hi)/2);if(at(mid).net<=capacity)hi=mid;else lo=mid+1}
   const x=at(lo);if(x.net>=0&&lo/100>p.fields.costRate)alternative={rate:lo/100,net:x.net,cost:x.cost,liab:c.assetBudget-initial-x.net};
  }
 }
 return {initial,capacity,shortfall,minAssets,maxMargin:c.ing>0?capacity/c.ing:null,alternative};
}
function projectionResolutionPanel(r){
 const d=projectionResolution(r);if(!d||!d.shortfall)return '';
 const c=r.calc,metric=(label,value)=>'<tr><td>'+safe(label)+'</td><td class="num">'+money(value)+' COP</td></tr>';
 let html='<div class="alert" style="margin-top:14px"><h3 style="margin:0 0 8px">Conciliación del activo objetivo · '+safe(r.p.year)+'</h3><p>El activo se mantiene exactamente en el monto objetivo redondeado. La utilidad del ejercicio se incorpora al patrimonio; el pasivo es la diferencia.</p><div class="tablewrap"><table><tbody>'+
 metric('Activo total fijo',c.assetBudget)+metric('Capital aportado',c.cap)+metric('Reservas, prima, acumulados y otros',d.initial-c.cap)+metric('Patrimonio antes de utilidad',d.initial)+metric('Utilidad neta proyectada',c.neto)+metric('Patrimonio total proyectado',c.pat)+metric('Exceso del patrimonio sobre el activo',d.shortfall)+metric('Resultado neto máximo compatible con ese activo',d.capacity)+
 '</tbody></table></div><p><strong>Alternativas para este escenario:</strong></p>';
 if(d.capacity<0)html+='<p>Incluso sin ganancias, el patrimonio inicial supera el activo. Revisa los saldos iniciales y aportes, o aumenta el objetivo de activos. No se recorta el capital automáticamente.</p>';
 else html+='<p>Si mantienes el activo y los componentes patrimoniales iniciales, la utilidad neta no puede superar '+money(d.capacity)+' COP'+(validNumber(d.maxMargin)?' (margen neto '+pct(d.maxMargin)+')':'')+'. Ajusta solo supuestos que correspondan a la realidad del escenario.</p>';
 if(d.alternative){let a=d.alternative;html+='<div class="card" style="margin-top:10px"><strong>Simulación opcional manteniendo el activo y el capital</strong><p>Costo/ingresos: '+safe(a.rate.toLocaleString('es-CO',{minimumFractionDigits:2,maximumFractionDigits:2}))+' %. Utilidad neta: '+money(a.net)+' COP; pasivo estimado: '+money(a.liab)+' COP. Revisa si el costo es razonable; no es una cifra contable real.</p><button class="subtle" onclick="applyProjectionCostSuggestion()">Aplicar este costo al escenario (opcional)</button></div>'}
 html+='<p>Si quieres mantener los costos y la utilidad actuales, el activo mínimo compatible es <strong>'+money(d.minAssets)+' COP</strong>. El sistema no cambia el activo por sí solo.</p><div class="actions"><button class="subtle" onclick="document.getElementById(&quot;proj_assets&quot;).focus()">Revisar activo total</button><button class="subtle" onclick="document.getElementById(&quot;proj_capital&quot;).focus()">Revisar patrimonio inicial</button><button class="subtle" onclick="document.getElementById(&quot;proj_costRate&quot;).focus()">Revisar tasas de costo y gasto</button></div></div>';
 return html;
}
function applyProjectionCostSuggestion(){
 const c=curr(),p=projectionState(c),old=projectionCalculate(c,p),d=projectionResolution(old),alt=d?.alternative;if(!alt){toast('No hay un ajuste de costo compatible disponible.');return}
 const candidate=structuredClone(p);candidate.fields.costRate=alt.rate;const result=projectionCalculate(c,candidate);
 if(result.errors.length){toast('Todavía hay otros supuestos incompatibles. Revísalos primero.');return}
 if(!confirm('Aplicar costo de ventas de '+candidate.fields.costRate+'% solo en esta proyección. Se mantienen ingresos, activo, capital y datos históricos. ¿Confirmas que este supuesto es razonable?'))return;
 c.projection=candidate;persist();render();toast('Escenario actualizado sin modificar el activo ni el capital.');
}

function projectionExportBar(r){
 const disabled=r.errors.length?' disabled':'';
 return '<div class="card" style="margin:16px 0"><h2>Exportar estados financieros comparativos</h2><p class="muted">'+(r.errors.length?'Completa y concilia los datos para habilitar la descarga. Los botones se activan automáticamente.':'Exportación de resultados integrales y situación financiera, con análisis comparativo e indicadores.')+'</p>'+(r.errors.length?'<div class="alert">'+safe(r.errors[0])+' · <a href="#projectionOutput">Ver validaciones y totales</a></div>':'<p class="good">Cuadre contable: '+money(r.a.act-r.a.pyp)+' COP · listo para exportar.</p>')+'<div class="actions"><button'+disabled+' onclick="exportProjection(\'xlsx\')">Exportar Excel con fórmulas</button><button class="subtle"'+disabled+' onclick="exportProjection(\'docx\')">Exportar Word</button><button class="subtle"'+disabled+' onclick="exportProjection(\'pdf\')">Exportar PDF / Imprimir</button></div></div>';
}
function projectionManualPanel(p){
 const sections=[g6,g7,g8,g9,g10,g1,g2,g3,g4,g5];
 return '<div class="card"><h2>Digitación de cuentas · '+p.year+'</h2><p>Introduce valores en COP. Los gastos se registran positivos y la depreciación acumulada negativa. No se aplican porcentajes automáticos. La renta se digita y el resultado del ejercicio pasa automáticamente al patrimonio.</p><div class="actions"><button class="subtle" onclick="completeProjectionManual()">Completar vacíos con cero</button></div><div class="proj-groups">'+sections.map(g=>'<details class="proj-group" open><summary><strong>'+safe(g)+'</strong></summary><div class="formgrid">'+inputs.filter(d=>d.group===g).map(d=>'<div class="field"><label for="proj_m_'+d.id+'">'+safe(d.label)+'</label><input id="proj_m_'+d.id+'" type="number" step="any" data-proj-manual="'+d.id+'" value="'+safe(p.manual[d.id]??'')+'" placeholder="Sin digitar"></div>').join('')+(g===g5?'<p class="muted">Resultado del ejercicio: calculado a partir del estado de resultados.</p>':'')+'</div></details>').join('')+'</div></div>';
}
function completeProjectionManual(){let c=curr(),p=projectionState(c);if(p.mode!=='manual'||!confirm('Confirmas que las cuentas todavía vacías tienen saldo cero. Se conservan todos los valores digitados.'))return;for(let d of inputs)if(!validNumber(p.manual[d.id]))p.manual[d.id]=0;c.projection=p;persist();render()}
function projectionPage(){
 let c=curr(),p=projectionState(c),history=projectedHistory(c,p),r=projectionCalculate(c,p);const moneyInput=([k,l])=>'<div class="field"><label for="proj_'+k+'">'+safe(l)+'</label><input id="proj_'+k+'" type="number" step="any" data-proj-field="'+k+'" value="'+safe(p.fields[k]??'')+'" placeholder="0"></div>';
 let base=projectionMoneyFields(p);
 let rates=projectionRates(p);
 let groups=projectorActiveGroups(p);
 let mode='<div class="proj-mode">'+Object.entries(projModes).map(([k,l])=>'<button class="'+(p.mode===k?'primary':'subtle')+'" onclick="setProjectionMode(\''+k+'\')">'+safe(l)+'</button>').join('')+'</div>';
 let periods=[['auto','Automático: último año histórico disponible'],...projectionHistoryYears(c,p).map(y=>['year:'+y,'Comparar con '+y]),['none','Sin histórico comparativo']];if(['0','1'].includes(p.history))periods.push([p.history,'Periodo del expediente '+(c.meta?.[p.history==='1'?'anterior':'actual']||'sin año')]);
 return pageTop('Proyección financiera','Proyecta automáticamente o digita cada saldo. Compara con los años históricos y exporta los estados.')+
 '<div class="alert"><strong>PROYECCIÓN / ESTIMACIÓN</strong> · No son cifras históricas, estados certificados ni obligaciones reales. Se conserva por separado de las cuentas digitadas e importadas.</div>'+
 '<div class="card"><h2>Método de proyección</h2>'+mode+'<p class="muted">'+({equity:'Primero se calcula la utilidad y el patrimonio; el activo total se deriva de la participación patrimonial (30–35%). El pasivo es la diferencia. Activo corriente y pasivo no corriente: 68–75% de sus respectivos totales.',manual:'Digita los saldos del año, cuenta por cuenta. No se exige ninguna proporción; solo se verifica el cuadre y las fórmulas contables.',pct:'Introduce ingresos netos, activo objetivo y capital pagado. Cada grupo se reparte según sus porcentajes.',ratio:'Introduce ingresos, capital y objetivos de margen, endeudamiento y liquidez. El activo total se deriva del patrimonio y endeudamiento; el activo corriente de la razón corriente.'}[p.mode])+'</p><div class="formgrid"><div class="field"><label>Año proyectado</label><input type="number" min="1901" max="2200" data-proj-option="year" value="'+safe(p.year)+'"></div><div class="field"><label>Redondeo de valores</label><select data-proj-option="unit"><option value="1000" '+(p.unit===1000?'selected':'')+'>A miles de COP</option><option value="1" '+(p.unit===1?'selected':'')+'>A pesos enteros</option></select></div><div class="field"><label>Periodo comparativo</label><select data-proj-option="history">'+periods.map(([v,l])=>'<option value="'+v+'" '+(p.history===v?'selected':'')+'>'+safe(l)+'</option>').join('')+'</select></div>'+ (p.mode==='pct'?'<div class="field"><label>Cómo definir el activo corriente</label><select onchange="setProjectionAC(this.value)"><option value="pct" '+(p.acMethod==='pct'?'selected':'')+'>Por porcentaje (68/32 inicial)</option><option value="amount" '+(p.acMethod==='amount'?'selected':'')+'>Por monto objetivo en COP</option></select></div>':'')+'</div><div class="formgrid">'+base.concat(p.mode==='equity'?projAutoFields:[]).map(moneyInput).join('')+'</div><div id="projectionReconcile">'+projectionResolutionPanel(r)+'</div>'+(p.mode==='manual'?'':'<div class="actions"><button class="subtle" onclick="copyProjectionEquity()">Tomar patrimonio histórico como supuestos</button><button class="subtle" onclick="resetProjection()">Restablecer porcentajes de ejemplo</button></div>')+'</div>'+
 '<section id="projectionExport">'+projectionExportBar(r)+'</section>'+
 projectionHistoricalPanel(c,p,history)+
 (p.mode==='manual'?projectionManualPanel(p):'<div class="card" style="margin-top:16px"><h2>Supuestos '+(p.mode==='ratio'?'e indicadores objetivo':'de rentabilidad')+'</h2><p class="muted">La provisión del 35% es un supuesto editable aplicado a la utilidad positiva antes de impuestos, no una liquidación tributaria.</p><div class="formgrid">'+rates.concat(p.mode==='ratio'?projTargetFields:[]).map(moneyInput).join('')+'</div></div>'+
 '<div class="card" style="margin-top:16px"><h2>Distribución de las cuentas</h2><p class="muted">Cada grupo debe sumar 100%. El redondeo se reparte sobre los acumulados para no perder ni crear miles al sumar las subcuentas.</p><div class="proj-groups">'+groups.map(g=>'<details class="proj-group" '+(['costSplit','assetSplit','cashSplit','liabSplit'].includes(g.id)?'open':'')+'><summary><strong>'+safe(g.label)+'</strong><span id="proj_sum_'+g.id+'" class="'+(Math.abs(pctSum(g,p)-100)<1e-6?'good':'bad')+'">'+money(pctSum(g,p))+' %</span></summary><div class="proj-weights">'+g.items.map(([k,l])=>'<div class="field"><label for="proj_w_'+g.id+'_'+k+'">'+safe(l)+'</label><div class="proj-percent"><input id="proj_w_'+g.id+'_'+k+'" type="number" min="0" max="100" step="any" data-proj-group="'+g.id+'" data-proj-weight="'+k+'" value="'+safe(p.weights[g.id][k]??'')+'"><span>%</span></div></div>').join('')+'</div><div class="actions"><button class="subtle" onclick="completeProjectionGroup(\''+g.id+'\')">Completar diferencia en última cuenta</button><button class="subtle" onclick="resetProjectionGroup(\''+g.id+'\')">Valores iniciales</button></div></details>').join('')+'</div></div>')+
 '<section id="projectionOutput" style="margin-top:16px">'+projectionOutput(r)+'</section>'
}
function projectionOutput(r){
 let p=r.p;if(r.errors.length)return '<div class="card"><h2>Validación de supuestos</h2><div class="alert">No se genera ni exporta una proyección inválida. Completa los datos y corrige estos avisos.</div><ul>'+r.errors.map(x=>'<li class="bad">'+safe(x)+'</li>').join('')+'</ul>'+(p.mode==='manual'&&r.a?'<h3>Totales provisionales</h3><div class="tablewrap"><table><tbody>'+[['Ingresos netos',r.a.ing],['Utilidad del ejercicio',r.a.neto],['Activo',r.a.act],['Pasivo',r.a.pas],['Patrimonio',r.a.pat],['Diferencia por conciliar',r.a.act-r.a.pyp]].map(([l,n])=>'<tr><td>'+l+'</td><td class="num">'+money(n)+' COP</td></tr>').join('')+'</tbody></table></div>':'')+'</div>';
 const a=r.a,hist=r.history,comparison=hist.year?'Histórico '+hist.year:'Histórico no disponible';
 const resultTable=(ds)=>'<div class="tablewrap"><table><thead><tr><th>Cuenta</th><th class="num">Proyectado '+p.year+' (COP)</th><th class="num">'+safe(comparison)+'</th><th class="num">Vertical proy.</th><th class="num">Vertical histórico</th><th class="num">Variación COP</th><th class="num">Variación %</th></tr></thead><tbody>'+ds.map(d=>{let old=hist.vals[d.id]??null,base=ds===projectedPL?a.ing:a.act;return '<tr class="'+(d.expr?'total':'')+'"><td>'+safe(d.label)+'</td><td class="num">'+money(a[d.id])+'</td><td class="num">'+money(old)+'</td><td class="num">'+pct(ratio(a[d.id],base))+'</td><td class="num">'+pct(ratio(old,hist.vals[ds===projectedPL?'ing':'act']))+'</td><td class="num">'+(old===null?'—':money(a[d.id]-old))+'</td><td class="num">'+(old===null?'—':pct(ratio(a[d.id]-old,Math.abs(old))))+'</td></tr>'}).join('')+'</tbody></table></div>';
 const targets=p.mode==='equity'?{'Autonomía':'equityShare','Activo corriente / activo':'currentAssetShare','Pasivo no corriente / pasivo':'nonCurrentLiabShare'}:{'Margen bruto':'grossTarget','Margen operacional':'opTarget','Margen neto':'netTarget','Endeudamiento':'debtTarget','Razón corriente':'currentTarget'};
 const format=(n,t)=>t==='pct'?pct(n):t==='money'?(validNumber(n)?money(n)+' COP':'—'):Number.isFinite(n)?n.toLocaleString('es-CO',{maximumFractionDigits:3}):'—';
 return '<div class="hero card"><div><h2>Proyección '+p.year+' calculada</h2><p>Cuadre contable: '+money(a.act-a.pyp)+' COP · '+(p.unit===1000?'Redondeada a miles':'Redondeada a pesos')+'</p></div><div class="actions"><button onclick="exportProjection(\'xlsx\')">Exportar Excel · modelos originales con fórmulas</button><button class="subtle" onclick="exportProjection(\'docx\')">Word</button><button class="subtle" onclick="exportProjection(\'pdf\')">PDF</button></div></div>'+
 '<div class="grid">'+[['Ingresos netos',a.ing],['Costo total',a.costo],['Utilidad neta',a.neto],['Activo total',a.act],['Activo corriente',a.ac],['Pasivo total',a.pas],['Patrimonio',a.pat],['Pasivo + patrimonio',a.pyp]].map(([l,n])=>'<div class="card kpi"><div class="name">'+l+'</div><div class="value">'+money(n)+'</div><small>COP proyectados</small></div>').join('')+'</div>'+
 r.warnings.map(w=>'<div class="alert">'+safe(w)+'</div>').join('')+(hist.reported?.length?'<div class="alert">'+hist.reported.length+' totales históricos provienen directamente del documento. Se conservan como referencias, sin inventar detalle.</div>':'')+
 '<div class="card" style="margin-top:16px"><h2>Estado de resultados proyectado</h2>'+resultTable(projectedPL)+'</div>'+
 '<div class="card" style="margin-top:16px"><h2>Estado de situación financiera proyectado</h2>'+resultTable(bs)+'</div>'+
 '<div class="card" style="margin-top:16px"><h2>Indicadores calculados</h2><div class="tablewrap"><table><thead><tr><th>Indicador</th><th class="num">Resultado proyectado</th><th class="num">Histórico</th><th class="num">Objetivo</th></tr></thead><tbody>'+projectionIndicatorRows(a).map(i=>'<tr><td>'+safe(i.label)+'</td><td class="num">'+format(i.value,i.type)+'</td><td class="num">'+format(historicalIndicatorValue(i,hist),i.type)+'</td><td class="num">'+(['ratio','equity'].includes(p.mode)&&targets[i.label]?format(i.type==='pct'?p.fields[targets[i.label]]/100:p.fields[targets[i.label]],i.type):'—')+'</td></tr>').join('')+'</tbody></table></div></div>'+
 '<div class="card" style="margin-top:16px"><h2>Comprobaciones</h2>'+r.checks.map(([l,ok,d])=>'<div class="checkline"><span class="'+(ok?'good':'bad')+'">'+(ok?'✓':'!')+'</span><div><strong>'+safe(l)+'</strong><p class="muted">'+safe(d)+'</p></div></div>').join('')+'</div>'
}
function setProjectionAC(method){let c=curr(),p=projectionState(c);p.acMethod=method==='amount'?'amount':'pct';c.projection=p;persist();render()}
function setProjectionMode(mode){let c=curr(),p=projectionState(c);if(!Object.hasOwn(projModes,mode))return;p.mode=mode;c.projection=p;persist();render()}
function updateProjectionResult(){let c=curr(),p=projectionState(c);for(let g of projectorActiveGroups(p)){let el=document.getElementById('proj_sum_'+g.id),sum=pctSum(g,p);if(el){el.textContent=money(sum)+' %';el.className=Math.abs(sum-100)<1e-6?'good':'bad'}}
 let r=projectionCalculate(c,p),diagnostic=$('#projectionReconcile'),el=$('#projectionOutput');if(diagnostic)diagnostic.innerHTML=projectionResolutionPanel(r);if(el)el.innerHTML=projectionOutput(r);let ex=$('#projectionExport');if(ex)ex.innerHTML=projectionExportBar(r)}
function bindProjectionInput(){let el=$('#content');el.addEventListener('input',e=>{let input=e.target,d=input.dataset;if(!d.projField&&!d.projGroup&&!d.projOption&&!d.projManual)return;let c=curr(),p=projectionState(c);if(d.projManual)p.manual[d.projManual]=input.value===''?null:Number(input.value);if(d.projField)p.fields[d.projField]=input.value===''?null:Number(input.value);if(d.projGroup)p.weights[d.projGroup][d.projWeight]=input.value===''?null:Number(input.value);if(d.projOption)p[d.projOption]=d.projOption==='history'?input.value:Number(input.value);c.projection=p;persist();updateProjectionResult()});el.addEventListener('change',e=>{if(['year','history'].includes(e.target.dataset.projOption))render()})}
function resetProjection(){let c=curr(),p=projectionState(c),d=projDefaults();if(!confirm('Restablecer porcentajes y metas de ejemplo; se mantienen montos, año y método.'))return;p.weights=d.weights;for(let [k] of projRateFields.concat(projTargetFields,projAutoFields))p.fields[k]=d.fields[k];c.projection=p;persist();render()}
function resetProjectionGroup(id){let c=curr(),p=projectionState(c);p.weights[id]=projDefaults().weights[id];c.projection=p;persist();render()}
function completeProjectionGroup(id){let g=projGroupById[id],c=curr(),p=projectionState(c),last=g.items.at(-1)[0],sum=g.items.slice(0,-1).reduce((n,[id])=>n+(p.weights[g.id][id]??0),0),remaining=Math.round((100-sum)*1e8)/1e8;if(remaining<0||remaining>100){toast('El resto de las cuentas supera 100%. Corrige los valores primero.');return}p.weights[g.id][last]=remaining;c.projection=p;persist();render()}
function copyProjectionEquity(){let c=curr(),p=projectionState(c),hist=projectedHistory(c,p);if(!hist.year){toast('No hay un periodo anterior seleccionado.');return}let vals=hist.vals;const required=['cap','reserva','prima','retenida','valorp','neto'];if(required.some(k=>vals[k]==null)){toast('Completa los saldos históricos de patrimonio y resultado antes de copiarlos.');return}if(!confirm('Copiar el capital, reservas, prima y demás patrimonio histórico, incorporando la utilidad anterior a resultados acumulados como supuesto (sin afectar datos reales). Verifica dividendos y demás movimientos.'))return;p.fields.capital=vals.cap;p.fields.reserves=vals.reserva;p.fields.premium=vals.prima;p.fields.retained=vals.retenida+vals.neto;p.fields.otherEquity=vals.valorp;c.projection=p;persist();render();toast('Patrimonio histórico copiado como supuesto inicial; revísalo.')}
function projectionDoc(c,r){
 const p=r.p,a=r.a,hist=r.history,comp=d=>hist.vals[d.id]??null;let title='PROYECCIÓN FINANCIERA '+p.year+' · NO CERTIFICADA',blocks=[{text:(c.meta.nombre||'Empresa sin configurar')+' · NIT '+(c.meta.nit||'No informado')+'\nESTIMACIÓN PARA PLANEACIÓN. No corresponde a estados financieros históricos, ni certificación o dictamen. Las cifras son supuestos, no registros contables.\nRedondeo: '+money(p.unit)+' COP. Modo: '+projModes[p.mode]+'.'},{heading:'Supuestos principales',table:[['Concepto','Valor introducido'],...projectionFields(p).map(([k,l])=>[l,money(p.fields[k])]),...(p.mode==='manual'?[['Método','Digitación de cuentas sin porcentajes impuestos']]:[])]}];
 for(let [ds,label] of [[projectedPL,'Estado de resultados proyectado'],[bs,'Estado de situación financiera proyectado']])blocks.push({heading:label,table:[['Cuenta','Proyectado (COP)',hist.year?'Histórico '+hist.year:'Sin histórico','Vertical'],...ds.map(d=>[d.label,money(a[d.id]),money(comp(d)),pct(ratio(a[d.id],ds===projectedPL?a.ing:a.act))])]});
 blocks.push({heading:'Indicadores de la proyección',table:[['Indicador','Resultado'],...projectionIndicatorRows(a).map(i=>[i.label,i.type==='pct'?pct(i.value):money(i.value)])]},{heading:'Validación',text:'Activo − pasivo − patrimonio: '+money(a.act-a.pyp)+' COP. El cuadre aritmético no acredita la existencia de activos, pasivos ni ingresos.'},{heading:'Advertencias y supuestos',text:r.warnings.join('\n')||'Las cifras corresponden exclusivamente a un escenario de planeación.'});return {title,blocks}
}
function exportProjection(format){let c=curr(),r=projectionCalculate(c);if(r.errors.length){toast('Corrige los errores de los supuestos.');return}let name='ESTADOS_COMPARATIVOS_PROYECCION_'+r.p.year+(r.history.year?'_'+r.history.year:'');if(format==='xlsx')download(projectionWorkbook(c,r),name+'.xlsx');else if(format==='docx')download(projectionWordReport(c,r),name+'.docx');else projectionPrintReport(c,r)}
