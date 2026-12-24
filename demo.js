// Un día en la cocina: Claricaja contra la costumbre, con los mismos clientes.
// Todo sale del único motor: el laboratorio (nucleo/laboratorio, generado desde src/), en modo sencillo.
// Datos SINTÉTICOS.
import { LOCAL_SENCILLO, generarMundo, promedioPorHora } from "./nucleo/laboratorio/mundo.js";
import { estadoInicial, copiarEstado, simularDia } from "./nucleo/laboratorio/local.js";
import { costumbre } from "./nucleo/gerentes/costumbre.js";
import { claricajaPro, Z_PRO } from "./nucleo/claricaja/politicas.js";

const $ = (s) => document.querySelector(s);
const S = { ...LOCAL_SENCILLO, hasta: "2026-12-31" };
const NOMBRES = { pollo: "Pollo", chaulafan: "Chaulafán" };
const DIAS_SEMANA = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const dinero = (x) => (x < 0 ? "−$" : "$") + Math.abs(x).toLocaleString("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const reloj = (min) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
const fechaTxt = (f) => { const d = new Date(f + "T00:00:00Z"); return `${DIAS_SEMANA[d.getUTCDay()]} ${d.getUTCDate()} ${MESES[d.getUTCMonth()]}`; };

// 1. Un año de clientes (siempre el mismo: semilla fija).
const demanda = generarMundo(S);
const promedio = promedioPorHora(demanda);
const dow = (f) => new Date(f + "T00:00:00Z").getUTCDay();
const elegir = (cond) => demanda.dias.find((d) => d.fecha >= "2026-03-01" && cond(d));
const DIAS = [
  { id: "normal", txt: "Martes normal", d: elegir((d) => dow(d.fecha) === 2 && d.motivo === "" && Math.abs(d.factor / 0.92 - 1) < 0.03) },
  { id: "quincena", txt: "Sábado de quincena", d: elegir((d) => dow(d.fecha) === 6 && d.motivo === "quincena") },
  { id: "feriado", txt: "Feriado", d: elegir((d) => d.motivo === "feriado") },
  { id: "evento", txt: "Día con evento sorpresa", d: elegir((d) => d.motivo.includes("raro alto") && d.aviso === 1) },
].filter((x) => x.d);
const COSTUMBRES = [
  { id: "justa", txt: "Justo", extra: 0, explica: "Un nivel fijo por hora, el mismo todos los días, sacado del promedio. Un administrador con experiencia que cocina ajustado." },
  { id: "colchon", txt: "Con colchón", extra: 1, explica: "El mismo nivel fijo, más una tanda extra por si acaso. El que prefiere botar a quedarse sin producto." },
];
const VELOCIDADES = [{ txt: "Lento", ms: 450 }, { txt: "Normal", ms: 200 }, { txt: "Rápido", ms: 70 }];

let dia = DIAS.find((x) => x.id === "quincena") ?? DIAS[0], cost = COSTUMBRES[0], vel = VELOCIDADES[1];
let trazas = null; // { c: {producto: pasos[]}, k: {...} }
let i = 0, timer = null;

// 2. Corre el año hasta el día elegido y graba ese día, paso a paso.
let historia = null; // estado al terminar la historia común (se calcula una vez)
function correr() {
  const idx = demanda.dias.findIndex((d) => d.fecha === dia.d.fecha);
  if (!historia) {
    historia = estadoInicial(demanda);
    const rama = { nombre: "historia", habitual: costumbre(promedio, S.apertura, 1) };
    while (demanda.dias[historia.dia].fecha < S.pruebaDesde) simularDia(historia, demanda, rama);
  }
  const grabar = (gerente) => {
    const e = copiarEstado(historia);
    const rama = { nombre: gerente.nombre, habitual: gerente };
    while (e.dia < idx) simularDia(e, demanda, rama);
    const traza = new Map(S.platos.map((p) => [p.plato, []]));
    simularDia(e, demanda, rama, { traza });
    return Object.fromEntries(traza);
  };
  trazas = {
    c: grabar(claricajaPro({ usarAviso: false, apertura: S.apertura, cierre: S.cierre, z: Z_PRO })),
    k: grabar(costumbre(promedio, S.apertura, cost.extra)),
  };
  i = 0;
  pintar();
}

// 3. Pantalla.
function chips(cont, opciones, actual, alElegir) {
  cont.replaceChildren(...opciones.map((o) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.textContent = o.txt; b.setAttribute("role", "radio");
    b.setAttribute("aria-checked", String(o === actual));
    b.onclick = () => alElegir(o);
    return b;
  }));
}
function pintarControles() {
  $("#dias").replaceChildren(...DIAS.map((o) => {
    const b = document.createElement("button");
    b.type = "button"; b.className = "chip"; b.setAttribute("role", "radio");
    b.textContent = `${o.txt} · ${fechaTxt(o.d.fecha)}`;
    b.setAttribute("aria-checked", String(o === dia));
    b.onclick = () => { dia = o; parar(); pintarControles(); correr(); };
    return b;
  }));
  chips($("#costumbres"), COSTUMBRES, cost, (o) => { cost = o; parar(); pintarControles(); correr(); });
  chips($("#velocidades"), VELOCIDADES, vel, (o) => { vel = o; pintarControles(); if (timer) { parar(); jugar(); } });
  $("#titulo-k").textContent = cost.id === "justa" ? "Costumbre: cocina justo" : "Costumbre: con colchón";
  $("#explica-k").textContent = cost.explica + " Cuando el día viene distinto, se queda corta o sobra.";
}

