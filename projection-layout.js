/* A single report layout for the three projection exports. Original two-panel balance,
   normal ordered ERI sections and explicit comparative analysis. No private source content. */
const projectionLayoutColumns=[40,19,19,13,13,19,13];
function projectionStatementLayout(){
 const H=label=>({label,heading:true}), D=id=>{let d=([...(typeof projectedPL!=='undefined'?projectedPL:pl),...bs]).find(x=>x.id===id);if(!d)throw Error('Cuenta de formato no reconocida: '+id);return d};
 const L=(...ids)=>ids.map(D), group=(label,...ids)=>[H(label),...L(...ids)];
 const eri=[
 ...group('INGRESOS DE ACTIVIDADES ORDINARIAS','ventas','descuentos','descuentos2','ing'),
 ...group('COSTOS DE VENTAS Y PRODUCCIÓN','mano','material','indirecto','costo','bruta'),
 H('GASTOS OPERACIONALES'),...group('GASTOS DE ADMINISTRACIÓN',...ga.map((_,i)=>'ga'+i),'admin'),
 ...group('GASTOS DE VENTAS',...gv.map((_,i)=>'gv'+i),'venta','oper'),
 ...group('OTROS GASTOS','interes','comision','otroga','otrosg'),
 ...group('OTROS INGRESOS','inting','otrosing','otrosi'),
 ...L('antes','renta','neto','ori','integral')];
 const left=[
 H('ACTIVOS'),H('ACTIVO CORRIENTE'),...group('DISPONIBLE','caja','bancos','efectivo'),
 ...group('INVERSIONES CORRIENTES','invcp'),
 ...group('DEUDORES Y CUENTAS POR COBRAR','clientes','anticipos','taxact','socios','deud'),
 ...group('INVENTARIOS','mat','rep','otinv','inventarios'),...L('ac'),
 H('ACTIVO NO CORRIENTE'),...group('DEUDORES E INVERSIONES A LARGO PLAZO','clientelp','invlp'),
 ...group('PROPIEDAD, PLANTA Y EQUIPO','terrenos','edif','maquina','oficina','computo','transporte','dep','ppe'),
 ...group('OTROS ACTIVOS','diferidos','valoract','intang'),...L('anc')];
 const right=[
 H('PASIVOS'),H('PASIVO CORRIENTE'),...group('OBLIGACIONES FINANCIERAS','pagare','tarjeta'),
 ...group('PROVEEDORES Y CUENTAS POR PAGAR','prove','comercial','costopagar','ret','nomina','acreedor'),
 ...group('IMPUESTOS, GRAVÁMENES Y TASAS','iva'),
 ...group('OBLIGACIONES LABORALES','salarios','prestac'),
 ...group('PASIVOS ESTIMADOS','provprest','provtax'),...group('OTROS PASIVOS','anticrec'),...L('pc'),
 H('PASIVO NO CORRIENTE'),...L('deudalp','otroplp','pnc','pas'),
 H('PATRIMONIO'),...L('cap','reserva','prima','utilpat','retenida','valorp','pat')];
 let length=Math.max(left.length,right.length);while(left.length<length)left.push(null);while(right.length<length)right.push(null);left.push(D('act'));right.push(D('pyp'));
 return [{name:'ESTADO DE RESULTADOS',title:'ESTADO DE RESULTADOS INTEGRAL COMPARATIVO',groups:[eri],base:'ing'},{name:'BALANCE GENERAL',title:'ESTADO DE SITUACIÓN FINANCIERA COMPARATIVO',groups:[left,right],base:'act'}];
}
function projectionStatementRef(id,period){for(let sheet of projectionStatementLayout())for(let [idx,group] of sheet.groups.entries()){let row=group.findIndex(d=>d?.id===id);if(row>=0)return "'"+sheet.name+"'!"+colName(idx*8+1+period)+(row+6)}throw Error('Indicador sin referencia '+id)}
function historicalIndicatorValue(ind,history){
 const evaluate=expr=>{let parts=expr.match(/[+-]?[a-z][a-z0-9]*/g);if(!parts.every(x=>validNumber(history.vals[x.replace(/^[+-]/,'')])))return null;return parts.reduce((a,t)=>a+(t[0]==='-'?-1:1)*history.vals[t.replace(/^[+-]/,'')],0)};
 let n=evaluate(ind.num);return ind.type==='money'?n:ratio(n,evaluate(ind.den));
}
function projectionStatementMeta(c,r){
 return [(c.meta.nombre||'Empresa sin configurar')+' · NIT '+(c.meta.nit||'No informado'),'Cifras en pesos colombianos (COP) · '+(r.p.unit===1000?'Proyección redondeada a miles de pesos':'Proyección redondeada a pesos')+' · '+r.p.year+' PROYECTADO / '+(r.history.year||'SIN HISTÓRICO')+' REAL INFORMADO','PROYECCIÓN FINANCIERA · ESTIMACIÓN NO CERTIFICADA. El histórico corresponde a cifras informadas.'];
}
function projectionStatementHeaders(r){return ['Cuenta',String(r.p.year)+' proy.',r.history.year?String(r.history.year)+' real':'Histórico','AV proy. %','AV hist. %','Variación COP','Variación %']}
function projectionSheetRows(c,r,refs,histRefs,valid){
 const layouts=projectionStatementLayout(),positions={},sheets=[];const headerRow=5;
 for(let l of layouts)l.groups.forEach((g,i)=>g.forEach((d,j)=>{if(d?.id)positions[d.id]={name:l.name,row:headerRow+1+j,col:i*8}}));
 const cell=(id,period,l)=>{let v=positions[id];if(!v)throw Error('Falta referencia de formato: '+id);return (v.name===l.name?'':"'"+v.name+"'!")+colName(v.col+1+period)+v.row};
 let hist=r.history.vals,meta=projectionStatementMeta(c,r),headers=projectionStatementHeaders(r),reported=new Set(r.history.reported||[]);
 for(let l of layouts){
   const width=l.groups.length===1?7:15, fullEnd=colName(width-1),merges=['A1:'+fullEnd+'1','A2:'+fullEnd+'2','A3:'+fullEnd+'3','A4:'+fullEnd+'4'];
   const rows=[[V(l.title,6)],[V(meta[0],7)],[V(meta[1],7)],[V(meta[2],7)]];
   let header=[];l.groups.forEach((_,i)=>{if(i)header.push(null);header.push(V('Cuenta',1),F(refs.year,r.p.year,1),V(r.history.year||'Histórico',1),...headers.slice(3).map(x=>V(x,1)))});rows.push(header);
   for(let j=0;j<l.groups[0].length;j++){
     let row=[];
     l.groups.forEach((g,i)=>{
       if(i)row.push(null);let d=g[j],start=i*8;
       if(!d){row.push(...Array(7).fill(null));return}
       if(d.heading){row.push(V(d.label,8),...Array(6).fill(V('',8)));merges.push(colName(start)+(headerRow+1+j)+':'+colName(start+6)+(headerRow+1+j));return}
       let n=r.a[d.id],old=hist[d.id]??null,current=cell(d.id,0,l),previous=cell(d.id,1,l),base=cell(l.base,0,l),oldBase=cell(l.base,1,l);
       let f=d.expr?d.expr.replace(/[a-z][a-z0-9]*/g,k=>cell(k,0,l)):refs[d.id],oldF;
       if(d.expr&&!reported.has(d.id)){
         let deps=d.expr.match(/[a-z][a-z0-9]*/g).map(k=>cell(k,1,l)),expr=d.expr.replace(/[a-z][a-z0-9]*/g,k=>cell(k,1,l));
         oldF='IF(COUNT('+deps.join(',')+')='+deps.length+','+expr+',"")';
       }else {let hf=histRefs[d.id];oldF='IF(ISNUMBER('+hf+'),'+hf+',"")'}
       let total=!!d.expr,labelStyle=total?9:0,numStyle=total?10:2,pctStyle=total?11:4;
       row.push(V(d.label,labelStyle),F(valid(f),n,numStyle),F(oldF,old,numStyle),F(valid('IFERROR('+current+'/'+base+',"")'),ratio(n,r.a[l.base]),pctStyle),F('IF(AND(ISNUMBER('+previous+'),ISNUMBER('+oldBase+'),'+oldBase+'<>0),'+previous+'/'+oldBase+',"")',ratio(old,hist[l.base]),pctStyle),F(valid('IF(ISNUMBER('+previous+'),'+current+'-'+previous+',"")'),old==null?null:n-old,numStyle),F(valid('IF(AND(ISNUMBER('+previous+'),'+previous+'<>0),('+current+'-'+previous+')/ABS('+previous+'),"")'),old==null?null:ratio(n-old,Math.abs(old)),pctStyle));
     });rows.push(row);
   }
   if(l.name==='BALANCE GENERAL'){
      let current=cell('act',0,l)+'-'+cell('pyp',0,l),past=cell('act',1,l)+'-'+cell('pyp',1,l);
      rows.push([V('DIFERENCIA ECUACIÓN CONTABLE',9),F(valid(current),r.a.act-r.a.pyp,10),F('IF(COUNT('+cell('act',1,l)+','+cell('pyp',1,l)+')=2,'+past+',"")',validNumber(hist.act)&&validNumber(hist.pyp)?hist.act-hist.pyp:null,10)]);
   }
   rows.push([V('AV: análisis vertical (ventas netas o activo total). Variación = proyectado menos histórico. Celdas históricas en blanco: no informadas.',7)]);
   merges.push('A'+rows.length+':'+fullEnd+rows.length);
   sheets.push({name:l.name,rows,w:l.groups.length===1?projectionLayoutColumns:[...projectionLayoutColumns,3,...projectionLayoutColumns],options:{merges,freeze:headerRow,printTitle:headerRow,landscape:l.groups.length===2,fitHeight:1,paper:5}});
 }
 return sheets;
}
function projectionFormattedRows(c,r,l){
 const h=r.history.vals,cols=projectionStatementHeaders(r),groups=l.groups;
 const rows=[];const body=d=>{
 if(!d)return Array(7).fill(null).map(()=>({text:'',kind:'empty'}));
 if(d.heading)return [{text:d.label,kind:'group',span:7}];
 let n=r.a[d.id],old=h[d.id]??null,kind=d.expr?'total':'regular';
 return [d.label,money(n),money(old),pct(ratio(n,r.a[l.base])),pct(ratio(old,h[l.base])),old===null?'—':money(n-old),old===null?'—':pct(ratio(n-old,Math.abs(old)))].map((text,k)=>({text,kind,num:k>0}));
 };
 let header=[];groups.forEach((_,i)=>{if(i)header.push({text:'',kind:'gap'});header.push(...cols.map((text,k)=>({text,kind:'header',num:k>0})))});rows.push(header);
 for(let j=0;j<groups[0].length;j++){let row=[];groups.forEach((g,i)=>{if(i)row.push({text:'',kind:'gap'});row.push(...body(g[j]))});rows.push(row)}
 return rows;
}
function projectionReportData(c,r){
 const layouts=projectionStatementLayout(),meta=projectionStatementMeta(c,r);
 return {meta,sections:layouts.map(l=>({title:l.title,groups:l.groups.length,rows:projectionFormattedRows(c,r,l)})),indicators:projectionIndicatorRows(r.a).map(i=>({...i,historical:historicalIndicatorValue(i,r.history)})),historyYear:r.history.year,warnings:r.warnings,check:r.a.act-r.a.pyp,historyCheck:validNumber(r.history.vals.act)&&validNumber(r.history.vals.pyp)?r.history.vals.act-r.history.vals.pyp:null};
}
function projectionWordReport(c,r){
 let report=projectionReportData(c,r),body='',files={},pageWidth=20160,pageHeight=12240,total=18720; // Legal landscape for both panels.
 const WNS='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
 function paragraph(text,opts={}){let size=opts.size||20;return '<w:p><w:pPr>'+(opts.keep?'<w:keepNext/>':'')+(opts.page?'<w:pageBreakBefore/>':'')+'<w:spacing w:after="'+(opts.after??50)+'" w:before="'+(opts.before??0)+'" w:line="'+(opts.line||240)+'" w:lineRule="'+(opts.line?'exact':'auto')+'"/><w:jc w:val="'+(opts.align||'both')+'"/></w:pPr><w:r><w:rPr><w:rFonts w:ascii="Calibri" w:hAnsi="Calibri"/>'+(opts.bold?'<w:b/>':'')+(opts.color?'<w:color w:val="'+opts.color+'"/>':'')+'<w:sz w:val="'+size+'"/></w:rPr><w:t xml:space="preserve">'+esc(text)+'</w:t></w:r></w:p>'}
 function table(rows,widths,wide=false,available=total){let count=widths.length,sum=widths.reduce((a,b)=>a+b,0),w=widths.map(x=>Math.round(available*x/sum));w[w.length-1]+=available-w.reduce((a,b)=>a+b,0);
 let t='<w:tbl><w:tblPr><w:tblW w:w="'+available+'" w:type="dxa"/><w:tblBorders><w:top w:val="single" w:sz="4" w:color="9BAAAF"/><w:left w:val="single" w:sz="4" w:color="9BAAAF"/><w:bottom w:val="single" w:sz="4" w:color="9BAAAF"/><w:right w:val="single" w:sz="4" w:color="9BAAAF"/><w:insideH w:val="single" w:sz="3" w:color="C5D1D3"/><w:insideV w:val="single" w:sz="3" w:color="C5D1D3"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="5" w:type="dxa"/><w:left w:w="45" w:type="dxa"/><w:bottom w:w="5" w:type="dxa"/><w:right w:w="45" w:type="dxa"/></w:tblCellMar></w:tblPr><w:tblGrid>'+w.map(x=>'<w:gridCol w:w="'+x+'"/>').join('')+'</w:tblGrid>';
 rows.forEach((row,i)=>{let col=0;t+='<w:tr><w:trPr><w:cantSplit/>'+(i===0?'<w:tblHeader/>':'')+'</w:trPr>';for(let cell of row){let span=cell.span||1,k=cell.kind,fill=k==='header'?'174B54':k==='group'?'DCEBEB':k==='total'?'EFF5F5':k==='gap'?'FFFFFF':null;let sz=wide?16:18;let width=w.slice(col,col+span).reduce((a,b)=>a+b,0);t+='<w:tc><w:tcPr><w:tcW w:w="'+width+'" w:type="dxa"/>'+(span>1?'<w:gridSpan w:val="'+span+'"/>':'')+(fill?'<w:shd w:fill="'+fill+'"/>':'')+'<w:vAlign w:val="center"/></w:tcPr>'+paragraph(cell.text,{size:sz,align:k==='header'?'center':cell.num?'right':'left',bold:['header','group','total'].includes(k),color:k==='header'?'FFFFFF':undefined,after:0,line:wide?188:210})+'</w:tc>';col+=span}if(col!==count)throw Error('Formato de tabla inválido');t+='</w:tr>'});return t+'</w:tbl>';
 }
 const sectionProps=(landscape,breakType=false)=>'<w:sectPr>'+(breakType?'<w:type w:val="nextPage"/>':'')+'<w:pgSz w:w="'+(landscape?20160:12240)+'" w:h="'+(landscape?12240:20160)+'"'+(landscape?' w:orient="landscape"':'')+'/><w:pgMar w:top="650" w:right="720" w:bottom="650" w:left="720" w:header="300" w:footer="300" w:gutter="0"/></w:sectPr>';
 const endSection=landscape=>'<w:p><w:pPr><w:spacing w:after="0" w:before="0"/>'+sectionProps(landscape,true)+'</w:pPr></w:p>';
 report.sections.forEach((section,i)=>{let wide=section.groups===2;body+=paragraph(section.title,{size:28,align:'center',bold:true,keep:true});for(let [idx,m] of report.meta.entries())body+=paragraph(m,{size:idx===2?17:19,align:'center',bold:idx===2,color:idx===2?'8C3A24':undefined,keep:true});let widths=wide?[...projectionLayoutColumns,3,...projectionLayoutColumns]:projectionLayoutColumns;body+=table(section.rows,widths,wide,wide?18720:10800);if(wide)body+=paragraph('Diferencia ecuación contable: proyección '+money(report.check)+' COP · histórico '+money(report.historyCheck)+' COP.',{size:18,bold:true,after:35});body+=paragraph('AV = análisis vertical (ingresos netos o activo total). Variación = proyectado menos histórico. — = valor histórico no informado.',{size:17,align:'both'});body+=endSection(wide)});
 body+=paragraph('INDICADORES FINANCIEROS Y VALIDACIONES',{size:26,bold:true,align:'center'});
 const row=(arr,kind)=>arr.map((text,i)=>({text,kind,num:i>0}));
 body+=table([row(['Indicador','Resultado proyectado',report.historyYear?'Histórico '+report.historyYear:'Histórico'], 'header'),...report.indicators.map(i=>row([i.label,i.type==='pct'?pct(i.value):money(i.value)+(i.type==='money'?' COP':''),i.type==='pct'?pct(i.historical):money(i.historical)+(i.type==='money'&&validNumber(i.historical)?' COP':'')],'regular'))],[50,25,25],false,10800);
 body+=paragraph('Las cifras estimadas son exclusivamente para planeación. El cuadre aritmético no acredita la existencia de activos, pasivos ni ingresos.',{align:'both',before:100});
 for(let text of report.warnings)body+=paragraph(text,{size:18,align:'both'});
 files['[Content_Types].xml']=xmlHead+'<Types xmlns="'+ct+'"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>';
 files['_rels/.rels']=xmlHead+'<Relationships xmlns="'+rels+'"><Relationship Id="rId1" Type="'+docrels+'/officeDocument" Target="word/document.xml"/></Relationships>';
 files['word/document.xml']=xmlHead+'<w:document xmlns:w="'+WNS+'"><w:body>'+body+sectionProps(false)+'</w:body></w:document>';
 return zip(files);
}
function projectionPrintReport(c,r){
 let report=projectionReportData(c,r),title='ESTADOS COMPARATIVOS · PROYECCIÓN '+r.p.year,win=window.open('','_blank');if(!win){toast('Permite ventanas emergentes para imprimir o guardar PDF.');return}
 const table=(section)=>{let widths=section.groups===2?[...projectionLayoutColumns,3,...projectionLayoutColumns]:projectionLayoutColumns,total=widths.reduce((a,b)=>a+b,0);
 const tr=row=>'<tr>'+row.map(x=>'<td class="'+safe(x.kind)+(x.num?' num':'')+'" '+(x.span?'colspan="'+x.span+'"':'')+'>'+safe(x.text)+'</td>').join('')+'</tr>';
 return '<table class="'+(section.groups===2?'wide':'')+'"><colgroup>'+widths.map(x=>'<col style="width:'+x/total*100+'%">').join('')+'</colgroup><thead>'+tr(section.rows[0])+'</thead><tbody>'+section.rows.slice(1).map(tr).join('')+'</tbody></table>'}
 let html=report.sections.map((section,i)=>'<section class="statement '+(section.groups===2?'balance-print break':'results-print')+'"><h1>'+safe(section.title)+'</h1>'+report.meta.map((x,j)=>'<p class="meta '+(j===2?'warning':'')+'">'+safe(x)+'</p>').join('')+table(section)+(section.groups===2?'<p><strong>Diferencia ecuación contable: proyección '+money(report.check)+' COP · histórico '+money(report.historyCheck)+' COP.</strong></p>':'')+'<p>AV = análisis vertical (ingresos netos o activo total). Variación = proyectado menos histórico. — = valor histórico no informado.</p></section>').join('');
 html+='<section class="break indicators-print"><h1>INDICADORES FINANCIEROS Y VALIDACIONES</h1><table class="indicators"><thead><tr><td class="header">Indicador</td><td class="header">Resultado proyectado</td><td class="header">'+safe(report.historyYear?'Histórico '+report.historyYear:'Histórico')+'</td></tr></thead><tbody>'+report.indicators.map(i=>'<tr><td>'+safe(i.label)+'</td><td class="num">'+safe(i.type==='pct'?pct(i.value):money(i.value)+(i.type==='money'?' COP':''))+'</td><td class="num">'+safe(i.type==='pct'?pct(i.historical):money(i.historical)+(i.type==='money'&&validNumber(i.historical)?' COP':''))+'</td></tr>').join('')+'</tbody></table><p>Las cifras estimadas son exclusivamente para planeación. El cuadre aritmético no acredita la existencia de activos, pasivos ni ingresos.</p>'+report.warnings.map(x=>'<p>'+safe(x)+'</p>').join('')+'</section>';
 win.document.write('<!doctype html><html lang="es"><head><meta charset="utf-8"><title>'+safe(title)+'</title><style>@page{size:legal portrait;margin:11mm}@page balance{size:legal landscape;margin:10mm}@page portrait{size:legal portrait;margin:11mm}.balance-print{page:balance}.results-print,.indicators-print{page:portrait}*{box-sizing:border-box}body{font:9pt/1.2 Calibri,Arial,sans-serif;color:#17292d;margin:0}h1{text-align:center;font-size:14pt;margin:0 0 4pt}p{text-align:justify;margin:5pt 0}.meta{text-align:center;margin:3pt 0}.warning{font-weight:bold;color:#873a28}table{border-collapse:collapse;width:100%;table-layout:fixed;margin:6pt 0;font-size:9pt}table.wide{font-size:7.5pt}td{border:1px solid #bcc8cb;padding:1.3pt 2pt;vertical-align:middle;overflow-wrap:break-word}td.num{text-align:right;font-variant-numeric:tabular-nums;white-space:normal}.header{color:white;background:#174b54;text-align:center!important;font-weight:bold}.group{font-weight:bold;background:#dcebeb}.total{font-weight:bold;background:#eff5f5}.gap,.empty{border-color:transparent}.break{break-before:page}thead{display:table-header-group}tr{break-inside:avoid}h1{break-after:avoid}.indicators{width:70%;margin:10pt auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}</style></head><body>'+html+'</body></html>');win.document.close();setTimeout(()=>{win.focus();win.print()},450);toast('Elige Guardar como PDF en el diálogo de impresión. El balance se prepara en oficio horizontal y el estado de resultados en oficio vertical.');
}
