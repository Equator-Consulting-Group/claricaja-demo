// Generado desde src/laboratorio/local.ts. No editar aquí.
// El restaurante: un día a la vez, con estado que se puede copiar para comparar dos ramas.
// Tres registros separados (encargo de Tomás, pág. 6):
// - lo que pasó de verdad (estado y resultados por día, para el evaluador),
// - lo que sabe el gerente (`vista`: ventas y faltantes que ya llegaron a sus registros),
// - las cuentas, en centavos, con controles que deben cuadrar al centavo cada día.

import { REVISION, llegan, minutosPaso,                                    } from "./mundo.js";
import { cocinaHabitual, planTipico,                                                         } from "./gerente.js";

const MS_DIA = 86400000;
const masDias = (f        , n        ) => new Date(Date.parse(f + "T00:00:00Z") + n * MS_DIA).toISOString().slice(0, 10);
const horaClave = (fecha        , h        ) => `${fecha}T${String(h).padStart(2, "0")}:00`;
const ventana = (p       ) => p.minutosPreparacion + REVISION;

/** Un lote de platos. Su costo se reparte al cerrarlo: vendidos al costo vendido, el resto a merma. */
                                                                                                                                
                                                                                              
                                                                       
                                                 
                                                                                                           

/** Lo que el gerente tiene en sus registros. */
                        
                                              
                                                
                                
                                                                            
                                                                                         
 

                         
                                                      
              
                       
                    
               
                         
                        
                            
                            
               
 

/** Foto de un paso de 5 minutos de un plato, para ver un día en pantalla. */
                            
                 
                 
                        
                 
                   
                   
                  
                   
                  
                                                                           
                                                                                         
                
 

                                 
                
                   
                   
               
                                   
               
                   
                        
                     
                     
                   
                                                           
                     
                  
                                                              
                   
                                                                        
                           
                   
                             
                        
                     
                        
 

                         
                 
                       
                      
                    
                       
                     
                   
                
                       
                   
 

/** Detalle de un día para la pantalla del laboratorio y la auditoría (vectores en el orden de platos e insumos del local). */
                             
                                                                                                                                                     
                                                                         
                             
                                                                     
                     
                    
                                                                                                          
                         
                                                                              
                      
                                                                              
                          
                                                                                                             
                                                                                                                         
 

                               
                
               
                                                               
                                  
                                                                              
                                                                 
                                                    
                      
                           
                          
                 
                   
                  
                     
                                                                                                         
                                                        
                    
                                                                                             
                  
                       
 

const ceroDinero = ()         => ({ ventas: 0, costoVendido: 0, mermaPlatos: 0, mermaBase: 0, mermaInsumos: 0, comisiones: 0, personal: 0, fijos: 0, costoSistema: 0, utilidad: 0 });

/** Saca `n` unidades de un lote y devuelve su costo (al centavo, sin perder restos). */
function sacar(l                                         , n        )         {
  const c = n >= l.cantidad ? l.costoCent : Math.round((l.costoCent * n) / l.cantidad);
  l.cantidad -= n;
  l.costoCent -= c;
  return c;
}

const disponible = (b              , insumo        ) => b.reduce((a, l) => a + (l.insumo === insumo ? l.cantidad : 0), 0);

/** Consume de la bodega lo más próximo a vencer. Devuelve el costo. Supone que alcanza. */
function consumir(b              , insumo        , n        )         {
  let costo = 0;
  for (const l of b) {
    if (n <= 0) break;
    if (l.insumo !== insumo || l.cantidad === 0) continue;
    const k = Math.min(n, l.cantidad);
    costo += sacar(l, k);
    n -= k;
  }
  if (n > 0) throw new Error(`bodega negativa: ${insumo}`);
  return costo;
}

function ordenarBodega(b              ) {
  b.sort((x, y) => (x.venceDia < y.venceDia ? -1 : x.venceDia > y.venceDia ? 1 : 0));
  for (let i = b.length - 1; i >= 0; i--) if (b[i].cantidad === 0) b.splice(i, 1);
}

const valorBodega = (b              ) => b.reduce((a, l) => a + l.costoCent, 0);

