// Generado desde src/gerentes/habitual.ts. No editar aquí.
// El gerente de siempre (regla A del laboratorio de Tomás, versión 0.2): a las 08:30 combina el promedio de
// hasta cuatro cierres del mismo día de la semana (60 %) con su plan típico (40 %) y añade un 10 %.
// Sin cierres usa su plan típico más el margen. Durante el día la cocina sigue su costumbre con ese plan.

                                                         
import { planTipico } from "../laboratorio/gerente.js";
import { cierresMismoDia } from "./comun.js";

export function gerenteHabitual(opciones                                                                             = {})          {
  // factor = 1 + margen, escrito entero para que el redondeo sea el mismo que en la referencia 0.2.
  const peso = opciones.peso ?? 0.6, factor = opciones.factor ?? 1.1, n = opciones.cierres ?? 4, ventana = opciones.ventanaDias ?? 7 * n;
  return {
    nombre: "gerente de siempre",
    planear: (info) => Object.fromEntries(info.platos.map((v) => {
      const tipico = planTipico(v.plato, info.fecha);
      const cs = cierresMismoDia(v.historial, info.cierresConocidos, info.fecha, info.local.apertura, info.local.cierre, ventana).slice(0, n);
      if (!cs.length) return [v.plato.plato, Math.round(tipico * factor)];
      const prom = cs.reduce((a, b) => a + b, 0) / cs.length;
      return [v.plato.plato, Math.round((peso * prom + (1 - peso) * tipico) * factor)];
    })),
  };
}
