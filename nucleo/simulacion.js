// Generado desde src/simulacion.ts. No editar aquí.
// Simulador de un local de comida rápida. Idea de Tomás (audio del 23 dic 2026):
// «armemos la simulación, probemos el sistema en un año de data y veamos si sus recomendaciones
// tienen un efecto positivo». TODO lo de aquí es SINTÉTICO: los números de demanda, costos, tandas
// y vida útil son supuestos para ver si la idea se sostiene, no datos de Mayflower.
//
// Cómo funciona:
// 1. Se genera la demanda de un año, cada 5 minutos, con patrones de día y hora (ver `factorDelDia`).
// 2. La misma demanda (los mismos clientes, a la misma hora) pasa por cada política de cocina.
// 3. Cada 15 minutos la política decide cuánto preparar. El inventario se calcula solo:
//    preparado − vendido − vencido. Es el modelo de «un toque»: el equipo solo cocina.
// 4. Se cuenta merma, ventas perdidas, minutos sin producto y espera, y se pasa a dólares.

import { pronosticarConIndice } from "./pronostico.js";
import { PronosticadorAvanzado, cuantilNormal } from "./pronostico-avanzado.js";

                              
                   
                                           
                
                             
                                                                          
                      
                                                            
                
                                                                                  
                 
                                                                
                  
 

                            
                           
                                   
                                 
                                                                                    
                
                            
                     
                                        
                
                                                                        
                       
                                                                                                                      
                    
                  
 

/** Supuestos por defecto. Inventados, para confirmar con Tomás uno por uno. */
export const SUPUESTOS_BASE            = {
  productos: [
    { producto: "pollo", tanda: 8, minutosPreparacion: 15, vidaUtilMin: 60, costo: 1.3, precio: 4.75,
      curva: [4, 8, 30, 34, 18, 8, 6, 9, 14, 16, 10, 5] },
    { producto: "chaulafan", tanda: 10, minutosPreparacion: 12, vidaUtilMin: 90, costo: 0.9, precio: 4.25,
      curva: [3, 6, 24, 28, 14, 6, 5, 8, 12, 13, 8, 4] },
  ],
  apertura: 10,
  cierre: 22,
  desde: "2025-12-01",
  medirDesde: "2026-01-01",
  hasta: "2026-12-31",
  pacienciaMin: 10,
  probAviso: 0.6,
  semilla: 1,
};

const PASO = 5; // minutos por paso
const REVISION = 15; // la política decide cada 15 minutos

// Feriados de Ecuador 2025-2026, APROXIMADOS (los traslados cambian cada año): por confirmar.
const FERIADOS = new Set([
  "2025-12-25", "2026-01-01", "2026-02-16", "2026-02-17", "2026-04-03", "2026-05-01",
  "2026-05-25", "2026-08-10", "2026-10-09", "2026-11-02", "2026-11-03", "2026-12-25",
]);

/** Generador de azar con semilla (mulberry32): la misma semilla da el mismo año. */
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

function poisson(media        , azar              )         {
  if (media <= 0) return 0;
  const l = Math.exp(-media);
  let k = 0, p = 1;
  do { k++; p *= azar(); } while (p > l);
  return k - 1;
}

function normal(azar              )         {
  return Math.sqrt(-2 * Math.log(1 - azar())) * Math.cos(2 * Math.PI * azar());
}

                         
                
                 
                 
                                                                                                      
                
 

/** Lo que se sabe del calendario con anticipación. Es público: cualquier política puede usarlo. */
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

/**
 * Cuánto se mueve un día frente a uno normal. Supuestos de un local en centro comercial:
 * fin de semana más fuerte, quincena (pago), feriados, diciembre, y a veces un día raro
 * que nadie puede prever (un partido, un evento en el mall). Más un ruido diario.
 */