function unidades(n, clase, tope = 36) {
  const out = [];
  for (let k = 0; k < Math.min(n, tope); k++) out.push(`<span class="u ${clase}"></span>`);
  if (n > tope) out.push(`<span class="u mas">+${n - tope}</span>`);
  return out.join("");
}

function tarjeta(lado, producto, pasos) {
  const p = S.platos.find((x) => x.plato === producto);
  const ahora = pasos[i];
  let j = i;
  while (j > 0 && !pasos[j].revision) j--;
  const rev = pasos[j];
  const listo = rev.minuto + p.minutosPreparacion + 15;
  let grande, porque;
  if (lado === "c") {
    grande = rev.cocinar > 0 ? `Prepara ${rev.cocinar}` : "No prepares";
    const esp = rev.revision?.esperado;
    porque = esp === undefined ? "Juntando historia." :
      `Vienen unos ${Math.round(esp)} hasta las ${reloj(Math.min(listo, S.cierre * 60))}. Hay ${rev.revision.disponibles}` +
      (rev.revision.porVencer ? `, ${rev.revision.porVencer} por vencer.` : ".") +
      (rev.cocinar === p.tanda && esp + 0.5 < rev.cocinar - rev.revision.disponibles ? " La tanda mínima es " + p.tanda + "." : "");
  } else {
    grande = rev.cocinar > 0 ? `Prepara ${rev.cocinar}` : "No prepara";
    porque = `Nivel fijo de las ${reloj(Math.floor(rev.minuto / 60) * 60)}. Hay ${rev.revision?.disponibles ?? 0}.`;
  }
  return `<div class="prod">
    <div class="prod-cab"><span class="prod-nombre">${NOMBRES[producto]}</span><span class="costo">a las ${reloj(rev.minuto)}</span></div>
    <div class="grande">${grande}</div>
    <p class="porque">${porque}</p>
    <div class="linea" aria-label="${ahora.listas} listas, ${ahora.enPreparacion} en preparación, ${ahora.enCola} clientes esperando">
      ${unidades(ahora.listas, "lista")}${unidades(ahora.enPreparacion, "prep", 16)}${ahora.enCola ? " " + unidades(ahora.enCola, "cola", 12) : ""}
    </div>
    <div class="cuentas">
      <span>Vendidas<b>${ahora.vendidas}</b></span>
      <span class="${ahora.botadas ? "mal" : ""}">Botadas<b>${ahora.botadas}</b></span>
      <span class="${ahora.perdidas ? "mal" : ""}">Se fueron<b>${ahora.perdidas}</b></span>
    </div>
  </div>`;
}

