// Pantalla de cocina de Claricaja. Sin framework. Guarda en localStorage hasta que exista la base.
import { leerVentasCsv } from "./nucleo/claricaja/ventas-csv.js";
import { pronosticar } from "./nucleo/claricaja/pronostico.js";
import { sugerir } from "./nucleo/claricaja/sugerencia.js";

const LOCAL = "piloto";
const PRODUCTOS = [
  { producto: "pollo", tanda: 5, colchon: 3 },
  { producto: "chaulafan", tanda: 4, colchon: 2 },
];
const CLAVE = "claricaja.registros.v1";
const NOMBRES = { pollo: "Pollo", chaulafan: "Chaulafán" };
const nombre = (p) => NOMBRES[p] ?? p;
const $ = (s) => document.querySelector(s);

let ventas = [];
const estado = Object.fromEntries(PRODUCTOS.map((c) => [c.producto, { listas: 0, enPreparacion: 0, ajuste: null, hecha: null }]));
const cierre = Object.fromEntries(PRODUCTOS.map((c) => [c.producto, { botadas: 0, minutos: 0 }]));

const registros = () => JSON.parse(localStorage.getItem(CLAVE) || "[]");
const guardar = (rs) => localStorage.setItem(CLAVE, JSON.stringify(rs));

function horaObjetivo() {
  // La próxima hora completa después de la hora elegida.
  const v = $("#ahora").value; // 2026-12-29T11:30
  const d = new Date(v + ":00Z");
  d.setUTCMinutes(0, 0, 0);
  d.setUTCHours(d.getUTCHours() + 1);
  return d.toISOString().slice(0, 13) + ":00";
}

function paso(etiqueta, valor, alCambiar, min = 0) {
  const caja = document.createElement("div");
  caja.className = "contador";
  caja.innerHTML = `<span>${etiqueta}</span><div class="paso"><button type="button" aria-label="Menos ${etiqueta}">−</button><output>${valor}</output><button type="button" aria-label="Más ${etiqueta}">+</button></div>`;
  const [menos, mas] = caja.querySelectorAll("button");
  menos.onclick = () => alCambiar(Math.max(min, valor - 1));
  mas.onclick = () => alCambiar(valor + 1);
  return caja;
}

function pintar() {
  const hora = horaObjetivo();
  const h = Number(hora.slice(11, 13));
  $("#ventana").textContent = `${String(h).padStart(2, "0")}:00 a ${String(h + 1).padStart(2, "0")}:00`;
  const cont = $("#tarjetas");
  cont.replaceChildren();
  for (const cfg of PRODUCTOS) {
    const e = estado[cfg.producto];
    const p = pronosticar(ventas, LOCAL, cfg.producto, hora);
    const s = sugerir(p, e, cfg);
    const t = document.createElement("article");
    t.className = "tarjeta" + (e.hecha ? " hecha" : "");
    t.innerHTML = `
      <div class="cabeza"><span class="producto">${nombre(cfg.producto)}</span>
        <span class="chip ${s.confianza === "baja" ? "baja" : ""}">Confianza ${s.confianza}</span></div>
      <div class="grande"><div class="num">${s.preparar === 0 ? "No prepares" : "Prepara " + s.preparar}</div>
        <p>${s.texto}</p></div>`;
    const cs = document.createElement("div");
    cs.className = "contadores";
    cs.append(
      paso("Listas", e.listas, (n) => { e.listas = n; pintar(); }),
      paso("En preparación", e.enPreparacion, (n) => { e.enPreparacion = n; pintar(); }),
    );
    t.append(cs);
    if (e.ajuste !== null) {
      t.append(paso("¿Cuántas preparas?", e.ajuste, (n) => { e.ajuste = n; pintar(); }));
    }
    const acc = document.createElement("div");
    acc.className = "acciones";
    if (e.hecha) {
      acc.innerHTML = `<p class="tenue">${e.hecha}</p>`;
    } else if (e.ajuste !== null) {
      acc.append(boton(`Preparé ${e.ajuste}`, "primario", () => decidir(cfg, p, s, "ajusto", e.ajuste)));
      acc.append(boton("Cancelar", "", () => { e.ajuste = null; pintar(); }));
    } else {
      acc.append(boton(s.preparar === 0 ? "De acuerdo" : `Preparé ${s.preparar}`, "primario", () => decidir(cfg, p, s, "acepto", s.preparar)));
      acc.append(boton("Otra cantidad", "", () => { e.ajuste = s.preparar; pintar(); }));
      acc.append(boton("No preparo", "", () => decidir(cfg, p, s, "rechazo", 0)));
    }
    t.append(acc);
    cont.append(t);
  }
  pintarCierre();
  pintarLista();
}

function boton(texto, clase, accion) {
  const b = document.createElement("button");
  b.type = "button"; b.className = "boton " + clase; b.textContent = texto; b.onclick = accion;
  return b;
}

