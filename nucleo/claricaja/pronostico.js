// Generado desde src/claricaja/pronostico.ts. No editar aquí.
                                                        

const MS_SEMANA = 7 * 24 * 3600 * 1000;

function aFecha(hora        )       {
  return new Date(hora + ":00Z"); // se trata como hora local "plana"; no importa la zona
}
function aHora(d      )         {
  return d.toISOString().slice(0, 13) + ":00";
}

/**
 * Pronóstico base, sin IA:
 * 1. Promedio de lo vendido en el mismo día de la semana y la misma hora en las últimas N semanas.
 * 2. Ajuste por cómo va el día: ventas de hoy hasta ahora frente a lo normal a esta hora
 *    (acotado entre 0,7 y 1,3 para que una mañana rara no dispare la sugerencia).
 * Es la línea base contra la que se medirá cualquier modelo más sofisticado.
 */
export function pronosticar(
  ventas             ,
  local        ,
  producto        ,
  horaObjetivo        ,
  semanas = 4,
)             {
  const idx = new Map                ();
  for (const v of ventas) {
    if (v.local === local && v.producto === producto) {
      idx.set(v.hora, (idx.get(v.hora) ?? 0) + v.cantidad);
    }
  }
  return pronosticarConIndice(idx, producto, horaObjetivo, semanas);
}

/**
 * Lo mismo que `pronosticar`, pero con las ventas de un producto ya indexadas por hora
 * ("2026-12-01T12:00" -> cantidad). Lo usa el simulador para no recorrer un año en cada consulta.
 */
export function pronosticarConIndice(
  idx                     ,
  producto        ,
  horaObjetivo        ,
  semanas = 4,
)             {
  const objetivo = aFecha(horaObjetivo);

  const historicos           = [];
  for (let s = 1; s <= semanas; s++) {
    const h = aHora(new Date(objetivo.getTime() - s * MS_SEMANA));
    if (idx.has(h)) historicos.push(idx.get(h) );
  }
  const base = historicos.length ? historicos.reduce((a, b) => a + b, 0) / historicos.length : 0;

  // Cómo va el día: horas de hoy antes de la objetivo (desde las 06:00) frente a las mismas horas de semanas pasadas.
  let hoy = 0;
  let normal = 0;
  let semanasNormal = 0;
  const inicioDia = new Date(objetivo);
  inicioDia.setUTCHours(6);
  for (let t = inicioDia.getTime(); t < objetivo.getTime(); t += 3600 * 1000) {
    hoy += idx.get(aHora(new Date(t))) ?? 0;
  }
  for (let s = 1; s <= semanas; s++) {
    let suma = 0;
    let hay = false;
    for (let t = inicioDia.getTime(); t < objetivo.getTime(); t += 3600 * 1000) {
      const h = aHora(new Date(t - s * MS_SEMANA));
      if (idx.has(h)) { suma += idx.get(h) ; hay = true; }
    }
    if (hay) { normal += suma; semanasNormal++; }
  }
  const promedioNormal = semanasNormal ? normal / semanasNormal : 0;
  let factorDia = 1;
  if (promedioNormal >= 5) factorDia = Math.min(1.3, Math.max(0.7, hoy / promedioNormal));

  return {
    producto,
    hora: horaObjetivo,
    esperado: Math.round(base * factorDia * 10) / 10,
    semanasUsadas: historicos.length,
    factorDia: Math.round(factorDia * 100) / 100,
  };
}
