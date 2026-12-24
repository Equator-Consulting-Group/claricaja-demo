// Generado desde src/laboratorio/ensayo.ts. No editar aquí.
// Protocolo de pruebas (encargo de Tomás, pág. 7): el primer tramo crea historia con el gerente de siempre.
// Al terminar se copia todo (bodega, cuentas, pedidos, registros) y cada rama sigue sola con el mismo mundo.
// Lo que cambia entre ramas es solo la decisión; los clientes, ausencias, entregas y fallas de caja son iguales.

import { generarMundo,                        } from "./mundo.js";
import { copiarEstado, estadoInicial, simularDia,                                                                                                    } from "./local.js";
                                         

                         
               
                           
                                                                   
                         
                                                                
 

/** Corre la historia común y después cada rama desde la misma copia. */
export function ensayar(
  mundo       , historia      , ramas        ,
  opciones                                                                          = {},
)         {
  const e = estadoInicial(mundo);
  const hist                 = [];
  while (e.dia < mundo.dias.length && mundo.dias[e.dia].fecha < mundo.local.pruebaDesde) hist.push(simularDia(e, mundo, historia));
  const estadoHistoria = copiarEstado(e);
  return {
    mundo, historia: hist, estadoHistoria,
    ramas: ramas.map((rama) => {
      const c = copiarEstado(estadoHistoria);
      const dias                 = [];
      while (c.dia < mundo.dias.length) {
        const op              = {};
        if (opciones.trazaFecha && mundo.dias[c.dia].fecha === opciones.trazaFecha) {
          op.traza = new Map(mundo.local.platos.map((p) => [p.plato, []]));
          opciones.trazas?.set(rama.nombre, op.traza);
        }
        dias.push(simularDia(c, mundo, rama, op));
      }
      return { rama, dias, estado: c };
    }),
  };
}

                          
               
                 
                      
                    
                                                                        
                   
                     
                   
                  
                   
                           
                     
                     
                             
                        
                               
                          
                       
                  
                                                                                                                
                       
                     
                        
 

export function sumarPlatos(rs                  ) {
  const t = { preparadas: 0, vendidas: 0, botadas: 0, perdidas: 0, perdidasPersonal: 0, sustitutos: 0, baseBotada: 0, clientes: 0, minutosSinProducto: 0, minutosEspera: 0, costoMerma: 0, margenPerdido: 0 };
  for (const r of rs) for (const k of Object.keys(t)                      ) t[k] += r[k];
  return t;
}

export function resumir(dias                )          {
  const dinero         = { ventas: 0, costoVendido: 0, mermaPlatos: 0, mermaBase: 0, mermaInsumos: 0, comisiones: 0, personal: 0, fijos: 0, costoSistema: 0, utilidad: 0 };
  for (const d of dias) for (const k of Object.keys(dinero)                    ) dinero[k] += d.dinero[k];
  const p = sumarPlatos(dias.flatMap((d) => d.platos));
  return {
    dias: dias.length, dinero, solicitudes: p.clientes, atendidas: p.clientes - p.perdidas,
    servicio: p.clientes ? (p.clientes - p.perdidas) / p.clientes : 1,
    preparadas: p.preparadas, vendidas: p.vendidas, botadas: p.botadas, perdidas: p.perdidas, perdidasPersonal: p.perdidasPersonal,
    sustitutos: p.sustitutos, baseBotada: p.baseBotada, minutosSinProducto: p.minutosSinProducto, minutosEspera: p.minutosEspera,
    sugerenciasAceptadas: dias.filter((d) => d.sugerencia === "aceptada").length,
    planesCambiados: dias.filter((d) => d.cambioPlan).length,
    abstenciones: dias.filter((d) => d.sugerencia === "abstencion").length,
    errores: dias.reduce((a, d) => a + d.errores.length, 0),
    costoErrores: p.costoMerma + p.margenPerdido, costoMerma: p.costoMerma, margenPerdido: p.margenPerdido,
  };
}

/** Puente de utilidad B − A en centavos: de dónde sale la diferencia. */
export function puente(a         , b         ) {
  const dif = (k              ) => b.dinero[k] - a.dinero[k];
  return {
    ventas: dif("ventas"),
    costoVendido: -dif("costoVendido"),
    merma: -(dif("mermaPlatos") + dif("mermaBase") + dif("mermaInsumos")),
    comisiones: -dif("comisiones"),
    personalYFijos: -(dif("personal") + dif("fijos")),
    costoSistema: -dif("costoSistema"),
    utilidad: dif("utilidad"),
  };
}

/** Primer día en que las dos ramas hicieron algo distinto (plan o cocina). */
export function primerDiaDistinto(a                , b                )                {
  for (let i = 0; i < Math.min(a.length, b.length); i++) {
    const x = a[i], y = b[i];
    if (x.platos.some((p, k) => p.plan !== y.platos[k].plan || p.preparadas !== y.platos[k].preparadas)) return x.fecha;
  }
  return null;
}

/** Corre la misma comparación con varias semillas: cada semilla es otro mundo posible. */
export function replicar(local       , semillas          , armar                                                    ) {
  return semillas.map((semilla) => {
    const m = generarMundo({ ...local, semilla });
    const { historia, a, b } = armar(m);
    const en = ensayar(m, historia, [a, b]);
    return { semilla, a: en.ramas[0].dias, b: en.ramas[1].dias };
  });
}

/** Diferencia acumulada de utilidad B − A (centavos) en los primeros `n` días de prueba. */
export function diferenciaHasta(a                , b                , n        )         {
  let s = 0;
  for (let i = 0; i < Math.min(n, a.length, b.length); i++) s += b[i].dinero.utilidad - a[i].dinero.utilidad;
  return s;
}
