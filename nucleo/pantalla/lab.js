// Generado desde src/pantalla/lab.ts. No editar aquí.
// Puente entre la pantalla del laboratorio de Tomás (0.2) y el único motor (src/laboratorio).
// Expone la misma interfaz que su `Lab` (create, advance, rows, totals...) pero cada día lo calcula nuestro motor.
// Con LOCAL_TOMAS_02 reproduce su semilla 42 y sus 30 réplicas; con LOCAL_COMPLETO corre nuestro restaurante.
// Datos SINTÉTICOS.

import { LOCAL_COMPLETO, LOCAL_TOMAS_02, generarMundo,                            } from "../laboratorio/mundo.js";
import { copiarEstado, estadoInicial, simularDia,                                } from "../laboratorio/local.js";
                                                                           
import { gerenteHabitual } from "../gerentes/habitual.js";
import { reglaSeisSemanas, porcentajeFijo } from "../gerentes/seis-semanas.js";
import { claricajaPro, Z_PRO } from "../claricaja/politicas.js";

export const version = "0.3.0";
export const warning = "SIMULATED / SYNTHETIC DATA — NOT EMPIRICAL EVIDENCE OF REAL BUSINESS VALUE";
export const sum = (a          ) => a.reduce((x, y) => x + y, 0);

const ESCENARIOS                            = { regular: "habitual", peak: "picos", supply: "entregas", dirty: "pos-incompleto", staff: "ausencias" };
export const MODELOS                        = { "0.2": LOCAL_TOMAS_02, "0.3": LOCAL_COMPLETO };

                         
                                                                                                            
                                                                                                      
                
 

export function config(c                  = {})         {
  const x         = { seed: 42, days: 365, scenario: "regular", policy: "mean", accept: 80, change: -10, fee: 0, model: "0.2", ...c };
  for (const [k, lo, hi] of [["seed", 1, 99999999], ["days", 1, 365], ["accept", 0, 100], ["change", -50, 50], ["fee", 0, 100000]]         ) {
    if (!Number.isInteger(x[k]) || x[k] < lo || x[k] > hi) throw Error("Parámetro fuera de rango · " + k);
  }
  if (!(x.scenario in ESCENARIOS) || !["same", "mean", "scale", "pro"].includes(x.policy) || !(x.model in MODELOS)) throw Error("Configuración desconocida");
  return x;
}