export function factorDelDia(fecha        , azar              , probAviso = 0)         {
  const dow = new Date(fecha + "T00:00:00Z").getUTCDay();
  let f = [1.1, 0.92, 0.95, 1, 1, 1.2, 1.3][dow];
  const motivos = etiquetasDelDia(fecha);
  const efecto                         = { quincena: 1.08, feriado: 1.25, navidad: 1.15 };
  for (const m of motivos) f *= efecto[m];
  const sorpresa = azar();
  const seSabia = azar() < probAviso;
  let raro = 1;
  if (sorpresa < 0.03) { raro = 1.4; motivos.push("día raro alto"); }
  else if (sorpresa < 0.05) { raro = 0.65; motivos.push("día raro bajo"); }
  f *= raro;
  f *= Math.exp(0.08 * normal(azar));
  return { fecha, factor: f, motivo: motivos.join(", "), aviso: seSabia ? raro : 1 };
}

export function listarFechas(desde        , hasta        )           {
  const out           = [];
  for (let t = Date.parse(desde + "T00:00:00Z"); t <= Date.parse(hasta + "T00:00:00Z"); t += 86400000) {
    out.push(new Date(t).toISOString().slice(0, 10));
  }
  return out;
}

                          
                 
                                                                                     
                                       
 

export function generarDemanda(s           )          {
  const azar = crearAzar(s.semilla);
  const fechas = listarFechas(s.desde, s.hasta);
  const pasos = ((s.cierre - s.apertura) * 60) / PASO;
  const dias = fechas.map((f) => factorDelDia(f, azar, s.probAviso));
  const porProducto = new Map                    ();
  for (const p of s.productos) {
    porProducto.set(p.producto, dias.map((d) => {
      const fila           = [];
      for (let i = 0; i < pasos; i++) {
        const porHora = p.curva[Math.floor((i * PASO) / 60)] ?? 0;
        fila.push(poisson((porHora * d.factor * PASO) / 60, azar));
      }
      return fila;
    }));
  }
  return { dias, porProducto };
}

/** Lo que ve una política al decidir. */
                           
                        
                
                                      
                 
                 
                        
                                                                                         
                    
                                        
                 
                                                                              
                                 
                                                                                                                 
                                   
                                                                                                           
                
                                                                         
                                             
 

                           
                 
                                   
                                                                                      
                                                  
 

/** Foto de un paso de 5 minutos, para ver un día en pantalla. */
                            
                 
                 
                        
                 
                   
                   
                  
                   
                                                                         
                  
                                                                             
                                                                           
                
 

function enTandas(falta        , tanda        )         {
  return falta <= 0 ? 0 : Math.ceil(falta / tanda) * tanda;
}
const ventana = (p             ) => p.minutosPreparacion + REVISION;

/**
 * Sin sistema: la costumbre. El administrador tiene un nivel fijo por hora, el mismo todos los días,
 * sacado del promedio (como lo haría alguien con experiencia). `extra` = tandas de colchón.
 * Con extra 1 es el que prefiere botar a quedarse sin producto; con 0, el que cocina justo.
 */
export function costumbre(promedioPorHora                       , apertura        , extra        )           {
  return {
    nombre: extra > 0 ? `costumbre (+${extra} tanda)` : "costumbre (justa)",
    decidir: (c) => {
      const h = Math.floor(c.minuto / 60) - apertura;
      const porHora = promedioPorHora.get(c.producto.producto) [h] ?? 0;
      const objetivo = (porHora * ventana(c.producto)) / 60 + extra * c.producto.tanda;
      return enTandas(objetivo - c.listas - c.enPreparacion, c.producto.tanda);
    },
  };
}

function horaClave(fecha        , h        )         {
  return `${fecha}T${String(h).padStart(2, "0")}:00`;
}

/**
 * Con Claricaja: el pronóstico base del repo (mismo día y hora de las últimas 4 semanas, ajustado por
 * cómo va el día), aprendiendo solo de lo que se vendió. Cubre la ventana hasta que salga la próxima
 * tanda, descuenta lo que va a vencer y suma un colchón proporcional a la incertidumbre.
 */