const LEYENDA = `<div class="leyenda"><span><i class="u lista"></i>lista</span><span><i class="u prep"></i>cocinándose</span><span><i class="u cola"></i>cliente esperando</span></div>`;

function costoLado(lado) {
  return Object.values(trazas[lado]).reduce((a, pasos) => a + pasos[i].costo, 0);
}

function pintar() {
  if (!trazas) return;
  const pasos0 = trazas.c[S.platos[0].plato];
  const min = pasos0[i].minuto;
  $("#hora").textContent = reloj(min + 5);
  $("#fase").textContent = i === pasos0.length - 1 ? "Cierre: se bota lo que sobró" :
    min < 690 ? "Mañana" : min < 900 ? "Almuerzo" : min < 1080 ? "Tarde" : "Noche";
  $("#barra").value = String(i);
  $("#barra").max = String(pasos0.length - 1);
  for (const lado of ["c", "k"]) {
    $(`#productos-${lado}`).innerHTML = Object.entries(trazas[lado]).map(([prod, pasos]) => tarjeta(lado, prod, pasos)).join("") + LEYENDA;
    $(`#costo-${lado}`).innerHTML = `errores hoy <b>${dinero(costoLado(lado))}</b>`;
  }
  // Lo que dijo Claricaja.
  const dichos = [];
  for (const [prod, pasos] of Object.entries(trazas.c)) {
    for (let k = 0; k <= i; k++) if (pasos[k].cocinar > 0) dichos.push({ m: pasos[k].minuto, t: `${NOMBRES[prod]}: prepara ${pasos[k].cocinar}` });
  }
  dichos.sort((a, b) => b.m - a.m);
  $("#feed").innerHTML = dichos.slice(0, 6).map((x) => `<li><time>${reloj(x.m)}</time><span>${x.t}</span></li>`).join("");

  const ahorro = costoLado("k") - costoLado("c");
  $("#ahorro").textContent = dinero(Math.abs(ahorro));
  $("#ahorro-etq").textContent = ahorro >= 0 ? "Claricaja ahorra hoy" : "Hoy la costumbre va ganando por";
  const fin = i === pasos0.length - 1;
  const suma = (lado, campo) => Object.values(trazas[lado]).reduce((a, p) => a + p[i][campo], 0);
  $("#ahorro-nota").textContent = fin
    ? `Al cierre: Claricaja botó ${suma("c", "botadas")} porciones y se le fueron ${suma("c", "perdidas")} clientes. La costumbre botó ${suma("k", "botadas")} y se le fueron ${suma("k", "perdidas")}. Cada porción botada cuesta su costo; cada cliente que se va, el margen de la venta.`
    : "Mismos clientes, a la misma hora, en las dos cocinas. Lo que cambia es cuánto se cocina.";
  if (fin) $("#ahorro-nota").textContent += ahorro >= 0
    ? ""
    : " En un día común la costumbre está hecha justo para el promedio y empata. Claricaja gana en los días que se salen del promedio: prueba la quincena, el feriado o el evento.";
}

function jugar() {
  if (i >= trazas.c[S.platos[0].plato].length - 1) i = 0;
  $("#play").textContent = "❚❚"; $("#play").setAttribute("aria-label", "Pausar");
  timer = setInterval(() => {
    const ultimo = trazas.c[S.platos[0].plato].length - 1;
    if (i >= ultimo) return parar();
    i++; pintar();
  }, vel.ms);
}
function parar() {
  clearInterval(timer); timer = null;
  $("#play").textContent = "▶"; $("#play").setAttribute("aria-label", "Reproducir");
}
$("#play").onclick = () => (timer ? parar() : jugar());
$("#barra").oninput = (e) => { parar(); i = Number(e.target.value); pintar(); };

const url = new URLSearchParams(location.search);
dia = DIAS.find((x) => x.id === url.get("dia")) ?? dia;
cost = COSTUMBRES.find((x) => x.id === url.get("costumbre")) ?? cost;
pintarControles();
correr();
if (url.has("fin")) { i = trazas.c[S.platos[0].plato].length - 1; pintar(); }
