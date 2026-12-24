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
  const pasosHora = 60 / PASO;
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