const masDias = (f        , n        ) => new Date(Date.parse(f + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10);

/** Observación al estilo 0.2 para adaptadores de prueba en Node: solo lo que el gerente sabe a las 08:30. */
function observacion(info            , desde        ) {
  const dia = (f        ) => Math.round((Date.parse(f) - Date.parse(desde)) / 86400000);
  const d = dia(info.fecha);
  const records = [...info.cierresConocidos].filter((f) => f < info.fecha && dia(f) >= d - 49).sort().map((f) => {
    const sales = info.platos.map((v) => { let s = 0; for (let h = info.local.apertura; h < info.local.cierre; h++) s += v.historial.get(`${f}T${String(h).padStart(2, "0")}:00`) ?? 0; return s; });
    return { day: dia(f), sales, revenue: sum(sales.map((n, i) => n * Math.round(info.platos[i].plato.precio * 100))) };
  });
  return {
    as_of: info.fecha + "T08:30:00-05:00", day: d, reference: info.platos.map((v) => info.planBase[v.plato.plato]), records,
    counts: info.local.insumos.map((i) => info.bodega[i.insumo]), staff: info.personas,
    plan: info.platos.map((v) => info.planBase[v.plato.plato]),
  };
}

function sistemaDe(c        , local       , adaptador                                                                           )                 {
  if (adaptador) return {
    nombre: "adaptador",
    planear: (info) => {
      const r = adaptador(structuredClone(observacion(info, local.desde)), { policy: c.policy, change: c.change });
      if (!Array.isArray(r) || r.length !== local.platos.length || !r.every((q) => Number.isInteger(q) && q >= 0 && q <= 500)) return null;
      return Object.fromEntries(local.platos.map((p, i) => [p.plato, r[i]]));
    },
  };
  if (c.policy === "same") return { nombre: "mismo gerente que A", planear: () => null };
  if (c.policy === "scale") return porcentajeFijo(c.change);
  if (c.policy === "pro") return claricajaPro({ usarAviso: true, apertura: local.apertura, cierre: local.cierre, z: Z_PRO });
  return reglaSeisSemanas();
}

                                                                                       

/** Una fila al estilo 0.2 (lo que lee la pantalla) a partir de un día de nuestro motor. */
function fila(r              , d        , local       , conSistema         )       {
  const x = r.detalle ;
  const ps = r.platos;
  const waste = r.dinero.mermaPlatos + r.dinero.mermaBase + r.dinero.mermaInsumos;
  const decision = !conSistema ? "Gerente" : r.sugerencia === "abstencion" ? "Sin propuesta" : r.sugerencia === "aceptada" ? "Aceptada" : "Rechazada";
  const target = ps.map((p) => p.plan), made = ps.map((p) => p.preparadas), sold = ps.map((p) => p.vendidas);
  const late = r.cierreCaja === "tarde", missing = r.cierreCaja === "falta";
  return {
    d, date: r.fecha, open: x.insumos.apertura, start: x.inventarioInicio, cash0: x.cajaInicio, expired: x.insumos.vencido, inbound: x.insumos.entrada,
    used: x.insumos.consumo, costs: x.insumos.costoUsado, close: x.insumos.cierre, received: x.recibido, inventory: r.balance.inventario, order: x.insumos.pedido,
    sales: r.dinero.ventas, card: x.ventasTarjeta, collected: x.cobrado, paid: x.pagado, fee: r.dinero.comisiones, cogs: r.dinero.costoVendido,
    prepWaste: r.dinero.mermaPlatos + r.dinero.mermaBase, spoil: r.dinero.mermaInsumos, waste, unsold: sum(ps.map((p) => p.botadas)),
    labor: r.dinero.personal, fixed: r.dinero.fijos, extra: r.dinero.costoSistema, profit: r.dinero.utilidad,
    cash: r.balance.caja, ar: r.balance.porCobrar, ap: r.balance.porPagar, attendance: r.personas, decision,
    plan: ps.map((p) => p.planBase), proposed: x.propuesta, target, made, sold, demand: ps.map((p) => p.clientes),
    noStock: x.sinPlato, noTime: x.sinCupo, slots: x.intervalos, served: sum(sold), requests: sum(ps.map((p) => p.clientes)),
    lost: sum(ps.map((p) => p.perdidas)), limited: sum(target) - sum(made), tickets: x.tickets, evidence: Array(x.cierresVisibles).fill(0),
    available: missing ? null : d + (late ? 3 : 1), anomaly: missing ? "Falta POS" : late ? "POS tardío" : "", errores: r.errores,
    surge: false, platos: local.platos.map((p) => p.plato),
  };
}

/** Crea un laboratorio que avanza de a un día: año de historia (H) y después A y B el mismo día. */
export function create(input                  = {}, adaptador                                                                           ) {
  const c = config(input);
  const base = MODELOS[c.model];
  const local        = { ...base, semilla: c.seed, escenario: ESCENARIOS[c.scenario], hasta: masDias(base.pruebaDesde, c.days - 1) };
  const m = generarMundo(local);
  const historiaDias = m.dias.findIndex((x) => x.fecha >= local.pruebaDesde);
  const A       = { nombre: "A", habitual: gerenteHabitual({ ventanaDias: 49 }) };
  const B       = { nombre: "B", habitual: gerenteHabitual({ ventanaDias: 49 }), sistema: sistemaDe(c, local, adaptador), aceptacion: c.accept / 100, costoSistemaDiaCent: c.fee };
  const rows                                      = { H: [], A: [], B: [] };
  const h = estadoInicial(m);
  let a                = null, b                = null, index = 0;
  const end = m.dias.length;
  function advance()          {
    if (index >= end) return false;
    if (index < historiaDias) {
      rows.H.push(fila(simularDia(h, m, A, { detalle: true }), index, local, false));
      if (index === historiaDias - 1) { a = copiarEstado(h); b = copiarEstado(h); }
    } else {
      rows.A.push(fila(simularDia(a , m, A, { detalle: true }), index, local, false));
      rows.B.push(fila(simularDia(b , m, B, { detalle: true }), index, local, true));
    }
    for (const r of [rows.H.at(-1), rows.A.at(-1), rows.B.at(-1)]) {
      const errores = r?.errores                        ;
      if (r && r.d === index && errores?.length) throw Error("Descuadre el " + r.date + ": " + errores[0]);
    }
    index++;
    return true;
  }
  return {
    c, rows, advance, end, mundo: m, local, historiaDias,
    get index() { return index; },
    states: () => ({ h, a, b }),
    date: (d        ) => m.dias[Math.min(d, end - 1)].fecha,
  };
}

export function totals(rows        ) {
  const out                                = {};
  for (const k of ["sales", "profit", "waste", "cogs", "labor", "fixed", "fee", "extra", "served", "requests", "lost", "spoil", "prepWaste", "unsold", "limited", "received", "paid", "collected", "card"]) {
    out[k] = sum(rows.map((r) => r[k]          ));
  }
  out.service = out.requests ? (100 * out.served ) / out.requests : null;
  out.accepted = rows.filter((r) => r.decision === "Aceptada").length;
  out.changed = rows.filter((r) => (r.target            ).some((n, i) => n !== (r.plan            )[i])).length;
  out.errors = rows.filter((r) => r.anomaly).length;
  return out                                                       ;
}
