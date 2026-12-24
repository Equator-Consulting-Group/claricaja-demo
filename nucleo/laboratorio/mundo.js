// Generado desde src/laboratorio/mundo.ts. No editar aquí.
// El mundo del restaurante virtual: lo que pasa sin importar quién decide.
// Clientes, sus preferencias y forma de pago, ausencias del personal, problemas de entrega de la planta
// y fallas de la caja. Todo sale de una semilla: la misma semilla da exactamente el mismo mundo, y dos
// ramas que comparan decisiones viven el mismo mundo (los mismos clientes a la misma hora).
//
// TODO lo de aquí es SINTÉTICO. Ningún número representa a Grupo MB ni a Mayflower.
//
// El laboratorio no importa nada de Claricaja ni de ningún gerente: es el árbitro.

export const PASO = 5; // minutos por paso
export const REVISION = 15; // la cocina revisa cada 15 minutos

                        
                
                                           
                
                             
                                                                       
                      
                                
                 
                                                               
                  
                                                                                               
                                 
                                                            
                
                                                                                                   
                              
 

                         
                 
                                                                    
                    
                                 
                   
                                                                                                                      
                  
                                                                                  
                   
                                                                        
                     
 

                                                                                           
export const ESCENARIOS              = ["habitual", "picos", "entregas", "ausencias", "pos-incompleto"];

                        
                 
                                                                                                             
                                        
                                                             
                       
                  
                    
                           
                         
                             
                
                                                                                         
                      
                               
                
                                                     
                       
                                                                                   
                    
                  
                       
                                                                                                                      
                                      
                                                                              
                        
                                                                                                                       
                                                   
                                                                                                        
                                                                                                                               
                                                                                                                                                                    
                                                                                                                          
                                                                                                                                              
                                                                                                                 
                          
 

const r2 = (x        ) => Math.round(x * 100) / 100;

/** Calcula el costo de cada plato desde su receta. */
export function normalizar(l       )        {
  const costo = new Map(l.insumos.map((i) => [i.insumo, i.costoCent]));
  return {
    ...l,
    platos: l.platos.map((p) => ({
      ...p,
      costo: Object.keys(p.receta).length
        ? r2(Object.entries(p.receta).reduce((a, [i, q]) => a + q * (costo.get(i) ?? 0), 0) / 100)
        : p.costo,
    })),
  };
}

/**
 * El restaurante completo (encargo de Tomás, laboratorio QSR 0.2.0): tres platos de arroz con proteína,
 * cocina por tandas, plan de la mañana, bodega con vencimientos, planta que puede fallar, personal con
 * capacidad y ausencias, caja con tarjetas y comisiones. Supuestos inventados, editables, por confirmar.
 */
export const LOCAL_COMPLETO        = normalizar({
  nombre: "Local virtual (sintético)",
  platos: [
    { plato: "pollo", tanda: 8, minutosPreparacion: 15, vidaUtilMin: 60, precio: 4.75, costo: 0,
      curva: [4, 8, 30, 34, 18, 8, 6, 9, 14, 16, 10, 5], receta: { pollo: 1, vegetal: 1, arroz: 1, envase: 1 } },
    { plato: "res", tanda: 6, minutosPreparacion: 15, vidaUtilMin: 60, precio: 5.5, costo: 0,
      curva: [2, 5, 19, 22, 11, 5, 4, 6, 9, 10, 6, 3], receta: { res: 1, vegetal: 1, arroz: 1, envase: 1 } },
    { plato: "vegetal", tanda: 6, minutosPreparacion: 10, vidaUtilMin: 75, precio: 3.95, costo: 0,
      curva: [1, 3, 11, 13, 7, 3, 2, 4, 6, 6, 4, 2], receta: { vegetal: 2, arroz: 1, envase: 1 } },
  ],
  insumos: [
    { insumo: "pollo", costoCent: 95, vidaDias: 3, enBase: true },
    { insumo: "res", costoCent: 150, vidaDias: 3, enBase: true },
    { insumo: "vegetal", costoCent: 18, vidaDias: 3, enBase: true },
    { insumo: "arroz", costoCent: 12, vidaDias: 60, enBase: false },
    { insumo: "envase", costoCent: 10, vidaDias: 365, enBase: false },
  ],
  apertura: 10,
  cierre: 22,
  desde: "2025-01-01",
  pruebaDesde: "2026-01-01",
  hasta: "2026-12-31",
  pacienciaMin: 10,
  probAviso: 0.6,
  semilla: 1,
  escenario: "habitual",
  modoCocina: "tandas",
  probSustituir: 0.3,
  fuentes: { posEnVivo: true, cocina: true },
  inventario: { reposicion: 1.48, diasInventarioInicial: 3, pagoPlantaDias: 7, fraccionParcial: 0.65 },
  personal: { personas: 5, platosBasePorPersona: 110, ventasPorPersona15: 5, salarioDiaCent: 2800 },
  caja: { probTarjeta: 0.6, comision: 0.025, diasCobroTarjeta: 2, gastosFijosDiaCent: 9000, patrimonioInicialCent: 500000 },
  planDeLaManana: true,
});

