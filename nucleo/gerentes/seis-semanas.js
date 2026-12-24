// Generado desde src/gerentes/seis-semanas.ts. No editar aquí.
// Regla B del laboratorio de Tomás (versión 0.2): el promedio de los últimos seis cierres del mismo día de la
// semana dentro de 49 días, más un 14 %. Se abstiene si tiene menos de tres o si falta el cierre de ayer.
// Sirve de rival conocido: en sus 30 réplicas pierde contra el gerente de siempre.

                                                         
import { cierresMismoDia, masDias } from "./comun.js";

export function reglaSeisSemanas(opciones                      = {})          {
  const factor = opciones.factor ?? 1.14; // 1 + margen

  return {
    nombre: "regla de seis semanas",
    planear: (info) => {
      if (!info.cierresConocidos.has(masDias(info.fecha, -1))) return null;
      const plan                         = {};
      for (const v of info.platos) {
        const cs = cierresMismoDia(v.historial, info.cierresConocidos, info.fecha, info.local.apertura, info.local.cierre, 49).slice(0, 6);
        if (cs.length < 3) return null;
        plan[v.plato.plato] = Math.round((cs.reduce((a, b) => a + b, 0) / cs.length) * factor);
      }
      return plan;
    },
  };
}

/** Un porcentaje fijo sobre el plan base (para ensayar «¿y si preparo un X % más?»). */
export function porcentajeFijo(pct        )          {
  return {
    nombre: `plan base ${pct >= 0 ? "+" : ""}${pct} %`,
    planear: (info) => Object.fromEntries(Object.entries(info.planBase).map(([k, v]) => [k, Math.round((v * (100 + pct)) / 100)])),
  };
}