/** Necesidad de insumos para un plan de platos. */
function necesidad(local       , plan                        , soloBase          )                         {
  const out                         = {};
  const enBase = new Set(local.insumos.filter((i) => i.enBase).map((i) => i.insumo));
  for (const p of local.platos) {
    for (const [i, q] of Object.entries(p.receta)) {
      if (soloBase !== undefined && enBase.has(i) !== soloBase) continue;
      out[i] = (out[i] ?? 0) + q * (plan[p.plato] ?? 0);
    }
  }
  return out;
}

/** Estado del primer día: bodega con unos días de insumos, caja con el patrimonio inicial. */
export function estadoInicial(m       )         {
  const l = m.local;
  const bodega               = [];
  if (l.inventario) {
    const tipico = Object.fromEntries(l.platos.map((p) => [p.plato, planTipico(p)]));
    const nec = necesidad(l, tipico);
    for (const ins of l.insumos) {
      const cantidad = ins.inicial ?? Math.ceil((nec[ins.insumo] ?? 0) * Math.min(l.inventario.diasInventarioInicial, ins.vidaDias));
      if (cantidad > 0) bodega.push({ insumo: ins.insumo, cantidad, costoCent: cantidad * ins.costoCent, venceDia: masDias(l.desde, ins.vidaDias) });
    }
    ordenarBodega(bodega);
  }
  const caja = l.caja?.patrimonioInicialCent ?? 0;
  return {
    dia: 0, bodega, pedidos: [], caja, porCobrar: [], porPagar: [],
    patrimonioInicial: caja + valorBodega(bodega), utilidadAcumulada: 0,
    vista: {
      historial: new Map(l.platos.map((p) => [p.plato, new Map()])),
      sinProducto: new Map(l.platos.map((p) => [p.plato, new Map()])),
      cierresConocidos: new Set(), porLlegar: [],
    },
  };
}

/** Copia independiente del estado (para abrir dos ramas desde la misma historia). */
export function copiarEstado(e        )         {
  return structuredClone(e);
}

                              
                                               
                                   
                                                                                  
                    
 