export function claricaja(z = 1)           {
  return {
    nombre: "Claricaja",
    decidir: (c) => {
      const h = Math.floor(c.minuto / 60);
      const pAhora = pronosticarConIndice(c.historial, c.producto.producto, horaClave(c.fecha, h));
      const pLuego = pronosticarConIndice(c.historial, c.producto.producto, horaClave(c.fecha, h + 1));
      const tasaAhora = pAhora.esperado;
      // La hora siguiente usa el factor de cómo va el día que ya se conoce.
      const tasaLuego = pLuego.factorDia > 0 ? (pLuego.esperado / pLuego.factorDia) * pAhora.factorDia : 0;
      const fin = c.minuto + ventana(c.producto);
      const corte = (h + 1) * 60;
      const esperado = (tasaAhora * (Math.min(fin, corte) - c.minuto)) / 60 + (tasaLuego * Math.max(0, fin - corte)) / 60;
      const objetivo = esperado + c.enCola + z * Math.sqrt(esperado);
      return enTandas(objetivo - (c.listas - c.porVencer) - c.enPreparacion, c.producto.tanda);
    },
  };
}

/**
 * Claricaja Pro: pronóstico avanzado (corrige faltantes, aprende el calendario, ajusta en el día,
 * escucha el aviso del administrador) y decide por costo: cocina hasta el punto en que perder un
 * cliente cuesta lo mismo que botar una porción (el «cuantil crítico» del problema del vendedor de diarios).
 */
export function claricajaPro(opciones                                                                                       )           {
  const motores = new WeakMap                                            ();
  const pro           = {
    nombre: opciones.nombre ?? (opciones.usarAviso ? "Claricaja Pro + aviso del equipo" : "Claricaja Pro"),
    decidir: (c) => {
      let m = motores.get(c.historial);
      if (!m) {
        m = new PronosticadorAvanzado({ ventas: c.historial, sinProducto: c.sinProducto, etiquetas: etiquetasDelDia, apertura: opciones.apertura, cierre: opciones.cierre });
        motores.set(c.historial, m);
      }
      const aviso = opciones.usarAviso ? c.aviso : 1;
      const h = Math.floor(c.minuto / 60);
      const fin = c.minuto + ventana(c.producto);
      const corte = (h + 1) * 60;
      const a = m.pronosticar(c.fecha, h, c.minuto, aviso);
      const b = h + 1 < opciones.cierre ? m.pronosticar(c.fecha, h + 1, c.minuto, aviso) : { tasa: 0, varianza: 0 };
      const fa = (Math.min(fin, corte) - c.minuto) / 60, fb = Math.max(0, fin - corte) / 60;
      const media = a.tasa * fa + b.tasa * fb;
      const varianza = a.varianza * fa + b.varianza * fb;
      const margen = c.producto.precio - c.producto.costo;
      // Lo que sobre al final de la ventana todavía puede venderse, salvo cerca del cierre.
      const fraccionBotada = fin + 30 >= opciones.cierre * 60 ? 1 : 0.5;
      const critico = margen / (margen + c.producto.costo * fraccionBotada);
      const z = opciones.z ?? cuantilNormal(critico);
      const objetivo = media + c.enCola + z * Math.sqrt(varianza);
      pro.ultima = { esperado: media, objetivo };
      // Lo que está por vencer se vende primero (sale lo más viejo): solo se descuenta lo que no alcanza
      // a venderse antes, estimando que llega la mitad de los clientes de la ventana.
      const usable = c.listas - Math.max(0, c.porVencer - media * 0.5) + c.enPreparacion;
      let q = enTandas(objetivo - usable, c.producto.tanda);
      // Cerca del cierre, lo que sobre de una tanda se bota seguro. Se cocina la última tanda solo si
      // lo que se espera vender de ella deja más margen de lo que cuesta botar el resto.
      if (c.minuto + c.producto.minutosPreparacion + c.producto.vidaUtilMin >= opciones.cierre * 60) {
        const demandaHastaCierre = a.tasa * (Math.min(corte, opciones.cierre * 60) - c.minuto) / 60 +
          b.tasa * Math.max(0, opciones.cierre * 60 - corte) / 60 + c.enCola;
        while (q > 0) {
          const seVende = Math.max(0, Math.min(c.producto.tanda, demandaHastaCierre - usable - (q - c.producto.tanda)));
          if (seVende * margen >= (c.producto.tanda - seVende) * c.producto.costo) break;
          q -= c.producto.tanda;
        }
      }
      return q;
    },
  };  return pro;
}