function decidir(cfg, p, s, decision, preparadas) {
  const r = {
    tipo: "decision", registrado: new Date().toISOString(), local: LOCAL, producto: cfg.producto,
    paraHora: p.hora, esperado: p.esperado, listas: estado[cfg.producto].listas,
    enPreparacion: estado[cfg.producto].enPreparacion, sugerido: s.preparar, decision, preparadas,
  };
  const rs = registros(); rs.push(r); guardar(rs);
  const e = estado[cfg.producto];
  e.ajuste = null;
  e.hecha = decision === "rechazo" ? "No preparaste más." : `Registrado: preparaste ${preparadas}.`;
  pintar();
  avisar(`${nombre(cfg.producto)}: ${decision === "acepto" ? "sugerencia aceptada" : decision === "ajusto" ? "cantidad ajustada" : "sugerencia rechazada"}`, () => {
    guardar(registros().filter((x) => x.registrado !== r.registrado));
    e.hecha = null; pintar();
  });
}

function pintarCierre() {
  const cont = $("#cierres");
  cont.replaceChildren();
  for (const cfg of PRODUCTOS) {
    const c = cierre[cfg.producto];
    const t = document.createElement("article");
    t.className = "tarjeta";
    t.innerHTML = `<span class="producto">${nombre(cfg.producto)}</span>`;
    const cs = document.createElement("div");
    cs.className = "contadores";
    cs.append(
      paso("Porciones botadas", c.botadas, (n) => { c.botadas = n; pintarCierre(); }),
      paso("Minutos sin producto", c.minutos, (n) => { c.minutos = n; pintarCierre(); }),
    );
    t.append(cs);
    cont.append(t);
  }
}

function pintarLista() {
  const ol = $("#lista");
  ol.replaceChildren();
  for (const r of registros().slice().reverse()) {
    const li = document.createElement("li");
    const cuando = r.registrado.slice(11, 16);
    li.innerHTML = r.tipo === "decision"
      ? `<span><b>${nombre(r.producto)}</b> · ${r.decision} · sugerido ${r.sugerido}, preparadas ${r.preparadas}</span><span class="tenue">${cuando}</span>`
      : `<span><b>${nombre(r.producto)}</b> · cierre · botadas ${r.botadas}, ${r.minutosSinProducto} min sin producto${r.conSistema ? "" : " · sin sistema"}</span><span class="tenue">${cuando}</span>`;
    ol.append(li);
  }
  if (!ol.children.length) ol.innerHTML = `<li class="tenue">Todavía no hay registros.</li>`;
}

$("#cerrar").onclick = () => {
  const rs = registros();
  const fecha = $("#ahora").value.slice(0, 10);
  for (const cfg of PRODUCTOS) {
    const preparadas = rs.filter((r) => r.tipo === "decision" && r.producto === cfg.producto && r.paraHora.startsWith(fecha))
      .reduce((a, r) => a + r.preparadas, 0);
    rs.push({ tipo: "cierre", registrado: new Date().toISOString(), local: LOCAL, fecha, turno: "almuerzo",
      producto: cfg.producto, conSistema: $("#conSistema").checked, preparadas,
      botadas: cierre[cfg.producto].botadas, minutosSinProducto: cierre[cfg.producto].minutos });
    cierre[cfg.producto] = { botadas: 0, minutos: 0 };
  }
  guardar(rs); pintar(); avisar("Turno cerrado");
};

$("#descargar").onclick = () => {
  const rs = registros();
  if (!rs.length) return avisar("No hay registros todavía");
  const cols = [...new Set(rs.flatMap((r) => Object.keys(r)))];
  const csv = [cols.join(","), ...rs.map((r) => cols.map((c) => r[c] ?? "").join(","))].join("\n");
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
  a.download = `claricaja-registros-${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
};

let temporizador;
function avisar(texto, deshacer) {
  const t = $("#aviso");
  t.replaceChildren(Object.assign(document.createElement("span"), { textContent: texto }));
  if (deshacer) t.append(boton("Deshacer", "", () => { deshacer(); t.classList.remove("ver"); }));
  t.classList.add("ver");
  clearTimeout(temporizador);
  temporizador = setTimeout(() => t.classList.remove("ver"), 6000);
}

$("#ahora").onchange = () => { for (const e of Object.values(estado)) { e.hecha = null; e.ajuste = null; } pintar(); };

// Demo: los datos sintéticos cubren hasta el 3 ene 2027; arranca un martes a las 11:30.
$("#ahora").value = "2026-12-29T11:30";
ventas = leerVentasCsv(await (await fetch("datos/ventas-sinteticas.csv")).text());
estado.pollo.listas = 12; estado.pollo.enPreparacion = 8;
pintar();