/**
 * Modo sencillo: el simulador del 24 de diciembre (pollo y chaulafán, insumos y personal ilimitados,
 * sin caja ni plan). Con la misma semilla da exactamente los mismos clientes y resultados que antes.
 */
export const LOCAL_SENCILLO        = {
  nombre: "Local sencillo (sintético)",
  platos: [
    { plato: "pollo", tanda: 8, minutosPreparacion: 15, vidaUtilMin: 60, costo: 1.3, precio: 4.75,
      curva: [4, 8, 30, 34, 18, 8, 6, 9, 14, 16, 10, 5], receta: {} },
    { plato: "chaulafan", tanda: 10, minutosPreparacion: 12, vidaUtilMin: 90, costo: 0.9, precio: 4.25,
      curva: [3, 6, 24, 28, 14, 6, 5, 8, 12, 13, 8, 4], receta: {} },
  ],
  insumos: [],
  apertura: 10,
  cierre: 22,
  desde: "2025-12-01",
  pruebaDesde: "2026-01-01",
  hasta: "2026-12-31",
  pacienciaMin: 10,
  probAviso: 0.6,
  semilla: 1,
  escenario: "habitual",
  modoCocina: "tandas",
  probSustituir: 0,
  fuentes: { posEnVivo: true, cocina: true },
  inventario: null,
  personal: null,
  caja: null,
  planDeLaManana: false,
};

/** Qué cambia cada escenario frente al habitual. */
export function parametrosEscenario(e           ) {
  return {
    probAlto: e === "picos" ? 0.1 : 0.03,
    alto: e === "picos" ? 1.6 : 1.4,
    probBajo: 0.02,
    bajo: 0.65,
    probTarde: e === "entregas" ? 0.15 : 0.02,
    probParcial: e === "entregas" ? 0.15 : 0.02,
    probAusencia: e === "ausencias" ? 0.12 : 0.03,
    probCierreFalta: e === "pos-incompleto" ? 0.08 : 0,
    probCierreTarde: e === "pos-incompleto" ? 0.15 : 0,
  };
}

// Feriados de Ecuador 2025-2027, APROXIMADOS (los traslados cambian cada año): por confirmar.
const FERIADOS = new Set([
  "2025-01-01", "2025-03-03", "2025-03-04", "2025-04-18", "2025-05-01", "2025-05-23", "2025-08-10",
  "2025-10-10", "2025-11-03", "2025-11-04", "2025-12-25",
  "2026-01-01", "2026-02-16", "2026-02-17", "2026-04-03", "2026-05-01",
  "2026-05-25", "2026-08-10", "2026-10-09", "2026-11-02", "2026-11-03", "2026-12-25",
  "2027-01-01", "2027-02-08", "2027-02-09", "2027-03-26", "2027-05-01", "2027-05-24", "2027-08-10",
  "2027-10-08", "2027-11-01", "2027-11-02", "2027-12-25",
]);

/** Generador de azar con semilla (mulberry32). */
export function crearAzar(semilla        )               {
  let a = semilla >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function poisson(media        , azar              )         {
  if (media <= 0) return 0;
  const l = Math.exp(-media);
  let k = 0, p = 1;
  do { k++; p *= azar(); } while (p > l);
  return k - 1;
}

export function normal(azar              )         {
  return Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());
}