export const Z_PRO = 0;

/** El techo: sabe exactamente cuántos clientes vienen. Ninguna política real puede superarlo. */
export const oraculo           = {
  nombre: "con el futuro a la vista",
  decidir: (c) => {
    const objetivo = c.demandaFutura(ventana(c.producto)) + c.enCola;
    return enTandas(objetivo - (c.listas - c.porVencer) - c.enPreparacion, c.producto.tanda);
  },
};

                          
               
                     
                   
                  
                   
                             
                        
                   
                     
                        
 

                                               
                
                   
                   
 

const ceros = ()          => ({
  dias: 0, preparadas: 0, vendidas: 0, botadas: 0, perdidas: 0,
  minutosSinProducto: 0, minutosEspera: 0, clientes: 0, costoMerma: 0, margenPerdido: 0,
});

                                                                     
                                                      

/** Pasa la demanda de un producto por una política, día por día. */
export function simularProducto(
  s           , d         , p             , politicaMedida          , calentamiento          ,
  traza                                        ,
)                 {
  const historial = new Map                ();
  const sinProducto = new Map                ();
  const filas = d.porProducto.get(p.producto) ;
  const inicio = s.apertura * 60, finDia = s.cierre * 60;
  const out                 = [];

  d.dias.forEach((dia, di) => {
    const pol = dia.fecha < s.medirDesde ? calentamiento : politicaMedida;
    const fila = filas[di];
    const r               = { ...ceros(), dias: 1, fecha: dia.fecha, producto: p.producto, politica: pol.nombre };
    let lotes         = [];
    let cola           = [];

    const grabar = traza && traza.fecha === dia.fecha;
    for (let i = 0; i < fila.length; i++) {
      const t = inicio + i * PASO;
      let cocinadoAhora = 0;
      let revision                       ;
      // 1. Vence lo que pasó su vida útil.
      lotes = lotes.filter((l) => {
        if (l.venceEn <= t) { r.botadas += l.cantidad; return false; }
        return true;
      });
      // 2. Cada 15 minutos se decide cuánto cocinar (si alcanza a salir antes del cierre).
      if ((t - inicio) % REVISION === 0 && t + p.minutosPreparacion < finDia) {
        let listas = 0, enPrep = 0, porVencer = 0;
        for (const l of lotes) {
          if (l.listoEn <= t) {
            listas += l.cantidad;
            if (l.venceEn < t + ventana(p)) porVencer += l.cantidad;
          } else enPrep += l.cantidad;
        }
        const ctx           = {
          producto: p, fecha: dia.fecha, minuto: t, listas, enPreparacion: enPrep, porVencer,
          enCola: cola.reduce((a, e) => a + e.cantidad, 0), historial, sinProducto, aviso: dia.aviso,
          demandaFutura: (min) => {
            let suma = 0;
            for (let j = i; j < Math.min(fila.length, i + min / PASO); j++) suma += fila[j];
            return suma;
          },
        };
        pol.ultima = undefined;
        const cocinar = Math.max(0, Math.round(pol.decidir(ctx)));
        cocinadoAhora = cocinar;
        revision = { esperado: pol.ultima?.esperado, disponibles: listas + enPrep, porVencer };
        if (cocinar > 0) {
          lotes.push({ listoEn: t + p.minutosPreparacion, venceEn: t + p.minutosPreparacion + p.vidaUtilMin, cantidad: cocinar });
          r.preparadas += cocinar;
        }
      }
      // 3. Llegan clientes.
      if (fila[i] > 0) { cola.push({ llegada: t, cantidad: fila[i] }); r.clientes += fila[i]; }
      // 4. Se atiende en orden, sacando primero lo más viejo.
      let vendidasPaso = 0;
      for (const l of lotes) {
        if (l.listoEn > t) continue;
        while (l.cantidad > 0 && cola.length) {
          const e = cola[0];
          const n = Math.min(l.cantidad, e.cantidad);
          l.cantidad -= n; e.cantidad -= n; vendidasPaso += n;
          r.minutosEspera += n * (t - e.llegada);
          if (e.cantidad === 0) cola.shift();
        }
      }
      lotes = lotes.filter((l) => l.cantidad > 0);
      r.vendidas += vendidasPaso;
      if (vendidasPaso) {
        const k = horaClave(dia.fecha, Math.floor(t / 60));
        historial.set(k, (historial.get(k) ?? 0) + vendidasPaso);
      }
      // 5. Quien esperó demasiado se va.
      cola = cola.filter((e) => {
        if (t + PASO - e.llegada > s.pacienciaMin) { r.perdidas += e.cantidad; return false; }
        return true;
      });
      // 6. ¿Hubo producto en la línea?
      if (!lotes.some((l) => l.listoEn <= t && l.cantidad > 0)) {
        r.minutosSinProducto += PASO;
        const k = horaClave(dia.fecha, Math.floor(t / 60));
        sinProducto.set(k, (sinProducto.get(k) ?? 0) + PASO);
      }
      if (grabar) {
        let listas = 0, enPrep = 0;
        for (const l of lotes) (l.listoEn <= t + PASO ? (listas += l.cantidad) : (enPrep += l.cantidad));
        traza .pasos.push({
          minuto: t, listas, enPreparacion: enPrep, enCola: cola.reduce((a, e) => a + e.cantidad, 0), llegaron: fila[i],
          vendidas: r.vendidas, botadas: r.botadas, perdidas: r.perdidas, cocinar: cocinadoAhora, revision,
          costo: r.botadas * p.costo + r.perdidas * (p.precio - p.costo),
        });
      }
    }
    // Al cierre se bota lo que quedó y se van los que esperaban.
    for (const l of lotes) r.botadas += l.cantidad;
    for (const e of cola) r.perdidas += e.cantidad;
    r.costoMerma = r.botadas * p.costo;
    r.margenPerdido = r.perdidas * (p.precio - p.costo);
    out.push(r);
  });
  return out;
}

