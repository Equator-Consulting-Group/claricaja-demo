// Generado desde src/laboratorio/gerente.ts. No editar aquí.
// Lo que un gerente puede ver y decidir. Es el único punto de contacto entre el restaurante y quien lo maneja
// (el gerente de siempre, la regla de Tomás, Claricaja o un sistema externo por el adaptador).
//
// Regla del laboratorio: el gerente solo recibe lo que habría sabido en ese momento. Nunca ve la demanda real,
// los clientes que se fueron ni un cierre de caja que todavía no llegó. La única excepción es `demandaFutura`,
// que existe solo para el oráculo (el techo teórico) y se marca como trampa en los resultados.

                                               

/** Lo que el gerente sabe de un plato a la mañana. */
                             
               
                                                                                  
                                 
                                                                                
                                   
 

/** Información para el plan de las 08:30. */
                             
                
               
                       
                                               
                                
                                                                    
                                 
                                   
                                
                   
                                                                                     
                
                                                                                   
                                   
 

/** Lo que ve la cocina en cada revisión de 15 minutos, por plato. */
                           
                  
                
                                      
                 
                 
                        
                                                                                      
                    
                                  
                 
                                 
                                   
                
                                               
               
                                                                                      
               
                                                                      
                                             
 

                          
                 
                                                                                      
                                                                
                                                                                                           
                                    
                                                                         
                                                  
                                                                                           
                       
 

/** Una rama del ensayo: el gerente de siempre y, si hay, el sistema que le sugiere. */
                       
                 
                    
                           
                                                                               
                      
                                                       
                               
 

const ventana = (p       ) => p.minutosPreparacion + 15;
export const enTandas = (falta        , tanda        ) => (falta <= 0 ? 0 : Math.ceil(falta / tanda) * tanda);

/** Plan típico de un plato: el del gerente para ese día de la semana, o los clientes de un día normal según su curva. */
export const planTipico = (p       , fecha         ) =>
  p.planPorDiaSemana && fecha ? p.planPorDiaSemana[new Date(fecha + "T00:00:00Z").getUTCDay()] : Math.round(p.curva.reduce((a, b) => a + b, 0));

/**
 * La cocina de siempre durante el día: mantiene en la línea lo que el plan reparte para la próxima media
 * hora según la forma típica del día. Es lo que hace la cocina si nadie le dice otra cosa.
 */
export function cocinaHabitual(c          , apertura        )         {
  const total = c.producto.curva.reduce((a, b) => a + b, 0) || 1;
  const h = Math.floor(c.minuto / 60) - apertura;
  const porHora = (c.plan * (c.producto.curva[h] ?? 0)) / total;
  const objetivo = (porHora * ventana(c.producto)) / 60;
  return enTandas(objetivo - c.listas - c.enPreparacion, c.producto.tanda);
}