/** Lo que se sabe del calendario con anticipación. Es público: cualquier gerente puede usarlo. */
export function etiquetasDelDia(fecha        )           {
  const d = new Date(fecha + "T00:00:00Z");
  const dia = d.getUTCDate();
  const mes = d.getUTCMonth() + 1;
  const out           = [];
  if (dia === 15 || dia === 16 || dia >= 30 || dia === 1) out.push("quincena");
  if (FERIADOS.has(fecha)) out.push("feriado");
  if (mes === 12 && dia >= 10 && dia <= 24) out.push("navidad");
  return out;
}

                           
                
                                                                              
                 
                 
                                                          
                
                                                 
                                          
                                 
                   
                                                                                 
                                       
                                                                                                 
                           
                                                                      
                            
                                                                               
                           
                                                                    
                                        
 

export function factorDelDia(fecha        , azar              , probAviso        , e                                        ) {
  const dow = new Date(fecha + "T00:00:00Z").getUTCDay();
  let f = [1.1, 0.92, 0.95, 1, 1, 1.2, 1.3][dow];
  const motivos = etiquetasDelDia(fecha);
  const efecto                         = { quincena: 1.08, feriado: 1.25, navidad: 1.15 };
  for (const m of motivos) f *= efecto[m];
  const sorpresa = azar();
  const seSabia = azar() < probAviso;
  let raro = 1;
  if (sorpresa < e.probAlto) { raro = e.alto; motivos.push("día raro alto"); }
  else if (sorpresa < e.probAlto + e.probBajo) { raro = e.bajo; motivos.push("día raro bajo"); }
  f *= raro;
  f *= Math.exp(0.08 * normal(azar));
  return { factor: f, motivo: motivos.join(", "), aviso: seSabia ? raro : 1 };
}