/** Promedio por hora (todos los días juntos): lo que «sabe» un administrador con experiencia. */
export function promedioPorHora(s           , d         )                        {
  const out = new Map                  ();
  const pasosHora = 60 / PASO;
  for (const p of s.productos) {
    const filas = d.porProducto.get(p.producto) ;
    const horas = p.curva.map((_, h) => {
      let suma = 0;
      for (const f of filas) for (let j = h * pasosHora; j < (h + 1) * pasosHora; j++) suma += f[j] ?? 0;
      return suma / filas.length;
    });
    out.set(p.producto, horas);
  }
  return out;
}

export function sumar(rs           )          {
  const t = ceros();
  for (const r of rs) for (const k of Object.keys(t)                     ) t[k] += r[k];
  return t;
}

                                      
                  
                                                                        
 

/** Corre un año con una semilla: la misma demanda para todas las políticas. */
export function simular(s           )                      {
  const d = generarDemanda(s);
  const prom = promedioPorHora(s, d);
  const base = costumbre(prom, s.apertura, 1);
  const politicas             = [
    base, costumbre(prom, s.apertura, 0), claricaja(),
    // z = 0: calibrado en un año aparte (semilla 101) y evaluado en otros. El cuantil crítico puro
    // (z ≈ 0,85) sobrecocinaba: trata cada faltante de 15 min como cliente perdido, pero la siguiente
    // revisión lo corrige. Con datos reales esto se recalibra.
    claricajaPro({ usarAviso: false, apertura: s.apertura, cierre: s.cierre, z: Z_PRO }),
    claricajaPro({ usarAviso: true, apertura: s.apertura, cierre: s.cierre, z: Z_PRO }),
    oraculo,
  ];
  return {
    semilla: s.semilla,
    politicas: politicas.map((pol) => {
      // Durante el calentamiento todos cocinan como siempre: Claricaja necesita 4 semanas de ventas.
      const dias = s.productos.flatMap((p) => simularProducto(s, d, p, pol, base))
        .filter((r) => r.fecha >= s.medirDesde);
      const total = sumar(dias);
      total.dias = new Set(dias.map((r) => r.fecha)).size;
      return { nombre: pol.nombre, total, dias };
    }),
  };
}