/** Simula el próximo día del mundo con esta rama. Cambia `e` y devuelve lo que pasó. */
export function simularDia(e        , m       , rama      , opciones              = {})               {
  const l = m.local;
  const di = e.dia;
  const dia = m.dias[di];
  const fecha = dia.fecha;
  const errores           = [];
  const d = ceroDinero();
  const inicio = l.apertura * 60, finDia = l.cierre * 60;
  const valorInicio = valorBodega(e.bodega);
  let entradas = 0;
  const PASO = minutosPaso(l);
  const nI = l.insumos.length, idxIns = new Map(l.insumos.map((x, k) => [x.insumo, k]));
  const det = {
    apertura: l.insumos.map((x) => disponible(e.bodega, x.insumo)), vencido: Array(nI).fill(0), entrada: Array(nI).fill(0),
    consumo: Array(nI).fill(0), cierre: Array(nI).fill(0), pedido: Array(nI).fill(0), costoUsado: Array(nI).fill(0),
  };
  const cajaInicio = e.caja;
  let cobrado = 0, pagado = 0, ventasTarjeta = 0;
  const gastar = (insumo        , n        ) => {
    const c = consumir(e.bodega, insumo, n);
    const k = idxIns.get(insumo) ;
    det.consumo[k] += n; det.costoUsado[k] += c;
    return c;
  };

  // --- Apertura: cobros, pagos, vencimientos y entregas de la planta.
  if (l.caja) {
    for (const c of e.porCobrar) if (c.dia <= fecha) { e.caja += c.cent; cobrado += c.cent; }
    e.porCobrar = e.porCobrar.filter((c) => c.dia > fecha);
    for (const p of e.porPagar) if (p.dia <= fecha) { e.caja -= p.cent; pagado += p.cent; }
    e.porPagar = e.porPagar.filter((p) => p.dia > fecha);
  }
  for (const lote of e.bodega) if (lote.venceDia <= fecha && lote.cantidad > 0) { d.mermaInsumos += lote.costoCent; det.vencido[idxIns.get(lote.insumo) ] += lote.cantidad; lote.cantidad = 0; lote.costoCent = 0; }
  ordenarBodega(e.bodega);
  const recibir = (lista          , fraccion        ) => {
    for (const p of lista) {
      const ins = l.insumos.find((i) => i.insumo === p.insumo) ;
      // Lo que no cabe en la bodega no se recibe ni se paga.
      const espacio = ins.capacidad === undefined ? Infinity : ins.capacidad - disponible(e.bodega, p.insumo);
      const cantidad = Math.min(Math.floor(p.cantidad * fraccion), espacio);
      if (cantidad <= 0) continue;
      const costo = cantidad * (dia.costoInsumos?.[p.insumo] ?? ins.costoCent);
      e.bodega.push({ insumo: p.insumo, cantidad, costoCent: costo, venceDia: masDias(fecha, ins.vidaDias) });
      entradas += costo; recibidoHoy += costo;
      det.entrada[idxIns.get(p.insumo) ] += cantidad;
    }
    ordenarBodega(e.bodega);
  };
  let recibidoHoy = 0;
  const llegaHoy = e.pedidos.filter((p) => p.llegaDia <= fecha);
  e.pedidos = e.pedidos.filter((p) => p.llegaDia > fecha);
  let tardias           = [];
  if (dia.entrega === "tarde") tardias = llegaHoy;
  else recibir(llegaHoy, dia.fraccionEntrega ?? (dia.entrega === "parcial" ? (l.inventario?.fraccionParcial ?? 1) : 1));
  // Lo recibido se paga a la planta en un plazo (un solo pago por día).
  const pagarRecibido = () => {
    if (recibidoHoy && l.caja && l.inventario) e.porPagar.push({ dia: masDias(fecha, l.inventario.pagoPlantaDias), cent: recibidoHoy });
    recibidoTotal += recibidoHoy; recibidoHoy = 0;
  };
  let recibidoTotal = 0;
  pagarRecibido();

  // --- Personal.
  const personas = l.personal ? l.personal.personas - dia.ausentes : Infinity;
  if (l.personal) d.personal = personas * l.personal.salarioDiaCent; // se paga a quien vino
  if (l.caja) d.fijos = l.caja.gastosFijosDiaCent;

  // --- 08:30: quién decide hoy y el plan.
  const aceptacion = rama.aceptacion ?? 1;
  if (rama.sistema) d.costoSistema = rama.costoSistemaDiaCent ?? 0;
  const vistaPlatos = l.platos.map((p) => ({ plato: p, historial: e.vista.historial.get(p.plato) , sinProducto: e.vista.sinProducto.get(p.plato)  }));
  const info             = {
    fecha, local: l, platos: vistaPlatos, cierresConocidos: e.vista.cierresConocidos,
    bodega: Object.fromEntries(l.insumos.map((i) => [i.insumo, disponible(e.bodega, i.insumo)])),
    enCamino: Object.fromEntries(l.insumos.map((i) => [i.insumo, e.pedidos.filter((p) => p.insumo === i.insumo).reduce((a, p) => a + p.cantidad, 0)])),
    personas: Number.isFinite(personas) ? personas : 0, aviso: dia.aviso, planBase: {},
  };
  const limpiar = (plan                                           ) => plan && Object.fromEntries(l.platos.map((p) => [p.plato, Math.max(0, Math.round(Number(plan[p.plato]) || 0))]));
  const planBase = limpiar(rama.habitual.planear?.(info)) ?? Object.fromEntries(l.platos.map((p) => [p.plato, planTipico(p, fecha)]));
  info.planBase = planBase;
  // El sistema propone (o se abstiene) y el gerente acepta o rechaza la propuesta del día.
  let plan = planBase;
  let sugerencia                             = "no-hay";
  let propuesta                                = null;
  let usaSistema = false;
  if (rama.sistema) {
    propuesta = rama.sistema.planear ? limpiar(rama.sistema.planear(info)) : planBase;
    if (!propuesta) sugerencia = "abstencion";
    else if (dia.sorteoAceptacion < aceptacion) { plan = propuesta; sugerencia = "aceptada"; usaSistema = true; }
    else sugerencia = "rechazada";
  }
  const g          = usaSistema ? rama.sistema  : rama.habitual;
  const cambioPlan = l.platos.some((p) => plan[p.plato] !== planBase[p.plato]);

  // --- La cocina prepara la base (lo perecible de la receta), con lo que hay y con quien hay.
  const base = new Map                                                 (l.platos.map((p) => [p.plato, { cantidad: l.planDeLaManana ? 0 : Infinity, costoCent: 0 }]));
  const basePreparada = new Map                (l.platos.map((p) => [p.plato, 0]));
  const insumosBase = l.insumos.filter((i) => i.enBase).map((i) => i.insumo);
  const prepararBase = (objetivo                        ) => {
    if (!l.planDeLaManana || !l.inventario) {
      if (l.planDeLaManana) for (const p of l.platos) { const b = base.get(p.plato) ; const k = Math.max(0, objetivo[p.plato] ?? 0); b.cantidad += k; basePreparada.set(p.plato, basePreparada.get(p.plato)  + k); }
      return;
    }
    // Se prepara de a un plato por vez, rotando entre platos, mientras alcancen el personal y los insumos.
    const quiero = l.platos.map((p) => Math.max(0, objetivo[p.plato] ?? 0));
    let cap = l.personal ? personas * l.personal.platosBasePorPersona - [...basePreparada.values()].reduce((a, b) => a + b, 0) : Infinity;
    const recetaBase = l.platos.map((p) => Object.entries(p.receta).filter(([i]) => insumosBase.includes(i)));
    const max = Math.max(0, ...quiero);
    for (let k = 0; k < max && cap > 0; k++) {
      for (let pi = 0; pi < l.platos.length && cap > 0; pi++) {
        if (k >= quiero[pi] || !recetaBase[pi].every(([i, q]) => disponible(e.bodega, i) >= q)) continue;
        cap--;
        const b = base.get(l.platos[pi].plato) ;
        for (const [i, q] of recetaBase[pi]) b.costoCent += gastar(i, q);
        b.cantidad++;
        basePreparada.set(l.platos[pi].plato, basePreparada.get(l.platos[pi].plato)  + 1);
      }
    }
    ordenarBodega(e.bodega);
  };
  prepararBase(plan);

  // --- El servicio, cada 5 minutos.
  const rs                   = l.platos.map((p) => ({
    fecha, producto: p.plato, politica: g.nombre, dias: 1, plan: plan[p.plato], planBase: planBase[p.plato],
    basePreparada: 0, baseBotada: 0, preparadas: 0, vendidas: 0, sustitutos: 0, botadas: 0, perdidas: 0, perdidasPersonal: 0,
    clientes: 0, minutosSinProducto: 0, minutosEspera: 0, costoMerma: 0, margenPerdido: 0,
  }));
  const lotes                = l.platos.map(() => []);
  const colas             = l.platos.map(() => []);
  const ventasHoy                        = l.platos.map(() => new Map());
  const vivo = l.fuentes.posEnVivo;
  const cocinaReg = l.fuentes.cocina;
  let cupo = Infinity;
  const precioCent = l.platos.map((p) => Math.round(p.precio * 100));

  // Cierra un lote: lo vendido va al costo vendido y el resto a merma (un solo redondeo por lote).
  const cerrarLote = (x           ) => {
    const vendido = x.inicial ? Math.round((x.costoCent * x.vendidos) / x.inicial) : 0;
    d.costoVendido += vendido;
    d.mermaPlatos += x.costoCent - vendido;
  };
  const purgar = (pi        ) => { lotes[pi] = lotes[pi].filter((x) => { if (x.cantidad > 0) return true; cerrarLote(x); return false; }); };
  const intervalos             = [];
  const tickets             = [];
  const vender = (pi        , n        , tarjeta         , t        ) => {
    // Sale lo más viejo primero. Devuelve cuántos se vendieron.
    let hechos = 0;
    for (const lote of lotes[pi]) {
      if (lote.listoEn > t || n <= 0) continue;
      const k = Math.min(lote.cantidad, n);
      lote.cantidad -= k; lote.vendidos += k;
      n -= k; hechos += k;
    }
    if (hechos) {
      const bruto = hechos * precioCent[pi];
      d.ventas += bruto;
      if (tarjeta) ventasTarjeta += bruto; else if (l.caja) e.caja += bruto;
      const iv = Math.floor((t - inicio) / 15);
      if (opciones.detalle) { for (let u = 0; u < hechos; u++) tickets.push([iv, pi, tarjeta ? 1 : 0]); intervalos[iv][2] += hechos; intervalos[iv][5] += bruto; }
      const k = horaClave(fecha, Math.floor(t / 60));
      const mapa = vivo ? e.vista.historial.get(l.platos[pi].plato)  : ventasHoy[pi];
      mapa.set(k, (mapa.get(k) ?? 0) + hechos);
      cupo -= hechos;
      rs[pi].vendidas += hechos;
    }
    return hechos;
  };
  const listasDe = (pi        , t        ) => lotes[pi].reduce((a, x) => a + (x.listoEn <= t ? x.cantidad : 0), 0);

  // Cocinar `q` platos: usa la base y lo que no es base (arroz, envase) de la bodega.
  const cocinar = (pi        , q        , t        , venceEn        )         => {
    const p = l.platos[pi];
    const b = base.get(p.plato) ;
    q = Math.min(q, b.cantidad);
    if (l.inventario) for (const [i, c] of Object.entries(p.receta)) if (!insumosBase.includes(i) || !l.planDeLaManana) q = Math.min(q, Math.floor(disponible(e.bodega, i) / c));
    q = Math.max(0, Math.floor(q));
    if (q <= 0) return 0;
    let costo = 0;
    if (l.inventario) {
      if (l.planDeLaManana) costo += sacar(b, q);
      for (const [i, c] of Object.entries(p.receta)) if (!insumosBase.includes(i) || !l.planDeLaManana) costo += gastar(i, c * q);
      ordenarBodega(e.bodega);
    } else {
      if (l.planDeLaManana) sacar(b, q);
      costo = q * Math.round(p.costo * 100);
      entradas += costo; // sin bodega, lo cocinado se compra en el momento
    }
    lotes[pi].push({ listoEn: t + p.minutosPreparacion, venceEn, cantidad: q, inicial: q, vendidos: 0, costoCent: costo });
    rs[pi].preparadas += q;
    return q;
  };

  const fotos                                                                           = l.platos.map(() => ({ llegaron: 0, cocinar: 0, revision: undefined }));
  const sinPlato = l.platos.map(() => 0), sinCupo = l.platos.map(() => 0);
  for (let i = 0; i < m.pasosPorDia; i++) {
    const t = inicio + i * PASO;
    const iv = Math.floor((t - inicio) / 15);
    if (opciones.detalle && !intervalos[iv]) intervalos[iv] = [iv, 0, 0, 0, 0, 0];
    if ((t - inicio) % REVISION === 0) cupo = Number.isFinite(personas) ? personas * l.personal .ventasPorPersona15 : Infinity;
    if (t === 13 * 60 && tardias.length) {
      recibir(tardias, 1);
      pagarRecibido();
      tardias = [];
      // Con la entrega tarde, la cocina completa la base que faltó.
      const falta = Object.fromEntries(l.platos.map((p) => [p.plato, Math.max(0, plan[p.plato] - basePreparada.get(p.plato) )]));
      prepararBase(falta);
    }
    for (let pi = 0; pi < l.platos.length; pi++) {
      const p = l.platos[pi];
      const r = rs[pi];
      const grabar = opciones.traza?.has(p.plato);
      let cocinadoAhora = 0;
      let revision                       ;
      // 1. Vence lo que pasó su vida útil.
      lotes[pi] = lotes[pi].filter((x) => {
        if (x.venceEn <= t) { r.botadas += x.cantidad; cerrarLote(x); return false; }
        return true;
      });
      // 2. Decisión de cocina.
      if (l.modoCocina === "lote-unico") {
        if (i === 0) {
          const q = l.planDeLaManana ? base.get(p.plato) .cantidad : plan[p.plato];
          cocinadoAhora = cocinar(pi, q, t - p.minutosPreparacion, finDia + 1);
        }
      } else if ((t - inicio) % REVISION === 0 && t + p.minutosPreparacion < finDia) {
        let listas = 0, enPrep = 0, porVencer = 0;
        for (const x of lotes[pi]) {
          if (x.listoEn <= t) { listas += x.cantidad; if (x.venceEn < t + ventana(p)) porVencer += x.cantidad; }
          else enPrep += x.cantidad;
        }
        const fila = i;
        const ctx           = {
          producto: p, fecha, minuto: t, listas, enPreparacion: enPrep, porVencer,
          enCola: colas[pi].reduce((a, x) => a + x.cantidad, 0),
          historial: e.vista.historial.get(p.plato) , sinProducto: e.vista.sinProducto.get(p.plato) ,
          aviso: dia.aviso, plan: plan[p.plato], base: base.get(p.plato) .cantidad,
          demandaFutura: (min) => {
            let s = 0;
            for (let j = fila; j < Math.min(m.pasosPorDia, fila + min / PASO); j++) s += llegan(m, p.plato, di, j);
            return s;
          },
        };
        g.ultima = undefined;
        const pedido = g.cocinar ? g.cocinar(ctx) : cocinaHabitual(ctx, l.apertura);
        const q = Math.max(0, Math.round(Number(pedido) || 0));
        if (q > 0) cocinadoAhora = cocinar(pi, q, t, t + p.minutosPreparacion + p.vidaUtilMin);
        revision = { esperado: g.ultima?.esperado, disponibles: listas + enPrep, porVencer };
      }
      // 3. Llegan clientes, en cuatro grupos (efectivo/tarjeta, sustituye o no). En el modo 0.2, uno por uno en su orden.
      const fila = m.clientes.get(p.plato) [di];
      let llegaron = 0;
      if (m.secuencia) {
        m.secuencia[di][i].forEach((c, k) => { if (c >> 1 === pi) { colas[pi].push({ llegada: t, cantidad: 1, tarjeta: (c & 1) === 1, sustituye: false, orden: k }); llegaron++; } });
      } else {
        for (let k = 0; k < 4; k++) {
          const n = fila[i * 4 + k];
          if (n > 0) { colas[pi].push({ llegada: t, cantidad: n, tarjeta: (k & 1) === 1, sustituye: k >= 2, orden: pi * 4 + k }); llegaron += n; }
        }
      }
      if (opciones.detalle) intervalos[iv][1] += llegaron;
      r.clientes += llegaron;
      if (grabar) fotos[pi] = { llegaron, cocinar: cocinadoAhora, revision };
    }
    // 4. Se atiende por orden de llegada, mientras haya plato y alguien que atienda.
    const filaGlobal                              = [];
    for (let pi = 0; pi < l.platos.length; pi++) for (const x of colas[pi]) filaGlobal.push({ pi, e: x });
    filaGlobal.sort((a, b) => a.e.llegada - b.e.llegada || a.e.orden - b.e.orden);
    for (const { pi, e: x } of filaGlobal) {
      if (cupo <= 0) break;
      const n = vender(pi, Math.min(x.cantidad, cupo), x.tarjeta, t);
      if (n) { x.cantidad -= n; rs[pi].minutosEspera += n * (t - x.llegada); }
    }
    for (let pi = 0; pi < l.platos.length; pi++) colas[pi] = colas[pi].filter((x) => x.cantidad > 0);
    for (let pi = 0; pi < l.platos.length; pi++) purgar(pi);
    // 5. Quien esperó demasiado se va (o se lleva otro plato que sí hay).
    for (let pi = 0; pi < l.platos.length; pi++) {
      colas[pi] = colas[pi].filter((x) => {
        if (t + PASO - x.llegada <= l.pacienciaMin) return true;
        const habia = listasDe(pi, t) > 0;
        if (x.sustituye && cupo > 0) {
          const otros = l.platos.map((_, k) => k).filter((k) => k !== pi && listasDe(k, t) > 0)
            .sort((a, b) => listasDe(b, t) - listasDe(a, t));
          for (const k of otros) {
            if (x.cantidad <= 0 || cupo <= 0) break;
            const n = vender(k, Math.min(x.cantidad, cupo), x.tarjeta, t);
            x.cantidad -= n; rs[k].sustitutos += n; rs[k].minutosEspera += n * (t - x.llegada);
          }
          for (let k = 0; k < l.platos.length; k++) purgar(k);
        }
        rs[pi].perdidas += x.cantidad;
        if (habia) rs[pi].perdidasPersonal += x.cantidad;
        (habia ? sinCupo : sinPlato)[pi] += x.cantidad;
        if (opciones.detalle) intervalos[iv][habia ? 4 : 3] += x.cantidad;
        return false;
      });
    }
    // 6. ¿Hubo plato en la línea? Y la foto del paso.
    for (let pi = 0; pi < l.platos.length; pi++) {
      const p = l.platos[pi];
      if (!lotes[pi].some((x) => x.listoEn <= t && x.cantidad > 0)) {
        rs[pi].minutosSinProducto += PASO;
        if (cocinaReg) {
          const k = horaClave(fecha, Math.floor(t / 60));
          const mapa = e.vista.sinProducto.get(p.plato) ;
          mapa.set(k, (mapa.get(k) ?? 0) + PASO);
        }
      }
      const traza = opciones.traza?.get(p.plato);
      if (traza) {
        let listas = 0, enPrep = 0;
        for (const x of lotes[pi]) (x.listoEn <= t + PASO ? (listas += x.cantidad) : (enPrep += x.cantidad));
        traza.push({
          minuto: t, listas, enPreparacion: enPrep, enCola: colas[pi].reduce((a, x) => a + x.cantidad, 0),
          llegaron: fotos[pi].llegaron, vendidas: rs[pi].vendidas, botadas: rs[pi].botadas, perdidas: rs[pi].perdidas,
          cocinar: fotos[pi].cocinar, revision: fotos[pi].revision,
          costo: rs[pi].botadas * p.costo + rs[pi].perdidas * (p.precio - p.costo),
        });
      }
    }
  }

  // --- Cierre: se bota lo que sobró (platos y base); los que esperaban se van; lo tardío que no llegó se cancela.
  for (let pi = 0; pi < l.platos.length; pi++) {
    const p = l.platos[pi], r = rs[pi];
    for (const x of lotes[pi]) { r.botadas += x.cantidad; cerrarLote(x); }
    for (const x of colas[pi]) { r.perdidas += x.cantidad; sinPlato[pi] += x.cantidad; }
    const b = base.get(p.plato) ;
    if (l.planDeLaManana) { r.baseBotada = b.cantidad; d.mermaBase += b.costoCent; }
    r.basePreparada = basePreparada.get(p.plato) ;
    r.costoMerma = r.botadas * p.costo;
    r.margenPerdido = r.perdidas * (p.precio - p.costo);
  }
  if (tardias.length) { recibir(tardias, 1); pagarRecibido(); }
  // Comisión de tarjetas sobre lo del día; el depósito llega en unos días.
  if (l.caja && ventasTarjeta) {
    d.comisiones = Math.round(ventasTarjeta * l.caja.comision);
    e.porCobrar.push({ dia: masDias(fecha, l.caja.diasCobroTarjeta), cent: ventasTarjeta - d.comisiones });
  }

  // --- Pedido a la planta al cierre, para mañana: un objetivo sobre el plan, menos el saldo y lo que viene.
  if (l.inventario) {
    const manana = masDias(fecha, 1);
    const sobre = l.inventario.pedidoSobre === "tipico-manana" ? Object.fromEntries(l.platos.map((p) => [p.plato, planTipico(p, manana)])) : plan;
    const nec = necesidad(l, sobre);
    for (const ins of l.insumos) {
      const enCamino = e.pedidos.filter((p) => p.insumo === ins.insumo).reduce((a, p) => a + p.cantidad, 0);
      const falta = Math.ceil((nec[ins.insumo] ?? 0) * l.inventario.reposicion - disponible(e.bodega, ins.insumo) - enCamino);
      if (falta > 0) { e.pedidos.push({ insumo: ins.insumo, cantidad: falta, llegaDia: masDias(fecha, 1 + (dia.demoraPedidoDias ?? 0)) }); det.pedido[idxIns.get(ins.insumo) ] = falta; }
    }
  }

  // --- La caja registra el cierre del día. Si no hay lectura en vivo, llega al cierre, tarde o nunca.
  const v = e.vista;
  if (!vivo) {
    const filas                             = [];
    l.platos.forEach((p, pi) => { for (const [k, n] of ventasHoy[pi]) filas.push([p.plato, k, n]); });
    if (dia.cierre === "normal") { for (const [pl, k, n] of filas) v.historial.get(pl) .set(k, n); v.cierresConocidos.add(fecha); }
    else if (dia.cierre === "tarde") v.porLlegar.push({ visibleDia: masDias(fecha, 2), fecha, ventas: filas });
  } else v.cierresConocidos.add(fecha);
  v.porLlegar = v.porLlegar.filter((x) => {
    if (x.visibleDia > fecha) return true;
    for (const [pl, k, n] of x.ventas) v.historial.get(pl) .set(k, n);
    v.cierresConocidos.add(x.fecha);
    return false;
  });

  // --- Cuentas del día.
  if (l.caja) e.caja -= d.personal + d.fijos + d.costoSistema;
  d.utilidad = d.ventas - d.costoVendido - d.mermaPlatos - d.mermaBase - d.mermaInsumos - d.comisiones - d.personal - d.fijos - d.costoSistema;
  e.utilidadAcumulada += d.utilidad;

  // --- Controles: si algo no cuadra, se anota (y las pruebas fallan).
  const valorFin = valorBodega(e.bodega);
  if (valorInicio + entradas !== valorFin + d.costoVendido + d.mermaPlatos + d.mermaBase + d.mermaInsumos)
    errores.push(`inventario no cuadra: ${valorInicio} + ${entradas} ≠ ${valorFin} + ${d.costoVendido} + merma ${d.mermaPlatos + d.mermaBase + d.mermaInsumos}`);
  for (const r of rs) {
    if (r.preparadas !== r.vendidas + r.botadas) errores.push(`${r.producto}: preparados ${r.preparadas} ≠ vendidos ${r.vendidas} + botados ${r.botadas}`);
    if (r.basePreparada < 0 || r.baseBotada < 0) errores.push(`${r.producto}: base negativa`);
  }
  const propias = rs.reduce((a, r) => a + r.vendidas - r.sustitutos, 0);
  const sust = rs.reduce((a, r) => a + r.sustitutos, 0);
  const clientes = rs.reduce((a, r) => a + r.clientes, 0);
  const perdidas = rs.reduce((a, r) => a + r.perdidas, 0);
  if (clientes !== propias + sust + perdidas) errores.push(`clientes ${clientes} ≠ atendidos ${propias + sust} + perdidos ${perdidas}`);
  if (e.bodega.some((x) => x.cantidad < 0 || x.costoCent < 0)) errores.push("bodega negativa");
  const porCobrar = e.porCobrar.reduce((a, x) => a + x.cent, 0);
  const porPagar = e.porPagar.reduce((a, x) => a + x.cent, 0);
  const patrimonio = e.patrimonioInicial + e.utilidadAcumulada;
  if (l.caja && e.caja + porCobrar + valorFin - porPagar !== patrimonio)
    errores.push(`balance no cuadra: caja ${e.caja} + por cobrar ${porCobrar} + inventario ${valorFin} − por pagar ${porPagar} ≠ ${patrimonio}`);

  e.dia++;
  let detalle                        ;
  if (opciones.detalle) {
    det.cierre = l.insumos.map((x) => disponible(e.bodega, x.insumo));
    const desde49 = masDias(fecha, -49);
    detalle = {
      insumos: det, propuesta: propuesta ? l.platos.map((p) => propuesta [p.plato]) : null, sinPlato, sinCupo,
      intervalos: intervalos.filter(Boolean), tickets,
      cierresVisibles: [...e.vista.cierresConocidos].filter((f) => f >= desde49 && f < fecha).length,
      ventasTarjeta, cobrado, pagado, cajaInicio, inventarioInicio: valorInicio, recibido: recibidoTotal,
    };
  }
  return {
    fecha, rama: rama.nombre, decidio: usaSistema ? "sistema" : "habitual", sugerencia, cambioPlan,
    platos: rs, dinero: d, personas: Number.isFinite(personas) ? personas : 0, entrega: dia.entrega, cierreCaja: vivo ? "en vivo" : dia.cierre,
    balance: { caja: e.caja, porCobrar, inventario: valorFin, porPagar, patrimonio },
    errores, trampa: !!g.veElFuturo, detalle,
  };
}