export function listarFechas(desde        , hasta        )           {
  const out           = [];
  for (let t = Date.parse(desde + "T00:00:00Z"); t <= Date.parse(hasta + "T00:00:00Z"); t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

                        
               
                   
     
                                                                                                                          
                                                
     
                                       
                      
                                                                                                                   
                             
 

/** Total de clientes de un plato en un paso. */
export const minutosPaso = (l       ) => l.minutosPaso ?? PASO;

export function llegan(m       , plato        , dia        , paso        )         {
  const a = m.clientes.get(plato) [dia];
  const k = paso * 4;
  return a[k] + a[k + 1] + a[k + 2] + a[k + 3];
}

/**
 * Genera el mundo. El orden del azar principal (factor del día y luego clientes por plato) es el mismo del
 * simulador del 24 dic, así el modo sencillo da los mismos clientes. Lo nuevo (pago, sustitución, personal,
 * entregas, caja) sale de corrientes de azar aparte.
 */
export function generarMundo(local       )        {
  if (local.generador === "tomas-0.2") return generarMundoTomas(local);
  // Con la caja incompleta no hay lectura en vivo: el gerente depende de los cierres que llegan.
  if (local.escenario === "pos-incompleto") local = { ...local, fuentes: { ...local.fuentes, posEnVivo: false } };
  const e = parametrosEscenario(local.escenario);
  const azar = crearAzar(local.semilla);
  const azarClientes = crearAzar(local.semilla * 7919 + 17);
  const azarEventos = crearAzar(local.semilla * 104729 + 29);
  const fechas = listarFechas(local.desde, local.hasta);
  const pasos = ((local.cierre - local.apertura) * 60) / PASO;
  const base = fechas.map((f) => ({ fecha: f, ...factorDelDia(f, azar, local.probAviso, e) }));
  const clientes = new Map                       ();
  const probTarjeta = local.caja?.probTarjeta ?? 0;
  for (const p of local.platos) {
    clientes.set(p.plato, base.map((d) => {
      const fila = new Uint16Array(pasos * 4);
      for (let i = 0; i < pasos; i++) {
        const porHora = p.curva[Math.floor((i * PASO) / 60)] ?? 0;
        const n = poisson((porHora * d.factor * PASO) / 60, azar);
        for (let c = 0; c < n; c++) {
          const tarjeta = azarClientes() < probTarjeta ? 1 : 0;
          const sustituye = azarClientes() < local.probSustituir ? 2 : 0;
          fila[i * 4 + tarjeta + sustituye]++;
        }
      }
      return fila;
    }));
  }
  const personas = local.personal?.personas ?? 0;
  const dias             = base.map((d) => {
    const u = azarEventos();
    const entrega = u < e.probTarde ? "tarde" : u < e.probTarde + e.probParcial ? "parcial" : "normal";
    let ausentes = 0;
    for (let k = 0; k < personas; k++) if (azarEventos() < e.probAusencia) ausentes++;
    const v = azarEventos();
    const cierre = v < e.probCierreFalta ? "falta" : v < e.probCierreFalta + e.probCierreTarde ? "tarde" : "normal";
    return { ...d, entrega, ausentes: Math.min(ausentes, Math.max(0, personas - 2)), cierre, sorteoAceptacion: azarEventos() };
  });
  return { local, dias, clientes, pasosPorDia: pasos };
}

/** Promedio de clientes por hora (todos los días): lo que sabe un administrador con mucha experiencia. */
export function promedioPorHora(m       )                        {
  const out = new Map                  ();
  const pasosHora = 60 / minutosPaso(m.local);
  for (const p of m.local.platos) {
    const horas = p.curva.map((_, h) => {
      let suma = 0;
      for (let d = 0; d < m.dias.length; d++) for (let j = h * pasosHora; j < (h + 1) * pasosHora; j++) suma += llegan(m, p.plato, d, j);
      return suma / m.dias.length;
    });
    out.set(p.plato, horas);
  }
  return out;
}

// ---------------------------------------------------------------------------------------------------------
// Modo 0.2: el mundo del laboratorio de Tomás (referencia/tomas-0.2/src/engine.js, función `outside`),
// portado tal cual para reproducir su semilla 42 y sus 30 réplicas. Mismo azar por semilla, día y corriente.

function azarTomas(semilla        , d        , corriente        )               {
  let n = (semilla ^ Math.imul(d + 1, 0x9e3779b1) ^ Math.imul(corriente + 3, 0x85ebca6b)) >>> 0;
  return () => {
    n = (n + 0x6d2b79f5) | 0;
    let t = Math.imul(n ^ (n >>> 15), 1 | n);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const ESCENARIO_TOMAS                            = { habitual: "regular", picos: "peak", entregas: "supply", "pos-incompleto": "dirty", ausencias: "staff" };

function generarMundoTomas(local       )        {
  const esc = ESCENARIO_TOMAS[local.escenario];
  if (esc === "dirty") local = { ...local, fuentes: { ...local.fuentes, posEnVivo: false } };
  const fechas = listarFechas(local.desde, local.hasta);
  const seed = local.semilla;
  const dowF = [1.23, 0.87, 0.94, 0.94, 1, 1.11, 1.28];
  const horas = [0.025, 0.06, 0.21, 0.22, 0.1, 0.055, 0.045, 0.05, 0.09, 0.1, 0.045];
  const intensidad = [103, 62, 39];
  const pasos = 44;
  const clientes = new Map                       (local.platos.map((p) => [p.plato, []]));
  const secuencia                 = [];
  const dias             = fechas.map((fecha, d) => {
    const r = azarTomas(seed, d, 1);
    const dow = (5 + d) % 7;
    const surge = esc === "peak" && d % 14 === 6;
    const weather = 0.85 + 0.3 * r(), holiday = d % 365 >= 335 ? 1.17 : 1, wave = 1 + 0.065 * Math.sin((d / 365) * 6.283);
    const mix = intensidad.map((n) => Math.round(n * dowF[dow])).map((x) => x * weather * holiday * wave * (surge ? 1.6 : 1) * (0.88 + 0.24 * r()));
    const filas = local.platos.map(() => new Uint16Array(pasos * 4));
    const sec               = [];
    for (let s = 0; s < pasos; s++) {
      const a = azarTomas(seed, d, 100 + s), p = azarTomas(seed, d, 200 + s), arr                      = [];
      mix.forEach((n, i) => { const l = Math.exp((-n * horas[s >> 2]) / 4); let q = a(); while (q > l) { arr.push([i, p() < 0.68]); q *= a(); } });
      for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(a() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; }
      for (const [i, t] of arr) filas[i][s * 4 + (t ? 1 : 0)]++;
      sec.push(Uint8Array.from(arr.map(([i, t]) => i * 2 + (t ? 1 : 0))));
    }
    local.platos.forEach((pl, i) => clientes.get(pl.plato) .push(filas[i]));
    secuencia.push(sec);
    const absent = r() < (esc === "staff" ? 0.43 : 0.08);
    const delay = r() < (esc === "supply" ? 0.37 : 0.055);
    const fill = r() < (esc === "supply" ? 0.42 : 0.07) ? 0.65 : 1;
    const costoInsumos = Object.fromEntries(local.insumos.map((ins) => [ins.insumo, Math.round(ins.costoCent * (0.97 + 0.06 * r() + (0.04 * d) / 730))]));
    const quality = azarTomas(seed, d, 3)(), approval = azarTomas(seed, d, 4)();
    const dirty = esc === "dirty";
    const cierre = dirty && quality < 0.08 ? "falta" : dirty && quality < 0.23 ? "tarde" : "normal";
    return {
      fecha, factor: weather * holiday * wave * (surge ? 1.6 : 1), motivo: surge ? "pico" : holiday > 1 ? "diciembre" : "", aviso: 1,
      entrega: fill < 1 ? "parcial" : "normal", ausentes: absent ? 1 : 0, cierre, sorteoAceptacion: approval,
      demoraPedidoDias: delay ? 1 : 0, fraccionEntrega: fill, costoInsumos,
    }            ;
  });
  return { local, dias, clientes, pasosPorDia: pasos, secuencia };
}

/**
 * El local del laboratorio de Tomás, versión 0.2.0 (referencia/tomas-0.2). Con este preset el motor reproduce
 * su semilla 42 y sus 30 réplicas. Todo se cocina a la mañana, una sola vez; el cliente sin plato se va.
 */
export const LOCAL_TOMAS_02        = normalizar({
  nombre: "Local 01 (Tomás 0.2, sintético)",
  generador: "tomas-0.2",
  minutosPaso: 15,
  platos: [
    { plato: "pollo", tanda: 1, minutosPreparacion: 0, vidaUtilMin: 660, precio: 6.95, costo: 0, curva: [], receta: { arroz: 1, pollo: 1, vegetales: 1, envase: 1 },
      planPorDiaSemana: [124, 90, 96, 98, 102, 112, 131] },
    { plato: "res", tanda: 1, minutosPreparacion: 0, vidaUtilMin: 660, precio: 7.95, costo: 0, curva: [], receta: { arroz: 1, res: 1, vegetales: 1, envase: 1 },
      planPorDiaSemana: [76, 56, 60, 55, 60, 70, 78] },
    { plato: "vegetal", tanda: 1, minutosPreparacion: 0, vidaUtilMin: 660, precio: 5.95, costo: 0, curva: [], receta: { arroz: 1, vegetales: 2, envase: 1 },
      planPorDiaSemana: [47, 32, 35, 38, 40, 45, 50] },
  ],
  insumos: [
    { insumo: "arroz", costoCent: 35, vidaDias: 8, enBase: true, inicial: 460, capacidad: 1100 },
    { insumo: "pollo", costoCent: 138, vidaDias: 3, enBase: true, inicial: 230, capacidad: 550 },
    { insumo: "res", costoCent: 190, vidaDias: 4, enBase: true, inicial: 140, capacidad: 450 },
    { insumo: "vegetales", costoCent: 44, vidaDias: 2, enBase: true, inicial: 550, capacidad: 1250 },
    { insumo: "envase", costoCent: 21, vidaDias: 60, enBase: true, inicial: 520, capacidad: 2200 },
  ],
  apertura: 10,
  cierre: 21,
  desde: "2027-01-01",
  pruebaDesde: "2028-01-01",
  hasta: "2028-12-30",
  pacienciaMin: 0,
  probAviso: 0,
  semilla: 42,
  escenario: "habitual",
  modoCocina: "lote-unico",
  probSustituir: 0,
  fuentes: { posEnVivo: false, cocina: false },
  inventario: { reposicion: 1.48, diasInventarioInicial: 0, pagoPlantaDias: 7, fraccionParcial: 0.65, pedidoSobre: "tipico-manana" },
  personal: { personas: 5, platosBasePorPersona: 65, ventasPorPersona15: 4, salarioDiaCent: 4100 },
  caja: { probTarjeta: 0.68, comision: 0.025, diasCobroTarjeta: 2, gastosFijosDiaCent: 19500, patrimonioInicialCent: 1000000 },
  planDeLaManana: true,
});
