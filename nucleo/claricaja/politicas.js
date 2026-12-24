// Generado desde src/claricaja/politicas.ts. No editar aquí.
// Claricaja como gerente del laboratorio. Usa solo lo que el laboratorio le muestra (gerente.ts).
// Es un contendiente más: la inteligencia que arma Tomás por separado se enchufa igual, por el adaptador.

import { enTandas,                             } from "../laboratorio/gerente.js";
import { etiquetasDelDia } from "../laboratorio/mundo.js";
import { pronosticarConIndice } from "./pronostico.js";
import { PronosticadorAvanzado, cuantilNormal } from "./pronostico-avanzado.js";

const ventana = (c          ) => c.producto.minutosPreparacion + 15;
const horaClave = (fecha        , h        ) => `${fecha}T${String(h).padStart(2, "0")}:00`;

/**
 * Claricaja base: el pronóstico base (mismo día y hora de las últimas 4 semanas, ajustado por cómo va el día),
 * aprendiendo solo de lo vendido. Cubre hasta que salga la próxima tanda y suma un colchón.
 */
export function claricaja(z = 1)          {
  return {
    nombre: "Claricaja",
    cocinar: (c) => {
      const h = Math.floor(c.minuto / 60);
      const pAhora = pronosticarConIndice(c.historial, c.producto.plato, horaClave(c.fecha, h));
      const pLuego = pronosticarConIndice(c.historial, c.producto.plato, horaClave(c.fecha, h + 1));
      const tasaLuego = pLuego.factorDia > 0 ? (pLuego.esperado / pLuego.factorDia) * pAhora.factorDia : 0;
      const fin = c.minuto + ventana(c);
      const corte = (h + 1) * 60;
      const esperado = (pAhora.esperado * (Math.min(fin, corte) - c.minuto)) / 60 + (tasaLuego * Math.max(0, fin - corte)) / 60;
      const objetivo = esperado + c.enCola + z * Math.sqrt(esperado);
      return enTandas(objetivo - (c.listas - c.porVencer) - c.enPreparacion, c.producto.tanda);
    },
  };
}

/** z del colchón de Pro: calibrado en la semilla 101 y evaluado en otras (simulador del 24 dic). */
export const Z_PRO = 0;

/**
 * Claricaja Pro: pronóstico avanzado (corrige faltantes, aprende el calendario, ajusta en el día, escucha el
 * aviso del equipo) y decide por costo. A la mañana planea la base del día; durante el día pide tandas.
 */
export function claricajaPro(opciones                                                                                       )          {
  const motores = new WeakMap                                            ();
  const motor = (historial                     , sinProducto                     ) => {
    let m = motores.get(historial);
    if (!m) {
      m = new PronosticadorAvanzado({ ventas: historial, sinProducto, etiquetas: etiquetasDelDia, apertura: opciones.apertura, cierre: opciones.cierre });
      motores.set(historial, m);
    }
    return m;
  };
  const pro          = {
    nombre: opciones.nombre ?? (opciones.usarAviso ? "Claricaja Pro + aviso del equipo" : "Claricaja Pro"),
    planear: (info) => {
      // Base del día: lo esperado más un colchón. Botar base cuesta solo lo perecible; faltar cuesta la venta.
      const costoBase = new Map(info.local.insumos.filter((i) => i.enBase).map((i) => [i.insumo, i.costoCent / 100]));
      return Object.fromEntries(info.platos.map((v) => {
        const m = motor(v.historial, v.sinProducto);
        let media = 0, varianza = 0;
        for (let h = info.local.apertura; h < info.local.cierre; h++) {
          const p = m.pronosticar(info.fecha, h, info.local.apertura * 60, opciones.usarAviso ? info.aviso : 1);
          media += p.tasa; varianza += p.varianza;
        }
        if (media <= 0) return [v.plato.plato, info.planBase[v.plato.plato]];
        const sobra = Object.entries(v.plato.receta).reduce((a, [i, q]) => a + q * (costoBase.get(i) ?? 0), 0);
        const margen = v.plato.precio - v.plato.costo;
        const z = cuantilNormal(margen / (margen + Math.max(0.01, sobra)));
        const sd = Math.sqrt(varianza + (0.1 * media) ** 2); // más la incertidumbre del día entero
        return [v.plato.plato, Math.round(media + z * sd)];
      }));
    },
    cocinar: (c) => {
      const m = motor(c.historial, c.sinProducto);
      const aviso = opciones.usarAviso ? c.aviso : 1;
      const h = Math.floor(c.minuto / 60);
      const fin = c.minuto + ventana(c);
      const corte = (h + 1) * 60;
      const a = m.pronosticar(c.fecha, h, c.minuto, aviso);
      const b = h + 1 < opciones.cierre ? m.pronosticar(c.fecha, h + 1, c.minuto, aviso) : { tasa: 0, varianza: 0 };
      const fa = (Math.min(fin, corte) - c.minuto) / 60, fb = Math.max(0, fin - corte) / 60;
      const media = a.tasa * fa + b.tasa * fb;
      const varianza = a.varianza * fa + b.varianza * fb;
      const margen = c.producto.precio - c.producto.costo;
      const fraccionBotada = fin + 30 >= opciones.cierre * 60 ? 1 : 0.5;
      const critico = margen / (margen + c.producto.costo * fraccionBotada);
      const z = opciones.z ?? cuantilNormal(critico);
      const objetivo = media + c.enCola + z * Math.sqrt(varianza);
      pro.ultima = { esperado: media, objetivo };
      // Lo que está por vencer se vende primero: solo se descuenta lo que no alcanza a venderse antes.
      const usable = c.listas - Math.max(0, c.porVencer - media * 0.5) + c.enPreparacion;
      let q = enTandas(objetivo - usable, c.producto.tanda);
      // Cerca del cierre, la última tanda se cocina solo si lo que se espera vender de ella deja más margen
      // de lo que cuesta botar el resto.
      if (c.minuto + c.producto.minutosPreparacion + c.producto.vidaUtilMin >= opciones.cierre * 60) {
        const demandaHastaCierre = a.tasa * (Math.min(corte, opciones.cierre * 60) - c.minuto) / 60 +
          b.tasa * Math.max(0, opciones.cierre * 60 - corte) / 60 + c.enCola;
        while (q > 0) {
          const seVende = Math.max(0, Math.min(c.producto.tanda, demandaHastaCierre - usable - (q - c.producto.tanda)));
          if (seVende * margen >= (c.producto.tanda - seVende) * c.producto.costo) break;
          q -= c.producto.tanda;
        }
      }
      return q;
    },
  };
  return pro;
}
