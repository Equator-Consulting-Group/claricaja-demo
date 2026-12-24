// Generado desde src/claricaja/pronostico-avanzado.ts. No editar aquí.
// Pronóstico avanzado de Claricaja. Mejora el base en cuatro cosas, todas aprendidas de los datos:
// 1. Corrige las horas en que faltó producto (ahí la venta subestima lo que la gente quería).
// 2. Usa 8 semanas con más peso a las recientes.
// 3. Aprende del calendario: cuánto suben la quincena, los feriados o navidad en ESTE local.
// 4. Ajusta durante el día según cómo va, y acepta el aviso del administrador («hoy hay evento»).
// Además da la incertidumbre (varianza), para decidir por costo y no con un colchón fijo.

const MS_DIA = 86400000;

                           
                                                          
                              
                                       
                                   
                                                                           
                                         
                   
                 
 

                                 
                                        
               
                              
                   
                           
                    
 

const clave = (fecha        , h        ) => `${fecha}T${String(h).padStart(2, "0")}:00`;
const mover = (fecha        , dias        ) => new Date(Date.parse(fecha + "T00:00:00Z") + dias * MS_DIA).toISOString().slice(0, 10);

/** Venta de una hora pasada corregida por los minutos sin producto. undefined = no sirve como dato. */
function demandaEstimada(h          , k        )                     {
  const v = h.ventas.get(k);
  const sin = h.sinProducto.get(k) ?? 0;
  if (sin >= 45) return undefined; // casi toda la hora sin producto: no dice nada de la demanda
  if (v === undefined) return sin > 0 ? undefined : 0;
  return v * Math.min(2, 60 / (60 - sin));
}

export class PronosticadorAvanzado {
          totalDia = new Map                            ();
          calendario = new Map                ();
          baseCache = new Map                                             ();
          semanas        ;
          h          ;

  constructor(h          , semanas = 8) {
    this.h = h;
    this.semanas = semanas;
  }

  /** Total de un día pasado (corregido). Solo se pide de días ya cerrados, así que se puede guardar. */
          total(fecha        )                     {
    if (this.totalDia.has(fecha)) return this.totalDia.get(fecha);
    let suma = 0, hay = false;
    for (let hr = this.h.apertura; hr < this.h.cierre; hr++) {
      const d = demandaEstimada(this.h, clave(fecha, hr));
      if (d === undefined) continue;
      suma += d; if (this.h.ventas.has(clave(fecha, hr))) hay = true;
    }
    // Un día sin datos puede llegar después (cierre de caja tardío): solo se guarda lo que sí hay.
    if (!hay) return undefined;
    this.totalDia.set(fecha, suma);
    return suma;
  }

  /**
   * Factor del calendario para `fecha`, aprendido de los últimos 365 días: para cada día con la misma
   * etiqueta, cuánto vendió frente a los días normales del mismo día de la semana cercanos.
   * Se encoge hacia 1 cuando hay pocos ejemplos (no se cree en un solo feriado).
   */
  factorCalendario(fecha        )         {
    const etq = this.h.etiquetas(fecha);
    if (!etq.length) return 1;
    const k = fecha + "|" + etq.join(",");
    if (this.calendario.has(k)) return this.calendario.get(k) ;
    let f = 1;
    for (const e of etq) {
      let suma = 0, n = 0;
      for (let d = 1; d <= 365; d++) {
        const dia = mover(fecha, -d);
        if (!this.h.etiquetas(dia).includes(e)) continue;
        const real = this.total(dia);
        if (real === undefined) continue;
        const normales           = [];
        for (const s of [-21, -14, -7, 7, 14, 21]) {
          const otro = mover(dia, s);
          if (otro >= fecha || this.h.etiquetas(otro).length) continue;
          const t = this.total(otro);
          if (t !== undefined && t > 0) normales.push(t);
        }
        if (!normales.length) continue;
        suma += real / (normales.reduce((a, b) => a + b, 0) / normales.length);
        n++;
      }
      const encogido = 3; // equivale a 3 días «normales» de prior
      f *= (suma + encogido) / (n + encogido);
    }
    this.calendario.set(k, f);
    return f;
  }

