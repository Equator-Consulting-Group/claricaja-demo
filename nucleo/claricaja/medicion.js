// Generado desde src/claricaja/medicion.ts. No editar aquí.
                                                

                          
                 
                                           
                                     
 

function resumir(rs                 )          {
  const prep = rs.reduce((a, r) => a + r.preparadas, 0);
  const bot = rs.reduce((a, r) => a + r.botadas, 0);
  const min = rs.reduce((a, r) => a + r.minutosSinProducto, 0);
  return {
    turnos: rs.length,
    mermaPct: prep ? Math.round((bot / prep) * 1000) / 10 : 0,
    minutosSinProductoPromedio: rs.length ? Math.round((min / rs.length) * 10) / 10 : 0,
  };
}

/**
 * Compara turnos con y sin el sistema. Es la prueba del piloto.
 * Ojo: con pocos turnos la diferencia puede ser ruido; TAREAS.md pide agregar una prueba estadística.
 */
export function compararTurnos(rs                 )                                 {
  return { con: resumir(rs.filter((r) => r.conSistema)), sin: resumir(rs.filter((r) => !r.conSistema)) };
}
