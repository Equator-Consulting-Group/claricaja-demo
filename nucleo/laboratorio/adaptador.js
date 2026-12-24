// Generado desde src/laboratorio/adaptador.ts. No editar aquí.
// Conexión con un sistema externo (la inteligencia que arma Tomás, o cualquier otra).
// El laboratorio manda en JSON lo que el gerente sabe a las 08:30 y recibe cantidades o una abstención.
// Si la respuesta llega tarde, no es válida o el sistema se abstiene, queda el plan base.
// El restaurante conserva el control: el sistema externo nunca toca la física del local.

                                                        

export const VERSION_CONTRATO = "laboratorio-qsr/0.3";

/** Lo que recibe el sistema externo. Solo datos, nada que no habría sabido el gerente. */
                            
                   
                
                
               
                                                                                                                  
                                                                             
                                                                                
                                                                                 
                             
                                                      
                
                                   
            
                                                                                                   
                                   
                                     
                     
    
 

/** Lo que puede responder: cantidades por plato, o abstenerse. */
                                                                                      

                                        
                      
                  
                       
                
                    
                    
 

const MS_DIA = 86400000;
const masDias = (f        , n        ) => new Date(Date.parse(f + "T00:00:00Z") + n * MS_DIA).toISOString().slice(0, 10);

export function armarSolicitud(info            , diasHistoria        , esFeriado                        )            {
  const desde = masDias(info.fecha, -diasHistoria);
  const ventas                      = [];
  const sinProducto                           = [];
  for (const v of info.platos) {
    for (const [k, n] of v.historial) {
      const f = k.slice(0, 10);
      if (f >= desde && f < info.fecha) ventas.push({ fecha: f, hora: Number(k.slice(11, 13)), plato: v.plato.plato, cantidad: n });
    }
    for (const [k, n] of v.sinProducto) {
      const f = k.slice(0, 10);
      if (f >= desde && f < info.fecha) sinProducto.push({ fecha: f, hora: Number(k.slice(11, 13)), plato: v.plato.plato, minutos: n });
    }
  }
  return {
    contrato: VERSION_CONTRATO, local: info.local.nombre, fecha: info.fecha, hora: "08:30",
    ventas, sinProducto,
    cierresConocidos: [...info.cierresConocidos].filter((f) => f >= desde).sort(),
    calendario: { feriado: esFeriado(info.fecha), diaSemana: new Date(info.fecha + "T00:00:00Z").getUTCDay() },
    aviso: info.aviso, planBase: { ...info.planBase },
    limites: {
      platos: info.platos.map((v) => ({ plato: v.plato.plato, tanda: v.plato.tanda, precio: v.plato.precio, costo: v.plato.costo, vidaUtilMin: v.plato.vidaUtilMin })),
      bodega: { ...info.bodega }, enCamino: { ...info.enCamino }, personas: info.personas,
    },
  };
}

/** Revisa una respuesta. Devuelve las cantidades, "abstencion" o el motivo por el que no sirve. */
export function validarRespuesta(r         , platos          )                                                 {
  if (!r || typeof r !== "object") return "no es un objeto";
  if ("abstencion" in r && (r                           ).abstencion === true) return "abstencion";
  const c = (r                            ).cantidades;
  if (!c || typeof c !== "object") return "faltan cantidades";
  const out                         = {};
  for (const p of platos) {
    const n = (c                           )[p];
    if (typeof n !== "number" || !Number.isFinite(n) || n < 0 || n > 5000) return `cantidad inválida para ${p}`;
    out[p] = Math.round(n);
  }
  return out;
}

/**
 * Un gerente que pregunta a un sistema externo. `responder` recibe la solicitud en JSON (texto) y devuelve
 * la respuesta en JSON (texto). Así se prueba igual una función local, un proceso o una llamada por red.
 */
export function gerenteExterno(
  nombre        ,
  responder                                   ,
  opciones                                                                                                         = {},
)                                                    {
  const limite = opciones.limiteMs ?? 2000;
  const reloj = opciones.reloj ?? (() => performance.now());
  const est                        = { solicitudes: 0, validas: 0, abstenciones: 0, tarde: 0, invalidas: 0, errores: [] };
  const anotar = (msg        ) => { if (est.errores.length < 20) est.errores.push(msg); };
  return {
    nombre,
    estadisticas: est,
    planear: (info) => {
      est.solicitudes++;
      const sol = JSON.stringify(armarSolicitud(info, opciones.diasHistoria ?? 63, opciones.esFeriado ?? (() => false)));
      const t0 = reloj();
      let texto        ;
      try { texto = responder(sol); } catch (e) { est.invalidas++; anotar(`${info.fecha}: falló (${(e         ).message})`); return null; }
      if (reloj() - t0 > limite) { est.tarde++; anotar(`${info.fecha}: llegó tarde`); return null; }
      let r         ;
      try { r = JSON.parse(texto); } catch { est.invalidas++; anotar(`${info.fecha}: no es JSON`); return null; }
      const v = validarRespuesta(r, info.platos.map((p) => p.plato.plato));
      if (v === "abstencion") { est.abstenciones++; return null; }
      if (typeof v === "string") { est.invalidas++; anotar(`${info.fecha}: ${v}`); return null; }
      est.validas++;
      return v;
    },
  };
}
