// Generado desde src/gerentes/habitual.ts. No editar aquí.
// El gerente de siempre (regla A del laboratorio de Tomás, versión 0.2): a las 08:30 combina el promedio de
// hasta cuatro cierres del mismo día de la semana (60 %) con su plan típico (40 %) y añade un 10 %.
// Sin cierres usa su plan típico más el margen. Durante el día la cocina sigue su costumbre con ese plan.

                                                         
import { planTipico } from "../laboratorio/gerente.js";
import { cierresMismoDia } from "./comun.js";

export function gerenteHabitual(opciones                                                       = {})          {
  const peso = opciones.peso ?? 0.6, margen = opciones.margen ?? 0.1, n = opciones.cierres ?? 4;
  return {
    nombre: "gerente de siempre",
    planear: (info) => Object.fromEntries(info.platos.map((v) => {
      const tipico = planTipico(v.plato);
      const cs = cierresMismoDia(v.historial, info.cierresConocidos, info.fecha, info.local.apertura, info.local.cierre, 7 * n).slice(0, n);
      const prom = cs.length ? cs.reduce((a, b) => a + b, 0) / cs.length : tipico;
      const base = cs.length ? peso * prom + (1 - peso) * tipico : tipico;
      return [v.plato.plato, Math.round(base * (1 + margen))];
    })),
  };
}
