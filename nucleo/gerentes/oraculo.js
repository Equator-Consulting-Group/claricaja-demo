// Generado desde src/gerentes/oraculo.ts. No editar aquí.
// El techo: sabe exactamente cuántos clientes vienen. Ningún gerente real puede superarlo.
// Ve el futuro, así que sus resultados se marcan como trampa.

import { enTandas,              } from "../laboratorio/gerente.js";
import { llegan,            } from "../laboratorio/mundo.js";

export function oraculo(m        )          {
  return {
    nombre: "con el futuro a la vista",
    veElFuturo: true,
    planear: m ? (info) => {
      const di = m.dias.findIndex((d) => d.fecha === info.fecha);
      return Object.fromEntries(m.local.platos.map((p) => {
        let s = 0;
        for (let j = 0; j < m.pasosPorDia; j++) s += llegan(m, p.plato, di, j);
        return [p.plato, s + 2 * p.tanda]; // un poco de base de más: el redondeo en tandas no debe dejarlo sin base
      }));
    } : undefined,
    cocinar: (c) => {
      const objetivo = c.demandaFutura(c.producto.minutosPreparacion + 15) + c.enCola;
      return enTandas(objetivo - (c.listas - c.porVencer) - c.enPreparacion, c.producto.tanda);
    },
  };
}
