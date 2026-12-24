// Generado desde src/gerentes/costumbre.ts. No editar aquí.
// La costumbre del simulador del 24 dic: un nivel fijo por hora, el mismo todos los días, sacado del promedio
// (lo que sabe un administrador con mucha experiencia). `extra` = tandas de colchón.

import { enTandas,              } from "../laboratorio/gerente.js";

export function costumbre(promedioPorHora                       , apertura        , extra        )          {
  return {
    nombre: extra > 0 ? `costumbre (+${extra} tanda)` : "costumbre (justa)",
    cocinar: (c) => {
      const h = Math.floor(c.minuto / 60) - apertura;
      const porHora = promedioPorHora.get(c.producto.plato) [h] ?? 0;
      const objetivo = (porHora * (c.producto.minutosPreparacion + 15)) / 60 + extra * c.producto.tanda;
      return enTandas(objetivo - c.listas - c.enPreparacion, c.producto.tanda);
    },
  };
}