  /** Media y varianza de la misma hora y día de la semana, sin el efecto del calendario. */
          base(fecha        , hr        )                                      {
    const k = clave(fecha, hr);
    const c = this.baseCache.get(k);
    if (c) return c;
    let sw = 0, sx = 0, sxx = 0, n = 0;
    for (let s = 1; s <= this.semanas; s++) {
      const dia = mover(fecha, -7 * s);
      const d = demandaEstimada(this.h, clave(dia, hr));
      if (d === undefined || this.total(dia) === undefined) continue; // sin dato o antes de que haya historia
      const x = d / this.factorCalendario(dia);
      const w = Math.pow(0.85, s - 1);
      sw += w; sx += w * x; sxx += w * x * x; n++;
    }
    const media = sw ? sx / sw : 0;
    const varMuestra = sw ? Math.max(0, sxx / sw - media * media) * (n > 1 ? n / (n - 1) : 1) : media;
    // Al menos Poisson; con pocas semanas, más incertidumbre.
    const r = { media, varianza: Math.max(media, varMuestra) * (n < 3 ? 1.5 : 1) };
    this.baseCache.set(k, r);
    return r;
  }

  /**
   * Pronóstico de la hora `hr` de `fecha`, sabiendo lo vendido hoy hasta el minuto `ahora`.
   * `aviso` es el factor que dio el administrador para hoy (1 = nada).
   */
  pronosticar(fecha        , hr        , ahora        , aviso = 1)                 {
    const cal = this.factorCalendario(fecha) * aviso;
    // Cómo va el día: lo vendido hoy frente a lo que se esperaba hasta ahora (con encogimiento).
    let hoy = 0, esperado = 0;
    for (let x = this.h.apertura; x * 60 < ahora; x++) {
      const fin = Math.min(60, ahora - x * 60);
      const b = this.base(fecha, x).media * cal;
      esperado += (b * fin) / 60;
      const v = this.h.ventas.get(clave(fecha, x)) ?? 0;
      const sin = this.h.sinProducto.get(clave(fecha, x)) ?? 0;
      hoy += sin > 0 && fin > sin ? v * Math.min(2, fin / (fin - sin)) : v;
    }
    const k = 20;
    const factorDia = Math.min(2, Math.max(0.5, (hoy + k) / (esperado + k)));
    const b = this.base(fecha, hr);
    const f = cal * factorDia;
    return { tasa: b.media * f, varianza: b.varianza * f * f, factorCalendario: cal, factorDia };
  }
}

/** Cuantil de la normal estándar (aproximación de Acklam, error < 1e-4 en lo que importa aquí). */
export function cuantilNormal(p        )         {
  const a = [-39.6968302866538, 220.946098424521, -275.928510446969, 138.357751867269, -30.6647980661472, 2.50662827745924];
  const b = [-54.4760987982241, 161.585836858041, -155.698979859887, 66.8013118877197, -13.2806815528857];
  const c = [-0.00778489400243029, -0.322396458041136, -2.40075827716184, -2.54973253934373, 4.37466414146497, 2.93816398269878];
  const d = [0.00778469570904146, 0.32246712907004, 2.445134137143, 3.75440866190742];
  const q = Math.min(0.999, Math.max(0.001, p));
  if (q < 0.02425) {
    const r = Math.sqrt(-2 * Math.log(q));
    return (((((c[0] * r + c[1]) * r + c[2]) * r + c[3]) * r + c[4]) * r + c[5]) / ((((d[0] * r + d[1]) * r + d[2]) * r + d[3]) * r + 1);
  }
  if (q > 1 - 0.02425) return -cuantilNormal(1 - q);
  const r = q - 0.5, s = r * r;
  return (((((a[0] * s + a[1]) * s + a[2]) * s + a[3]) * s + a[4]) * s + a[5]) * r / (((((b[0] * s + b[1]) * s + b[2]) * s + b[3]) * s + b[4]) * s + 1);
}
