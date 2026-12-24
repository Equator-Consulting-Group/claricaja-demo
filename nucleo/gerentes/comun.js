// Generado desde src/gerentes/comun.ts. No editar aquí.
// Ayudas que comparten los gerentes. Solo leen lo que el gerente ve.

const MS_DIA = 86400000;
export const masDias = (f        , n        ) => new Date(Date.parse(f + "T00:00:00Z") + n * MS_DIA).toISOString().slice(0, 10);
export const diaSemana = (f        ) => new Date(f + "T00:00:00Z").getUTCDay();
export const horaClave = (fecha        , h        ) => `${fecha}T${String(h).padStart(2, "0")}:00`;

/** Ventas registradas de un día (platos), o undefined si su cierre no se conoce. */
export function totalDia(historial                     , cierres             , fecha        , apertura        , cierre        )                     {
  if (!cierres.has(fecha)) return undefined;
  let s = 0;
  for (let h = apertura; h < cierre; h++) s += historial.get(horaClave(fecha, h)) ?? 0;
  return s;
}

/** Cierres conocidos del mismo día de la semana, del más reciente al más viejo, dentro de `dias` días. */
export function cierresMismoDia(historial                     , cierres             , fecha        , apertura        , cierre        , dias        )           {
  const out           = [];
  for (let s = 7; s <= dias; s += 7) {
    const t = totalDia(historial, cierres, masDias(fecha, -s), apertura, cierre);
    if (t !== undefined) out.push(t);
  }
  return out;
}
