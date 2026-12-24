// Generado desde src/claricaja/sugerencia.ts. No editar aquí.
                                                                                      

/**
 * Cuánto preparar = lo esperado + colchón − lo que ya hay (listas + en preparación),
 * redondeado hacia arriba a tandas completas. Nunca negativo.
 */
export function sugerir(p            , estado             , cfg                )             {
  const disponibles = estado.listas + estado.enPreparacion;
  const falta = Math.max(0, p.esperado + cfg.colchon - disponibles);
  const preparar = falta === 0 ? 0 : Math.ceil(falta / cfg.tanda) * cfg.tanda;
  const confianza = p.semanasUsadas >= 3 ? "alta" : p.semanasUsadas === 2 ? "media" : "baja";
  const esperadoTxt = Math.round(p.esperado);
  const texto = preparar === 0
    ? `Estimo ${esperadoTxt} porciones en la próxima hora. Con ${disponibles} entre listas y en preparación alcanza. No prepares más por ahora.`
    : `Estimo ${esperadoTxt} porciones en la próxima hora. Tienes ${estado.listas} listas y ${estado.enPreparacion} en preparación. Te sugiero preparar ${preparar} más.`;
  return { producto: p.producto, hora: p.hora, esperado: p.esperado, disponibles, preparar, confianza, texto };
}
