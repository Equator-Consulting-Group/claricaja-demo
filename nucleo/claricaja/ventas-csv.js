// Generado desde src/claricaja/ventas-csv.ts. No editar aquí.
                                            

/**
 * Lee un CSV con columnas: local,producto,hora,cantidad
 * hora en formato 2026-12-01T12:00. Ignora líneas vacías.
 * Formato pensado para un export de la caja; el adaptador de Justo u otra caja
 * debe producir estas mismas filas.
 */
export function leerVentasCsv(texto        )              {
  const lineas = texto.split(/\r?\n/).filter((l) => l.trim() !== "");
  if (lineas.length === 0) return [];
  const cab = lineas[0].split(",").map((c) => c.trim().toLowerCase());
  const idx = (n        ) => {
    const i = cab.indexOf(n);
    if (i < 0) throw new Error(`Falta la columna «${n}» en el CSV`);
    return i;
  };
  const [iL, iP, iH, iC] = [idx("local"), idx("producto"), idx("hora"), idx("cantidad")];
  return lineas.slice(1).map((linea, n) => {
    const c = linea.split(",").map((x) => x.trim());
    const cantidad = Number(c[iC]);
    if (!Number.isFinite(cantidad) || cantidad < 0) {
      throw new Error(`Cantidad inválida en la línea ${n + 2}: «${c[iC]}»`);
    }
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:00$/.test(c[iH])) {
      throw new Error(`Hora inválida en la línea ${n + 2}: «${c[iH]}» (se espera 2026-12-01T12:00)`);
    }
    return { local: c[iL], producto: c[iP], hora: c[iH], cantidad };
  });
}
