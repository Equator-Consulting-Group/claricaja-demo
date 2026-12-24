// Pantalla del laboratorio de Tomás (0.2), conectada al único motor (src/laboratorio) por src/pantalla/lab.ts.
// Cambios frente a su versión: elegir el local (0.2 o 0.3), Claricaja Pro como B, fechas y nombres desde el local,
// y la exportación del POS armada desde las filas. Datos SINTÉTICOS.
import * as Lab from "../nucleo/pantalla/lab.js";
const $=id=>document.getElementById(id),fields=[...document.querySelectorAll('#setup select,#setup input')];
const money=v=>v==null?'—':(v<0?'−':'')+'$'+(Math.abs(v)/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=v=>v.toLocaleString('en-US'),pct=v=>v==null?'—':v.toFixed(2)+'%',signed=(x,fmt=money)=>(x>0?'+':'')+fmt(x);
const color=(x,dir=1)=>x*dir<0?'bad':x*dir>0?'good':'';
const table=(h,rows)=>'<div class="scroll"><table><thead><tr>'+h.map(t=>'<th>'+t+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(t=>'<td>'+t+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
const card=(name,v,s='',cls='')=>'<div class="card"><small>'+name+'</small><b class="'+cls+'">'+v+'</b><small>'+s+'</small></div>';
const panel=(title,body)=>'<section class="panel"><h2>'+title+'</h2>'+body+'</section>';
const note=t=>'<div class="note">'+t+'</div>';
let lab=null,running=false,timer,tab=0,which='B',chosen=-1,items=[],skus=[];
const textOption=id=>$(id).selectedOptions[0].text;
function settings(){
 $('change').disabled=!!lab||$('policy').value!=='scale';
 $('accept').disabled=!!lab||$('policy').value==='same';
 $('hint').textContent=({'pro':'B es Claricaja Pro: pronóstico que corrige faltantes y aprende el calendario. En el local 0.3 también decide las tandas del día.','mean':'B propone la media de ventas del mismo día de las últimas seis semanas disponibles, más 14 %. Si falta el último cierre, se abstiene.','scale':'B ajusta la cantidad que su gerente prepararía cada mañana según el porcentaje elegido.','same':'Prueba de control. Con costo B igual a cero, los dos resultados deben coincidir al centavo.'})[$('policy').value]+' La semilla permite repetir los mismos eventos externos.';
}
$('policy').onchange=settings;$('model').onchange=settings;
function init(){
 if(lab)return;
 if(!fields.every(i=>i.disabled||i.reportValidity()))throw Error('Revisa los parámetros.');
 const c=Object.fromEntries(fields.map(i=>[i.id,i.id==='fee'?Math.round(100*Number(i.value)):i.id==='seed'||i.id==='change'||i.id==='accept'||i.id==='days'?Number(i.value):i.value]));
 lab=Lab.create(c);items=lab.local.platos.map(p=>p.plato[0].toUpperCase()+p.plato.slice(1));skus=lab.local.insumos.map(x=>x.insumo[0].toUpperCase()+x.insumo.slice(1));fields.forEach(i=>i.disabled=true);$('options').open=false;
 $('settings').textContent=textOption('model')+'   ·   '+textOption('scenario')+'   ·   B  /  '+textOption('policy')+'   ·   Semilla '+c.seed+'   ·   '+c.days+' días de prueba';
}
function draw(){
 const n=lab?.index||0,total=lab?.end||365+Number($('days').value),done=n===total,percent=Math.floor(n*100/total);
 $('status').textContent=(done?'Finalizada':running?'En curso':n?'En pausa':'Lista para iniciar')+'   ·   '+(n<(lab?.historiaDias??365)?'Año 1  /  Historial':'Año 2  /  Comparación A y B');
 $('clock').textContent=(n?lab.date(n-1)+'   ·   ':'')+n+' de '+total+' días   ·   '+percent+' %';
 $('progress').style.width=(n*100/total)+'%';$('progress').parentNode.setAttribute('aria-valuenow',percent);
 $('run').textContent=running?'Pausar':n?'Reanudar':'Iniciar';$('run').disabled=done;
 $('step').disabled=running||done;$('finish').disabled=running||done;$('save').disabled=!n;
 if(!n){$('content').innerHTML=panel('Cómo empezar',note('Pulsa <b>Iniciar</b> para ver avanzar el restaurante o <b>Ir al cierre</b> para ver el resultado completo. En el año 1 opera el gerente. En el año 2 se comparan dos copias del mismo local. A mantiene la gestión habitual y B recibe la regla seleccionada.')+'<p style="margin-top:12px">Para comprobar que el laboratorio es neutral, elige <b>Mismo gerente que A</b> y deja el costo en cero. Después prueba un ajuste de −20 % y revisa los pedidos perdidos.</p>');return}
 const {H,A,B}=lab.rows,paired=A.length>0;
 const a=Lab.totals(paired?A:H),b=paired?Lab.totals(B):null;
 if(tab===0)summary(a,b,H,A,B);
 if(tab===1)daily();
 if(tab===2)finance(a,b,paired?A:H,B);
 if(tab===3)audit();
}
function chart(data){
 const lo=Math.min(...data,0),hi=Math.max(...data,0),span=hi-lo||1;
 const y=n=>174-153*(n-lo)/span,x=i=>78+524*i/Math.max(1,data.length-1);
 let svg='<svg viewBox="0 0 620 210" role="img" aria-label="Serie acumulada en dólares">';
 for(let v of new Set([lo,hi,0,...(lo===0||hi===0?[(hi+lo)/2]:[])])){
 if(v!==0&&Math.abs(y(v)-y(0))<16)continue;
 svg+='<line x1="78" x2="602" y1="'+y(v)+'" y2="'+y(v)+'" stroke="'+(v===0?'#9aafb3':'#e5eaec')+'"/><text x="68" y="'+(y(v)+4)+'" text-anchor="end">'+num(Math.round(v/100))+'</text>'}
 return svg+'<polyline fill="none" stroke="#147b70" stroke-width="2.6" points="'+data.map((v,i)=>x(i)+','+y(v)).join(' ')+'"/><circle cx="'+x(data.length-1)+'" cy="'+y(data.at(-1))+'" r="4" fill="#155866"/><text x="78" y="201">Inicio</text><text x="602" y="201" text-anchor="end">Día '+(data.length-1)+'</text></svg>'
}
function summary(a,b,H,A,B){
 const delta=b?b.profit-a.profit:0;
 const cards=b?card('Utilidad B − A',signed(delta),'USD · después del costo B',color(delta))+card('Merma B − A',signed(b.waste-a.waste),'Insumos y platos',color(b.waste-a.waste,-1))+card('Servicio B − A',signed(b.service-a.service,v=>v.toFixed(2)+' pp'),'Puntos porcentuales',color(b.service-a.service))+card('Pedidos perdidos B − A',signed(b.lost-a.lost,num),'Solo evaluación',color(b.lost-a.lost,-1)):
 card('Ventas',money(a.sales),'Acumuladas')+card('Utilidad operativa',money(a.profit),'Acumulada')+card('Merma',money(a.waste),'Costo total')+card('Servicio',pct(a.service),'Solo evaluación');
 let s=[0];(b?B:H).forEach((r,i)=>s.push(s.at(-1)+r.profit-(b?A[i].profit:0)));
 const r=(b?B:H).at(-1);
 let body=chart(s);
 if(b)body+=note(delta===0?'La diferencia económica es cero. Verifica también el servicio y las decisiones.':('B genera <b>'+money(Math.abs(delta))+(delta<0?' menos':' más')+'</b> de utilidad que A. '+(b.lost>a.lost?'Deja '+num(b.lost-a.lost)+' pedidos adicionales sin servir.':b.lost<a.lost?'Atiende '+num(a.lost-b.lost)+' pedidos adicionales.':'Atiende el mismo número de pedidos.')));
 else body+=note('Al completar 365 días se copian las existencias, los pedidos pendientes, el historial y las cuentas. La comparación empieza al día siguiente.');
 const detail=table(['Último día',r.date],[['Plan de producción',Lab.sum(r.target)],['Preparados',Lab.sum(r.made)],['Vendidos',r.served],['Sobrantes',r.unsold],['Pedidos perdidos',r.lost],['Utilidad del día',money(r.profit)]])+'<p class="note">'+r.decision+' · '+r.attendance+' personas en turno'+(r.anomaly?' · '+r.anomaly:'')+'</p>';
 let more=b?table(['Acumulado del período','A · Gerente','B · Prueba','B − A'],[['Ventas','sales'],['Costo vendido','cogs'],['Merma','waste'],['Costo adicional','extra'],['Utilidad operativa','profit'],['Pedidos servidos','served',num],['Servicio','service',pct],['Pedidos perdidos','lost',num]].map(([name,key,fmt=money])=>[name,fmt(a[key]),fmt(b[key]),signed(b[key]-a[key],key==='service'?v=>v.toFixed(2)+' pp':fmt)])):table(['Año 1','Total'],[['Pedidos servidos',num(a.served)],['Pedidos perdidos',num(a.lost)],['Días con incidencias POS',a.errors]]);
 $('content').innerHTML='<div class="cards">'+cards+'</div><div class="pair">'+panel(b?'Diferencia acumulada de utilidad · USD':'Utilidad acumulada del historial · USD',body)+panel(b?'Cierre del local B':'Cierre del local',detail)+'</div>'+panel(b?'Comparación del año 2':'Historial',more+(b?note('B aceptó '+b.accepted+' propuestas en '+B.length+' días. El plan cambió '+b.changed+' veces. A y B recibieron '+num(b.requests)+' solicitudes cada uno.'):''));
}
function daily(){
 const rows=lab.rows,sel=rows.A.length?which:'H',v=rows[sel],i=chosen<0?v.length-1:Math.min(chosen,v.length-1),r=v[i];
 const options=Object.keys(rows).filter(k=>rows[k].length).map(k=>'<option value="'+k+'" '+(k===sel?'selected':'')+'>'+({H:'Historial',A:'A · Gerente',B:'B · Prueba'})[k]+'</option>').join('');
 const controls='<div class="line"><div class="left"><select aria-label="Rama" id="world">'+options+'</select><button id="prev" '+(i?'':'disabled')+'>Anterior</button><input aria-label="Día del período" type="number" id="day" value="'+(i+1)+'" min="1" max="'+v.length+'"><button id="next" '+(i===v.length-1?'disabled':'')+'>Siguiente</button><button id="last">Último día</button></div><b>'+r.date+' · '+r.decision+'</b></div>';
 let both='';
 if(sel!=='H'){
 const a=rows.A[i],b=rows.B[i];
 both=note('Mismo día en ambas ramas · B − A &nbsp; / &nbsp; Utilidad <b>'+signed(b.profit-a.profit)+'</b> &nbsp; / &nbsp; Merma <b>'+signed(b.waste-a.waste)+'</b> &nbsp; / &nbsp; Pedidos perdidos <b>'+signed(b.lost-a.lost,num)+'</b>')
 }
 let rows1=items.map((t,j)=>[t,r.plan[j],r.proposed?.[j]??'—',r.target[j],r.made[j],r.sold[j],r.made[j]-r.sold[j],r.noStock[j],r.noTime[j]]);
 $('content').innerHTML='<section class="panel">'+controls+both+table(['Plato','Gerente','Propuesta','Plan final','Hechos','Ventas','Sobran','Sin plato','Sin cupo'],rows1)+note('A las 08:30 se usaron '+r.evidence.length+' cierres disponibles. '+r.limited+' unidades del plan quedaron sin preparar. '+(r.anomaly||'POS disponible al día siguiente.')+' Las pérdidas por falta de plato o capacidad solo las conoce el evaluador.')+'</section>'+
 panel('Inventario · unidades de receta',table(['Insumo','Inicio','Vencido','Entrada','Consumo','Cierre','Pedido','Costo usado'],skus.map((t,j)=>[t,r.open[j],r.expired[j],r.inbound[j],r.used[j],r.close[j],r.order[j],money(r.costs[j])])))+
 panel('Caja del día · USD',table(['Inicio','Efectivo','Cobros tarjeta','Pagos planta','Personal','Fijos','Prueba','Cierre'],[[r.cash0,r.sales-r.card,r.collected,r.paid,r.labor,r.fixed,r.extra,r.cash].map(money)]))+
 panel('Servicio cada 15 minutos · vista del evaluador',table(['Hora','Solicitudes','Ventas','Sin plato','Sin cupo','Ingresos'],r.slots.map(([s,a,b,c,d,e])=>[(10+(s>>2))+':'+String(s%4*15).padStart(2,'0'),a,b,c,d,money(e)])));
 $('world').onchange=e=>{which=e.target.value;chosen=i;daily()};$('day').onchange=e=>{chosen=Math.max(0,Math.min(v.length-1,Math.round(+e.target.value)-1));daily()};
 $('prev').onclick=()=>{chosen=i-1;daily()};$('next').onclick=()=>{chosen=i+1;daily()};$('last').onclick=()=>{chosen=-1;daily()}
}
function finance(a,b,A,B){
 const acc=(t,v)=>{const r=v.at(-1);return [t.sales,-t.cogs,-t.prepWaste,-t.spoil,-t.labor,-t.fixed,-t.fee,-t.extra,t.profit,v[0].cash0,t.sales-t.card,t.collected,-t.paid,-t.labor-t.fixed-t.extra,r.cash,r.inventory,r.ar,r.ap]};
 const x=acc(a,A),y=b?acc(b,B):null;
 $('content').innerHTML=panel('Resultados del período y conciliación de caja',table(['Concepto · USD',...(b?['A · Gerente','B · Prueba','B − A']:['Historial'])],['Ingresos','Costo de platos vendidos','Platos sobrantes','Insumos vencidos','Personal','Gastos fijos','Comisiones tarjeta','Costo de prueba','Utilidad operativa','Caja inicial','Ventas en efectivo','Depósitos netos de tarjetas','Pagos a planta','Personal, fijos y prueba','Caja final','Inventario al costo','Por cobrar al cierre','Por pagar al cierre'].map((k,i)=>[k,money(x[i]),...(b?[money(y[i]),signed(y[i]-x[i])]:[])]))+note('Una venta con tarjeta genera un cobro dos días después. La planta se paga a siete días. Una entrada de inventario se reconoce como costo al vender o descartar el producto. Los saldos finales incluyen obligaciones heredadas del historial.'))
}
function download(name,text,type='application/json'){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1500)
}
function session(){return {warning:Lab.warning,version:Lab.version,config:lab.c,index:lab.index}}
function audit(){
 const keys=Object.keys(lab.rows).filter(k=>lab.rows[k].length);
 $('content').innerHTML=panel('Controles ejecutados al cierre de cada día',table(['Período','Días cerrados','POS ausente','POS tardío','Balance físico y financiero'],keys.map(k=>{let v=lab.rows[k];return [k,v.length,v.filter(r=>r.available===null).length,v.filter(r=>r.anomaly==='POS tardío').length,'Conciliado']}))+
 note('Los controles revisan cantidades por insumo, costo de producción y desperdicio, patrimonio y pedidos. Estos controles verifican coherencia interna. Para medir realismo se requieren datos autorizados del local.'))+
 panel('Exportar para revisión','<div class="left" style="margin-top:16px"><button id="csv">Resumen diario · CSV</button><button id="pos">POS observado · JSON</button><button id="raw">Evaluador privado · JSON</button></div>'+note('El POS contiene cierres y tickets disponibles al corte. Los archivos del evaluador y el CSV incluyen demanda oculta. Nunca los entregues al sistema de decisión. Guardar sesión conserva la configuración y el día para repetir el cálculo.')); 
 $('csv').onclick=()=>{
 const cols=['d','date','sales','cogs','prepWaste','spoil','waste','labor','fixed','fee','extra','profit','cash','inventory','ar','ap','requests','served','lost','decision','anomaly'];
 const csv=[['warning','world',...cols].join(',')];for(let k of keys)for(let r of lab.rows[k])csv.push([Lab.warning,k,...cols.map(f=>r[f])].join(','));
 download('QSR_'+lab.c.seed+'_privado_centavos.csv',csv.join('\r\n'),'text/csv;charset=utf-8')};
 $('pos').onclick=()=>{
 const o={warning:Lab.warning,version:Lab.version,unit:'USD cents',items,prices:lab.local.platos.map(p=>Math.round(p.precio*100)),ticket_fields:['slot_15min_from_open','item_index','card_flag'],worlds:{}};
 for(let k of keys){const v=lab.rows[k],d=v.at(-1).d,comun=k==='H'?[]:lab.rows.H;
 o.worlds[k]={cutoff:lab.date(d)+'T23:59:59-05:00',records:[...comun,...v].filter(r=>r.available!==null&&r.available<=d).map(r=>({date:r.date,available:lab.date(r.available),sales:r.sold,revenue:r.sales,tickets:r.tickets}))}}
 download('QSR_POS_observado.json',JSON.stringify(o))};
 $('raw').onclick=()=>download('QSR_evaluador_PRIVADO.json',JSON.stringify({...session(),unit:'USD cents',items,skus,rows:lab.rows}))
}
function stop(){running=false;clearTimeout(timer)}
function safe(f){try{$('error').textContent='';f()}catch(e){stop();$('error').textContent='Ejecución detenida. '+e.message;$('run').textContent='Reanudar';console.error(e)}}
function run(n){init();for(let i=0;i<n&&lab.index<lab.end;i++)lab.advance();if(lab.index===lab.end)stop();draw()}
function tick(){safe(()=>{run(+$('speed').value);if(running)timer=setTimeout(tick,240)})}
$('run').onclick=()=>{if(running){stop();draw()}else{running=true;tick()}};
$('step').onclick=()=>safe(()=>run(1));$('finish').onclick=()=>safe(()=>run(730));
function reset(){
 stop();lab=null;chosen=-1;which='B';fields.forEach(i=>i.disabled=false);$('options').open=true;$('settings').textContent='Configurar experimento';settings();draw()
}
$('reset').onclick=()=>{if(!lab||confirm('¿Iniciar una sesión nueva? Guarda la actual si deseas recuperarla.'))safe(reset)};
$('days').onchange=draw;
$('save').onclick=()=>download('QSR_sesion_'+lab.c.seed+'.json',JSON.stringify(session(),null,2));
$('load').onclick=()=>{stop();draw();$('file').click()};
$('file').onchange=async e=>{
 const file=e.target.files[0];if(!file)return;e.target.value='';
 try{
 if(file.size>20000000)throw Error('Archivo demasiado grande.');
 const s=JSON.parse(await file.text()),c=Lab.config({model:'0.2',...s.config});
 if(!['0.2.0',Lab.version].includes(s.version)||!Array.from($('days').options).some(o=>+o.value===c.days)||!Number.isInteger(s.index)||s.index<1||s.index>365+c.days)throw Error('Sesión incompatible.');
 if(lab&&!confirm('¿Sustituir la sesión actual?'))return;
 reset();fields.forEach(i=>i.value=i.id==='fee'?c.fee/100:c[i.id]);settings();safe(()=>run(s.index))
 }catch(err){$('error').textContent='No se pudo abrir la sesión. '+err.message}
};
document.querySelectorAll('nav button').forEach((b,i)=>b.onclick=()=>{tab=i;document.querySelector('.active').classList.remove('active');b.classList.add('active');draw()});
settings();draw()
// Atajos por enlace: ?modelo=0.2|0.3&escenario=regular&b=mean&semilla=42&pestana=0..3&fin=1 (abre la sesión ya cerrada).
{const q=new URLSearchParams(location.search),map={modelo:'model',escenario:'scenario',b:'policy',semilla:'seed',aceptacion:'accept',ajuste:'change',dias:'days'};
 for(const [k,id] of Object.entries(map))if(q.has(k))$(id).value=q.get(k);settings();
 if(q.has('pestana')){tab=+q.get('pestana');const bs=document.querySelectorAll('nav button');document.querySelector('.active').classList.remove('active');bs[tab].classList.add('active')}
 if(q.has('fin'))safe(()=>run(730));}
