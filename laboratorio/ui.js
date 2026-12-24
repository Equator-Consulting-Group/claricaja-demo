// Pantalla del laboratorio. Parte de la de Tomás (0.2): mismas funciones (configurar, iniciar, pausar, avanzar,
// ir al cierre, operación diaria, caja, auditoría, exportar, guardar y abrir sesiones), rediseñada y conectada
// al motor único (src/laboratorio) por src/pantalla/lab.ts. Datos SINTÉTICOS.
import * as Lab from "../nucleo/pantalla/lab.js";

const $ = (id) => document.getElementById(id);
const fields = [...document.querySelectorAll("#setup select, .campos select, .campos input")];
const fmt = new Intl.NumberFormat("es-EC", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const fmt0 = new Intl.NumberFormat("es-EC");
const money = (v) => (v == null ? "—" : (v < 0 ? "−$" : "$") + fmt.format(Math.abs(v) / 100));
const num = (v) => (v < 0 ? "−" : "") + fmt0.format(Math.abs(v));
const pct = (v) => (v == null ? "—" : fmt.format(v) + " %");
const pp = (v) => (v < 0 ? "−" : v > 0 ? "+" : "") + fmt.format(Math.abs(v)) + " pp";
const signed = (x, f = money) => (x > 0 ? "+" : "") + f(x);
const tone = (x, dir = 1) => (x * dir < 0 ? "mal" : x * dir > 0 ? "bien" : "");
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const fecha = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("es-EC", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const fechaCorta = (iso) => new Date(iso + "T12:00:00Z").toLocaleDateString("es-EC", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const table = (head, rows, opt = {}) =>
  '<div class="tabla"><table><thead><tr>' + head.map((t) => "<th>" + t + "</th>").join("") + "</tr></thead><tbody>" +
  rows.map((r) => (r.sub ? '<tr class="sub"><td colspan="' + head.length + '">' + r.sub + "</td></tr>" : "<tr" + (r.total ? ' class="total"' : "") + ">" + (r.cells ?? r).map((t) => "<td>" + t + "</td>").join("") + "</tr>")).join("") +
  "</tbody></table></div>" + (opt.after ?? "");
const bloque = (title, body, attrs = ' class="bloque"') => "<section" + attrs + "><h2>" + title + "</h2>" + body + "</section>";

let lab = null, running = false, timer, tab = 0, which = "B", chosen = -1, items = [], skus = [];
const textOption = (id) => $(id).selectedOptions[0].text;

const PISTAS = {
  mean: "B propone cada mañana la media de lo vendido el mismo día de la semana en las últimas seis semanas, más 14 %. Si falta el cierre de ayer, se abstiene y queda el plan del gerente.",
  same: "Prueba de control: B no propone nada. Con costo cero, A y B deben coincidir al centavo.",
  scale: "B propone el plan del gerente subido o bajado en el porcentaje elegido.",
  pro: "B es Claricaja Pro: pronostica corrigiendo los faltantes y aprende el calendario. En el local por tandas también decide cuánto cocinar durante el día.",
};
function settings() {
  $("change").disabled = !!lab || $("policy").value !== "scale";
  $("accept").disabled = !!lab || $("policy").value === "same";
  $("hint").textContent = PISTAS[$("policy").value] + " La semilla repite exactamente los mismos clientes y eventos.";
}
$("policy").onchange = settings;
$("model").onchange = settings;

function init() {
  if (lab) return;
  if (!fields.every((i) => i.disabled || i.reportValidity())) throw Error("Revisa los valores marcados.");
  const c = Object.fromEntries(fields.map((i) => [i.id, i.id === "fee" ? Math.round(100 * Number(i.value)) : ["seed", "change", "accept", "days"].includes(i.id) ? Number(i.value) : i.value]));
  lab = Lab.create(c);
  const nombre = (s) => s[0].toUpperCase() + s.slice(1);
  items = lab.local.platos.map((p) => nombre(p.plato));
  skus = lab.local.insumos.map((x) => nombre(x.insumo));
  fields.forEach((i) => (i.disabled = true));
}

// ---------- Pantalla ----------
function draw() {
  const n = lab?.index || 0, total = lab?.end || 365 + Number($("days").value), hist = lab?.historiaDias ?? 365, done = n === total;
  const fase = n < hist ? "Año 1, historia" : "Año 2, A y B";
  $("status").textContent = (done ? "Terminado" : running ? "Corriendo" : n ? "En pausa" : "Listo para empezar") + (n ? ". " + fase : "");
  $("clock").textContent = n ? fechaCorta(lab.date(n - 1)) + ", día " + num(n) + " de " + num(total) : num(total) + " días por simular";
  const [h, p] = document.querySelectorAll(".tramo .relleno");
  h.style.width = Math.min(100, (n * 100) / hist) + "%";
  p.style.width = Math.max(0, Math.min(100, ((n - hist) * 100) / (total - hist))) + "%";
  $("linea").setAttribute("aria-valuenow", String(Math.floor((n * 100) / total)));
  $("run").textContent = running ? "Pausar" : n ? "Seguir" : "Iniciar";
  $("run").disabled = done;
  $("step").disabled = running || done;
  $("finish").disabled = running || done;
  $("save").disabled = !n;
  if (tab === 4) { comoFunciona(); return; }
  if (!n) { $("content").innerHTML = vacio(); return; }
  const { H, A, B } = lab.rows, paired = A.length > 0;
  const a = Lab.totals(paired ? A : H), b = paired ? Lab.totals(B) : null;
  if (tab === 0) summary(a, b, H, A, B);
  if (tab === 1) daily();
  if (tab === 2) finance(a, b, paired ? A : H, B);
  if (tab === 3) audit();
}

function comoFunciona() {
  const tandas = $("model").value === "0.3";
  const paso = (t, x) => "<li><b>" + t + "</b> " + x + "</li>";
  $("content").innerHTML =
    bloque("Cómo transcurre un día", '<ol class="pasos">' +
      paso("Antes de abrir.", "Se cobran las tarjetas de hace dos días y se paga a la planta lo recibido hace siete. Se bota lo que venció en bodega y llega el pedido de ayer; a veces tarde o incompleto.") +
      paso("08:30, el plan.", "El gerente decide cuántos platos de cada uno preparar. Mezcla lo vendido el mismo día de las últimas semanas con su plan de siempre y le suma un 10 %. Si hay un sistema B, este propone su plan y el gerente lo acepta o lo rechaza.") +
      paso("La cocina.", tandas ? "Prepara la base del día (proteína y vegetales) y durante el servicio cocina por tandas cada 15 minutos. Un plato listo dura una hora en la línea; después se bota." : "Prepara todo el plan de una vez, rotando entre platos, hasta donde alcancen los insumos y el personal (65 platos por persona). Lo preparado espera hasta el cierre.") +
      paso("El servicio.", tandas ? "De 10:00 a 22:00 llegan clientes cada 5 minutos. Si su plato no está, esperan hasta 10 minutos o se llevan otro. Cada persona en turno atiende hasta 5 clientes cada 15 minutos." : "De 10:00 a 21:00, en intervalos de 15 minutos. Primero se mira si hay plato y luego si hay quien atienda (4 ventas por persona). Un pedido perdido tiene una sola causa.") +
      paso("El cierre.", "Se bota lo que sobró, se paga al personal y los fijos, y se hace el pedido a la planta para mañana: 148 % de lo necesario, menos lo que hay y lo que viene en camino.") + "</ol>") +
    bloque("Quién ve qué", "<p class=\"explica\">Hay tres registros separados. <b>El restaurante</b> guarda lo que pasó de verdad, incluidos los clientes que se fueron. <b>El gerente</b> (y el sistema B) solo ve lo que ya llegó a sus registros: los cierres de caja anteriores, a veces tarde o nunca si la caja falla, nunca la demanda real. <b>El evaluador</b> reconstruye el resultado con todo. Por eso un plato agotado engaña: la caja registra lo vendido, no lo que la gente quería.</p>") +
    bloque("Qué tiene que cuadrar cada día", '<ul class="pasos">' +
      "<li>Inventario: lo que había, menos lo vencido, más lo que entró, menos lo que se usó, es lo que queda. Nunca negativo.</li>" +
      "<li>Costo: lo que valía la bodega más lo recibido es igual a lo que queda más el costo de lo vendido más la merma.</li>" +
      "<li>Patrimonio: caja más por cobrar más inventario menos por pagar es igual al capital inicial más la utilidad acumulada.</li>" +
      "<li>Pedidos: solicitudes igual a vendidos más perdidos.</li></ul>" +
      '<p class="nota">Si algo no cuadra, la simulación se detiene y dice el día.</p>') +
    bloque("Cómo se compara", "<p class=\"explica\">El primer año crea la historia con el gerente de siempre. Al cerrarlo se copian bodega, cuentas, pedidos y registros, y el local se parte en A y B. Los dos reciben los mismos clientes, las mismas ausencias, las mismas entregas y las mismas fallas de caja. Lo único que cambia es la decisión. Una victoria corta puede desaparecer: mira el año completo y prueba otras semillas antes de concluir.</p>" +
      '<p class="nota">Prueba de neutralidad: B igual al gerente de siempre y costo cero tiene que dar exactamente lo mismo. Con un costo de $2,50 diarios durante 4 semanas, B tiene que terminar exactamente $70 abajo.</p>');
}

function vacio() {
  return '<section class="vacio"><h2>Elige el experimento y empieza.</h2>' +
    "<p>El primer año el local opera con su gerente de siempre y junta historia. Al cerrar ese año se copian la bodega, las cuentas, los pedidos y los registros, y el local se parte en dos: A sigue igual y B recibe la regla elegida. Los dos atienden a los mismos clientes.</p>" +
    "<ol><li><b>Iniciar</b> lo deja correr; <b>Ir al cierre</b> calcula todo de una vez.</li><li>Para comprobar que el laboratorio es neutral, elige que B sea el mismo gerente que A, con costo cero: todo debe dar igual.</li><li>Después prueba un ajuste de −20 % y mira qué pasa con los pedidos perdidos.</li></ol></section>";
}

// Los gráficos se dibujan al ancho real de la pantalla para que el texto no se achique en el celular.
const ancho = () => Math.round(Math.min(1000, Math.max(440, $("content").clientWidth || 1000)));

// Curva acumulada con hover. data[0] = 0; fechas[i] corresponde a data[i + 1].
function chart(data, fechas, etiqueta) {
  const W = ancho(), Hh = 280, L = 70, R = 12, T = 14, Bm = 34;
  const lo = Math.min(...data, 0), hi = Math.max(...data, 0), span = hi - lo || 1;
  const y = (v) => T + (Hh - T - Bm) * (1 - (v - lo) / span);
  const x = (i) => L + ((W - L - R) * i) / Math.max(1, data.length - 1);
  const pts = data.map((v, i) => x(i).toFixed(1) + "," + y(v).toFixed(1)).join(" ");
  const area = "M" + x(0) + "," + y(0) + " L" + pts.replaceAll(" ", " L") + " L" + x(data.length - 1) + "," + y(0) + " Z";
  const paso = (() => { const s = span / 100 / 3, m = Math.pow(10, Math.floor(Math.log10(s || 1))); return ([1, 2, 2.5, 5, 10].find((k) => k * m >= s) || 10) * m * 100; })();
  let ticks = "";
  for (let v = Math.ceil(lo / paso) * paso; v <= hi + 1e-6; v += paso) {
    ticks += '<line x1="' + L + '" x2="' + (W - R) + '" y1="' + y(v) + '" y2="' + y(v) + '" stroke="' + (Math.abs(v) < 1e-6 ? "#9fb2aa" : "#e6ece8") + '"/>' +
      '<text x="' + (L - 10) + '" y="' + (y(v) + 4) + '" text-anchor="end">' + (v < 0 ? "−" : "") + "$" + fmt0.format(Math.abs(Math.round(v / 100))) + "</text>";
  }
  let meses = "", ultimo = "";
  fechas.forEach((f, i) => {
    const mes = f.slice(0, 7);
    if (mes !== ultimo) {
      ultimo = mes;
      const t = new Date(f + "T12:00:00Z").toLocaleDateString("es-EC", { month: "short", timeZone: "UTC" }).replace(".", "");
      meses += '<line x1="' + x(i + 1) + '" x2="' + x(i + 1) + '" y1="' + (Hh - Bm) + '" y2="' + (Hh - Bm + 5) + '" stroke="#c1d3c8"/><text x="' + x(i + 1) + '" y="' + (Hh - 10) + '" text-anchor="middle">' + t + "</text>";
    }
  });
  const fin = data.at(-1), color = fin < 0 ? "#a3402c" : "#166959";
  return '<div class="grafico curva" data-etiqueta="' + esc(etiqueta) + '"><svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="' + esc(etiqueta) + '">' +
    '<defs><clipPath id="sobre"><rect x="0" y="0" width="' + W + '" height="' + y(0) + '"/></clipPath><clipPath id="bajo"><rect x="0" y="' + y(0) + '" width="' + W + '" height="' + Hh + '"/></clipPath></defs>' +
    ticks + meses +
    '<path d="' + area + '" fill="#e4efe9" clip-path="url(#sobre)"/><path d="' + area + '" fill="#f7e6e1" clip-path="url(#bajo)"/>' +
    '<polyline fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" points="' + pts + '"/>' +
    '<circle cx="' + x(data.length - 1) + '" cy="' + y(fin) + '" r="3.5" fill="' + color + '"/>' +
    '<line class="guia" y1="' + T + '" y2="' + (Hh - Bm) + '" stroke="#13302a" stroke-width="1" opacity="0"/><circle class="punto" r="4.5" fill="' + color + '" stroke="#fff" stroke-width="2" opacity="0"/>' +
    '<rect class="caza" x="' + L + '" y="0" width="' + (W - L - R) + '" height="' + (Hh - Bm) + '" fill="transparent"/></svg></div>';
}
function activarGrafico(data, fechas) {
  const g = document.querySelector(".grafico.curva");
  if (!g) return;
  const svg = g.querySelector("svg"), caza = g.querySelector(".caza"), guia = g.querySelector(".guia"), punto = g.querySelector(".punto"), globo = $("globo");
  const W = svg.viewBox.baseVal.width, L = 70, R = 12, T = 14, Hh = 280, Bm = 34;
  const lo = Math.min(...data, 0), hi = Math.max(...data, 0), span = hi - lo || 1;
  const y = (v) => T + (Hh - T - Bm) * (1 - (v - lo) / span);
  caza.onpointermove = (ev) => {
    const r = svg.getBoundingClientRect(), sx = ((ev.clientX - r.left) / r.width) * W;
    const i = Math.max(1, Math.min(data.length - 1, Math.round(((sx - L) / (W - L - R)) * (data.length - 1))));
    const px = L + ((W - L - R) * i) / (data.length - 1), py = y(data[i]);
    guia.setAttribute("x1", px); guia.setAttribute("x2", px); guia.setAttribute("opacity", "0.25");
    punto.setAttribute("cx", px); punto.setAttribute("cy", py); punto.setAttribute("opacity", "1");
    globo.hidden = false;
    globo.innerHTML = esc(fechaCorta(fechas[i - 1])) + ": <b>" + signed(data[i]) + "</b>";
    globo.style.left = r.left + (px / W) * r.width + "px";
    globo.style.top = r.top + (py / Hh) * r.height + "px";
  };
  caza.onpointerleave = () => { globo.hidden = true; guia.setAttribute("opacity", "0"); punto.setAttribute("opacity", "0"); };
}

function summary(a, b, H, A, B) {
  const v = b ? B : H;
  const s = [0];
  v.forEach((r, i) => s.push(s.at(-1) + r.profit - (b ? A[i].profit : 0)));
  const fechas = v.map((r) => r.date);
  let cabeza, cifras;
  if (b) {
    const delta = b.profit - a.profit;
    const dias = B.length;
    cabeza = delta === 0
      ? '<p class="veredicto">A y B terminaron con la misma utilidad en ' + num(dias) + " días.</p>"
      : '<p class="veredicto">B dejó ' + money(Math.abs(delta)) + (delta > 0 ? " más" : " menos") + " de utilidad que A en " + num(dias) + " días.</p>";
    const perd = b.lost - a.lost, merma = b.waste - a.waste;
    cabeza += '<p class="bajada">' + (perd > 0 ? "Dejó " + num(perd) + " pedidos más sin servir" : perd < 0 ? "Atendió " + num(-perd) + " pedidos más" : "Atendió los mismos pedidos") +
      (merma ? " y la merma " + (merma > 0 ? "subió " : "bajó ") + money(Math.abs(merma)) : " con la misma merma") + ". Aceptó " + num(b.accepted) + " propuestas y el plan cambió " + num(b.changed) + " veces.</p>";
    cifras = [["Utilidad", signed(delta), "después del costo de B", tone(delta)], ["Merma", signed(merma), "insumos y platos", tone(merma, -1)],
      ["Servicio", pp(b.service - a.service), "pedidos atendidos", tone(b.service - a.service)], ["Pedidos perdidos", signed(perd, num), "solo los ve el evaluador", tone(perd, -1)]];
  } else {
    cabeza = '<p class="veredicto">El año de historia lleva ' + money(a.profit) + " de utilidad.</p>" +
      '<p class="bajada">Al completar el año se copian la bodega, los pedidos, los registros y las cuentas, y la comparación empieza al día siguiente.</p>';
    cifras = [["Ventas", money(a.sales), "acumuladas", ""], ["Utilidad", money(a.profit), "acumulada", ""], ["Merma", money(a.waste), "costo total", ""], ["Servicio", pct(a.service), "pedidos atendidos", ""]];
  }
  const tiras = '<div class="cifras">' + cifras.map(([t, val, sub, c]) => '<div class="cifra"><small>' + t + (b ? ", B − A" : "") + '</small><b class="' + c + '">' + val + "</b><span>" + sub + "</span></div>").join("") + "</div>";
  const r = v.at(-1);
  const cierre = table([b ? "Último día de B" : "Último día", fechaCorta(r.date)], [
    ["Plan de producción", num(Lab.sum(r.target))], ["Preparados", num(Lab.sum(r.made))], ["Vendidos", num(r.served)], ["Sobrantes", num(r.unsold)],
    ["Pedidos perdidos", num(r.lost)], ["Utilidad del día", money(r.profit)],
  ], { after: '<p class="nota">' + decisionTexto(r) + ". " + r.attendance + " personas en turno." + (r.anomaly ? " " + r.anomaly + "." : "") + "</p>" });
  const comparacion = b
    ? table(["Año 2", "A, gerente", "B, prueba", "B − A"], [["Ventas", "sales"], ["Costo vendido", "cogs"], ["Merma", "waste"], ["Costo de B", "extra"], ["Utilidad operativa", "profit", money, true], ["Pedidos servidos", "served", num], ["Servicio", "service", pct], ["Pedidos perdidos", "lost", num]]
        .map(([name, key, f = money, total]) => ({ total, cells: [name, f(a[key]), f(b[key]), key === "service" ? pp(b[key] - a[key]) : signed(b[key] - a[key], f)] })),
      { after: '<p class="nota">A y B recibieron ' + num(b.requests) + " solicitudes cada uno, a la misma hora.</p>" })
    : table(["Año 1", "Total"], [["Pedidos servidos", num(a.served)], ["Pedidos perdidos", num(a.lost)], ["Días con problemas de caja", num(a.errors)]]);
  let porque = "";
  if (b) {
    const e = explicarPeriodo(a, b, A, B);
    porque = bloque("Por qué", (e.partes.length ? '<p class="ecuacion">' + e.ecuacion + "</p>" + puenteSvg(e.partes, e.delta) : "") +
      '<p class="explica">' + (e.mecanismo || "A y B decidieron lo mismo todos los días.") + "</p>" + (e.ojo ? '<p class="nota">' + e.ojo + "</p>" : ""));
  }
  $("content").innerHTML = '<section class="bloque">' + cabeza + tiras + "</section>" + porque +
    bloque(b ? "Diferencia acumulada de utilidad, B − A" : "Utilidad acumulada del historial", chart(s, fechas, b ? "Diferencia acumulada de utilidad de B frente a A, en dólares" : "Utilidad acumulada, en dólares")) +
    '<div class="dos">' + bloque(b ? "Comparación del año" : "Historial", comparacion) + bloque("Cierre", cierre) + "</div>";
  activarGrafico(s, fechas);
}

// ---------- Explicaciones (encargo de Tomás: si B gana o pierde, que se vea el mecanismo) ----------
const lista = (xs) => (xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs.at(-1));
const plural = (n, uno, varios) => num(n) + " " + (Math.abs(n) === 1 ? uno : varios);

/** Un día de B frente al mismo día de A, plato por plato y dólar por dólar (como la pág. 3 del encargo). */
function explicarDia(a, b) {
  const t = [];
  const dm = Lab.sum(b.made) - Lab.sum(a.made);
  t.push(dm === 0 ? "A y B prepararon la misma cantidad." : "B preparó " + plural(Math.abs(dm), "plato", "platos") + (dm > 0 ? " más" : " menos") + " que A.");
  const mas = [], menos = [];
  items.forEach((it, j) => { const d = b.sold[j] - a.sold[j]; if (d > 0) mas.push(num(d) + " de " + it.toLowerCase()); if (d < 0) menos.push(num(-d) + " de " + it.toLowerCase()); });
  if (mas.length) t.push("Vendió " + lista(mas) + " más.");
  if (menos.length) t.push("Vendió " + lista(menos) + " menos.");
  const sobraMas = [], sobraMenos = [];
  items.forEach((it, j) => { const d = (b.made[j] - b.sold[j]) - (a.made[j] - a.sold[j]); if (d > 0) sobraMas.push(num(d) + " de " + it.toLowerCase()); if (d < 0) sobraMenos.push(num(-d) + " de " + it.toLowerCase()); });
  if (sobraMas.length) t.push("Le sobraron " + lista(sobraMas) + " más, que terminaron en la merma.");
  if (sobraMenos.length) t.push("Le sobraron " + lista(sobraMenos) + " menos.");
  t.push(b.requests === a.requests ? "Las dos ramas recibieron las mismas " + num(a.requests) + " solicitudes." : "");
  const dv = b.sales - a.sales;
  if (dv) t.push("Las ventas " + (dv > 0 ? "subieron " : "bajaron ") + money(Math.abs(dv)) + ".");
  t.push("La utilidad del día pasó de " + money(a.profit) + " a " + money(b.profit) + " y la merma de " + money(a.waste) + " a " + money(b.waste) + ".");
  const du = b.profit - a.profit, dw = b.waste - a.waste;
  if (du > 0 && dw > 0) t.push("B ganó aunque botó más: un tablero que solo premiara bajar la merma habría juzgado mal este día.");
  if (du < 0 && dw < 0) t.push("B botó menos pero ganó menos: bajar la merma no siempre es ganar.");
  return t.filter(Boolean).join(" ");
}

/** De dónde sale la diferencia del período (pág. 4 del encargo): el puente de utilidad y el mecanismo. */
function explicarPeriodo(a, b, A, B) {
  const partes = [
    ["Ventas", b.sales - a.sales],
    ["Costo de lo vendido", -(b.cogs - a.cogs)],
    ["Merma", -(b.waste - a.waste)],
    ["Comisiones", -(b.fee - a.fee)],
    ["Personal y fijos", -(b.labor - a.labor + b.fixed - a.fixed)],
    ["Costo de B", -(b.extra - a.extra)],
  ].filter(([, v]) => v !== 0);
  const delta = b.profit - a.profit;
  const ecuacion = partes.map(([, v], i) => (i ? (v < 0 ? " − " : " + ") : v < 0 ? "−" : "") + fmt.format(Math.abs(v) / 100)).join("") + " = " + (delta < 0 ? "−" : "") + fmt.format(Math.abs(delta) / 100);
  // Mecanismo: cuánto planeó B, por qué perdió pedidos, cuánto aceptó.
  const dias = B.length;
  const plan = (Lab.sum(B.map((r) => Lab.sum(r.target))) - Lab.sum(A.map((r) => Lab.sum(r.target)))) / dias;
  const sinPlato = Lab.sum(B.map((r) => Lab.sum(r.noStock))) - Lab.sum(A.map((r) => Lab.sum(r.noStock)));
  const sinCupo = Lab.sum(B.map((r) => Lab.sum(r.noTime))) - Lab.sum(A.map((r) => Lab.sum(r.noTime)));
  const m = [];
  if (Math.abs(plan) >= 0.5) m.push("B planeó en promedio " + fmt.format(Math.abs(plan)) + " platos " + (plan > 0 ? "más" : "menos") + " por día que A.");
  else if (b.changed) m.push("En promedio B planeó casi lo mismo que A, pero repartido distinto entre días y platos.");
  if (sinPlato || sinCupo) {
    const causa = [];
    if (sinPlato) causa.push(num(Math.abs(sinPlato)) + (sinPlato > 0 ? " más" : " menos") + " por falta de plato");
    if (sinCupo) causa.push(num(Math.abs(sinCupo)) + (sinCupo > 0 ? " más" : " menos") + " por falta de personal para atender");
    m.push("Pedidos perdidos frente a A: " + lista(causa) + ".");
  }
  const dv = b.sales - a.sales, dc = -(b.cogs - a.cogs);
  if (dv < 0 && dc > 0) m.push("Ahorró " + money(dc) + " en costo de lo que no cocinó, pero dejó de vender " + money(-dv) + ".");
  if (dv > 0 && dc < 0) m.push("Gastó " + money(-dc) + " más en lo que cocinó y vendió " + money(dv) + " más.");
  if (b.accepted) m.push("El gerente aceptó " + num(b.accepted) + " de " + num(dias) + " propuestas" + (delta < 0 ? ": una aceptación alta puede ir junto a un mal resultado." : "."));
  const regla = lab.c.policy;
  let ojo = "";
  if ((regla === "mean" || regla === "pro") && sinPlato > 0) ojo = ("Ojo con la causa: la regla aprende de las ventas registradas. Cuando un plato se acaba, la venta queda por debajo de lo que la gente pidió, y al día siguiente la regla planea de menos. Antes de culpar a la regla, revisa los días con faltantes en Operación diaria.");
  return { partes, delta, ecuacion, mecanismo: m.join(" "), ojo };
}

/** Puente de utilidad en barras: cada concepto suma o resta hasta la diferencia final. */
function puenteSvg(partes, delta) {
  const filas = [...partes, ["Diferencia de utilidad", delta]];
  const W = ancho(), fila = 34, L = W < 700 ? 150 : 190, R = W < 700 ? 96 : 120, Hh = filas.length * fila + 10;
  let acc = 0, lo = 0, hi = 0;
  const tramos = filas.map(([n, v], i) => {
    const fin = i === filas.length - 1;
    const de = fin ? 0 : acc, a = fin ? v : acc + v;
    if (!fin) acc += v;
    lo = Math.min(lo, de, a); hi = Math.max(hi, de, a);
    return { n, v, de, a, fin };
  });
  const span = hi - lo || 1, x = (v) => L + ((W - L - R) * (v - lo)) / span;
  let g = '<line x1="' + x(0) + '" x2="' + x(0) + '" y1="0" y2="' + Hh + '" stroke="#9fb2aa"/>';
  tramos.forEach((t, i) => {
    const y = i * fila + 6, x1 = Math.min(x(t.de), x(t.a)), w = Math.max(2, Math.abs(x(t.a) - x(t.de)));
    const color = t.fin ? (t.v < 0 ? "#a3402c" : "#166959") : t.v < 0 ? "#d9a597" : "#9cc5b3";
    g += '<text x="0" y="' + (y + 17) + '" style="fill:#13302a">' + t.n + "</text>" +
      '<rect x="' + x1 + '" y="' + y + '" width="' + w + '" height="22" rx="2" fill="' + color + '"/>' +
      '<text x="' + (Math.max(x(t.de), x(t.a)) + 8) + '" y="' + (y + 16) + '"' + (t.fin ? ' style="fill:#13302a;font-weight:600"' : "") + ">" + signed(t.v) + "</text>";
  });
  return '<div class="grafico"><svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Puente de utilidad de B frente a A">' + g + "</svg></div>";
}

function decisionTexto(r) {
  return { Gerente: "Decidió el gerente", "Sin propuesta": "B se abstuvo y quedó el plan del gerente", Aceptada: "El gerente aceptó la propuesta de B", Rechazada: "El gerente rechazó la propuesta de B", "Inválida": "La propuesta de B no era válida y quedó el plan del gerente" }[r.decision] ?? r.decision;
}
function primerDistinto() {
  const { A, B } = lab.rows;
  for (let i = 0; i < Math.min(A.length, B.length); i++) if (A[i].target.some((n, k) => n !== B[i].target[k] || A[i].made[k] !== B[i].made[k])) return i;
  return -1;
}

function daily() {
  const rows = lab.rows, sel = rows.A.length ? which : "H", v = rows[sel], i = chosen < 0 ? v.length - 1 : Math.min(chosen, v.length - 1), r = v[i];
  const ramas = Object.keys(rows).filter((k) => rows[k].length).map((k) => '<button type="button" data-rama="' + k + '" aria-pressed="' + (k === sel) + '">' + { H: "Historia", A: "A, gerente", B: "B, prueba" }[k] + "</button>").join("");
  const distinto = rows.A.length ? primerDistinto() : -1;
  const nav = '<div class="navdia"><div class="ramas" role="group" aria-label="Rama">' + ramas + "</div>" +
    '<button type="button" id="prev"' + (i ? "" : " disabled") + ">Anterior</button>" +
    '<label class="dia">Día <input type="number" id="day" value="' + (i + 1) + '" min="1" max="' + v.length + '"> de ' + num(v.length) + "</label>" +
    '<button type="button" id="next"' + (i === v.length - 1 ? " disabled" : "") + ">Siguiente</button>" +
    '<button type="button" id="last">Último día</button>' +
    (sel !== "H" ? '<button type="button" id="first"' + (distinto < 0 ? " disabled" : "") + ">" + (distinto < 0 ? "A y B nunca difieren" : "Primer día en que difieren") + "</button>" : "") + "</div>";
  const sello = r.decision === "Aceptada" ? "" : r.decision === "Rechazada" || r.decision === "Inválida" ? " no" : " neutro";
  let dif = "";
  if (sel !== "H") {
    const a = rows.A[i], b = rows.B[i];
    dif = '<div class="difdia"><span>Mismo día, B − A</span><span>Utilidad <b class="' + tone(b.profit - a.profit) + '">' + signed(b.profit - a.profit) + "</b></span><span>Merma <b>" + signed(b.waste - a.waste) + "</b></span><span>Pedidos perdidos <b>" + signed(b.lost - a.lost, num) + "</b></span></div>" +
      '<p class="explica">' + explicarDia(a, b) + "</p>";
  }
  const platos = table(["Plato", "Gerente", "Propuesta", "Plan final", "Hechos", "Vendidos", "Sobran", "Sin plato", "Sin cupo"],
    items.map((t, j) => [t, r.plan[j], r.proposed?.[j] ?? "—", r.target[j], r.made[j], r.sold[j], r.made[j] - r.sold[j], r.noStock[j], r.noTime[j]].map((x, k) => (k && x === 0 ? '<span class="cero">0</span>' : typeof x === "number" ? num(x) : x))),
    { after: '<p class="nota">A las 08:30 el gerente tenía ' + num(r.evidence.length) + " cierres de caja de las últimas siete semanas. " + (r.limited ? num(r.limited) + " platos del plan no se pudieron preparar por insumos o personal. " : "") + (r.anomaly ? r.anomaly + ". " : "La caja de este día llega al día siguiente. ") + "Los pedidos perdidos solo los conoce el evaluador; el gerente nunca los ve.</p>" });
  const inventario = table(["Insumo", "Al abrir", "Vencido", "Entró", "Se usó", "Al cerrar", "Pedido a planta", "Costo usado"],
    skus.map((t, j) => [t, num(r.open[j]), num(r.expired[j]), num(r.inbound[j]), num(r.used[j]), num(r.close[j]), num(r.order[j]), money(r.costs[j])]));
  const entra = (v) => (v ? "+" : "") + money(v), sale = (v) => (v ? "−" : "") + money(v);
  const caja = table(["Concepto", "USD"], [["Caja al abrir", money(r.cash0)], ["Ventas en efectivo", entra(r.sales - r.card)], ["Depósitos de tarjetas", entra(r.collected)],
    ["Pagos a la planta", sale(r.paid)], ["Personal", sale(r.labor)], ["Gastos fijos", sale(r.fixed)], ["Costo de B", sale(r.extra)], { total: true, cells: ["Caja al cerrar", money(r.cash)] }]);
  $("content").innerHTML = '<section class="bloque">' + nav +
    '<div class="cabeza-dia"><h2>' + esc(fecha(r.date)) + '</h2><span class="sello' + sello + '">' + decisionTexto(r) + "</span></div>" + dif + platos + "</section>" +
    bloque("Servicio cada 15 minutos", servicio(r)) +
    bloque("Bodega, en unidades de receta", inventario) + bloque("Caja del día", caja, ' class="bloque angosto"');
  document.querySelectorAll("[data-rama]").forEach((b) => (b.onclick = () => { which = b.dataset.rama; chosen = i; daily(); }));
  $("day").onchange = (e) => { chosen = Math.max(0, Math.min(v.length - 1, Math.round(+e.target.value) - 1)); daily(); };
  $("prev").onclick = () => { chosen = i - 1; daily(); };
  $("next").onclick = () => { chosen = i + 1; daily(); };
  $("last").onclick = () => { chosen = -1; daily(); };
  if ($("first")) $("first").onclick = () => { chosen = distinto; daily(); };
}

// Barras por intervalo: vendidos, y encima lo que se perdió (sin plato o sin cupo). La tabla queda debajo.
function servicio(r) {
  const s = r.slots, W = ancho(), Hh = 170, L = 6, Bm = 24;
  const max = Math.max(1, ...s.map(([, a, b, c, d]) => Math.max(a, b + c + d)));
  const bw = (W - L) / s.length;
  const y = (v) => ((Hh - Bm - 8) * v) / max;
  let barras = "";
  s.forEach(([k, , b, c, d], j) => {
    const x = L + j * bw + 2, w = bw - 4, base = Hh - Bm;
    barras += '<rect x="' + x + '" y="' + (base - y(b)) + '" width="' + w + '" height="' + y(b) + '" fill="#166959"><title>' + hora(k) + ": " + b + " vendidos</title></rect>";
    if (c + d) barras += '<rect x="' + x + '" y="' + (base - y(b) - y(c + d)) + '" width="' + w + '" height="' + y(c + d) + '" fill="#a3402c"><title>' + hora(k) + ": " + (c + d) + " perdidos</title></rect>";
    if (k % 4 === 0) barras += '<text x="' + (x + w / 2) + '" y="' + (Hh - 6) + '" text-anchor="middle">' + hora(k) + "</text>";
  });
  return '<div class="grafico servicio"><svg viewBox="0 0 ' + W + " " + Hh + '" role="img" aria-label="Pedidos vendidos y perdidos cada 15 minutos">' + barras + "</svg></div>" +
    '<div class="leyenda"><span><i style="background:#166959"></i>Vendidos</span><span><i style="background:#a3402c"></i>Perdidos (sin plato o sin cupo)</span></div>' +
    '<details class="vertabla"><summary>Ver la tabla</summary>' +
    table(["Hora", "Solicitudes", "Vendidos", "Sin plato", "Sin cupo", "Ingresos"], s.map(([k, a, b, c, d, e]) => [hora(k), num(a), num(b), num(c), num(d), money(e)])) +
    '<p class="nota">Vista del evaluador. En el local por tandas un cliente puede esperar y comprar en el intervalo siguiente, por eso a veces hay más vendidos que solicitudes.</p></details>';
}
const hora = (k) => { const m = lab.local.apertura * 60 + k * 15; return Math.floor(m / 60) + ":" + String(m % 60).padStart(2, "0"); };

function finance(a, b, A, B) {
  const acc = (t, v) => { const r = v.at(-1); return [t.sales, -t.cogs, -t.prepWaste, -t.spoil, -t.labor, -t.fixed, -t.fee, -t.extra, t.profit, v[0].cash0, t.sales - t.card, t.collected, -t.paid, -t.labor - t.fixed - t.extra, r.cash, r.inventory, r.ar, r.ap]; };
  const x = acc(a, A), y = b ? acc(b, B) : null;
  const nombres = ["Ingresos", "Costo de platos vendidos", "Platos sobrantes", "Insumos vencidos", "Personal", "Gastos fijos", "Comisiones de tarjeta", "Costo de B", "Utilidad operativa", "Caja inicial", "Ventas en efectivo", "Depósitos de tarjetas", "Pagos a la planta", "Personal, fijos y costo de B", "Caja final", "Inventario al costo", "Por cobrar al cierre", "Por pagar al cierre"];
  const fila = (k) => ({ total: k === 8 || k === 14, cells: [nombres[k], money(x[k]), ...(b ? [money(y[k]), signed(y[k] - x[k])] : [])] });
  const filas = [{ sub: "Resultado" }, ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(fila), { sub: "Caja" }, ...[9, 10, 11, 12, 13, 14].map(fila), { sub: "Al cierre del período" }, ...[15, 16, 17].map(fila)];
  $("content").innerHTML = bloque("Resultado del período y conciliación de caja", table(["USD", ...(b ? ["A, gerente", "B, prueba", "B − A"] : ["Historia"])], filas,
    { after: '<p class="nota">Una venta con tarjeta se deposita dos días después, neta de comisión. La planta se paga a siete días. Un insumo se vuelve costo cuando su plato se vende o se bota. Los saldos finales incluyen lo heredado del año de historia.</p>' }));
}

function download(name, text, type = "application/json") {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type }));
  a.download = name; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}
function session() { return { warning: Lab.warning, version: Lab.version, config: lab.c, index: lab.index }; }
function audit() {
  const keys = Object.keys(lab.rows).filter((k) => lab.rows[k].length);
  const nombre = { H: "Historia", A: "A, gerente", B: "B, prueba" };
  $("content").innerHTML = bloque("Controles al cierre de cada día", table(["Período", "Días cerrados", "Caja sin cierre", "Caja con cierre tardío", "Inventario, costos y patrimonio"],
    keys.map((k) => { const v = lab.rows[k]; return [nombre[k], num(v.length), num(v.filter((r) => r.available === null).length), num(v.filter((r) => r.anomaly === "POS tardío").length), "Cuadran todos los días"]; })),
    ) +
    '<p class="nota">Cada día el motor comprueba cantidades por insumo, costo de producción y merma, patrimonio y pedidos; si algo no cuadra, la simulación se detiene y dice el día. Estos controles prueban coherencia interna. Para saber si el local se parece a uno real hacen falta datos autorizados.</p>' +
    bloque("Exportar para revisión", '<div class="exportar"><button type="button" id="csv">Resumen diario (CSV)</button><button type="button" id="pos">Caja observada (JSON)</button><button type="button" id="raw">Archivo del evaluador (JSON)</button></div>' +
      '<p class="nota">La caja observada tiene solo los cierres y tickets disponibles al corte: es lo único que podría recibir un sistema de decisión. El resumen diario y el archivo del evaluador incluyen la demanda oculta; no se entregan al sistema que decide. Guardar la sesión conserva la configuración y el día para repetir el cálculo.</p>');
  $("csv").onclick = () => {
    const cols = ["d", "date", "sales", "cogs", "prepWaste", "spoil", "waste", "labor", "fixed", "fee", "extra", "profit", "cash", "inventory", "ar", "ap", "requests", "served", "lost", "decision", "anomaly"];
    const csv = [["warning", "world", ...cols].join(",")];
    for (const k of keys) for (const r of lab.rows[k]) csv.push([Lab.warning, k, ...cols.map((f) => r[f])].join(","));
    download("QSR_" + lab.c.seed + "_privado_centavos.csv", csv.join("\r\n"), "text/csv;charset=utf-8");
  };
  $("pos").onclick = () => {
    const o = { warning: Lab.warning, version: Lab.version, unit: "USD cents", items, prices: lab.local.platos.map((p) => Math.round(p.precio * 100)), ticket_fields: ["slot_15min_from_open", "item_index", "card_flag"], worlds: {} };
    for (const k of keys) {
      const v = lab.rows[k], d = v.at(-1).d, comun = k === "H" ? [] : lab.rows.H;
      o.worlds[k] = { cutoff: lab.date(d) + "T23:59:59-05:00", records: [...comun, ...v].filter((r) => r.available !== null && r.available <= d).map((r) => ({ date: r.date, available: lab.date(r.available), sales: r.sold, revenue: r.sales, tickets: r.tickets })) };
    }
    download("QSR_caja_observada.json", JSON.stringify(o));
  };
  $("raw").onclick = () => download("QSR_evaluador_PRIVADO.json", JSON.stringify({ ...session(), unit: "USD cents", items, skus, rows: lab.rows }));
}

// ---------- Avance ----------
function stop() { running = false; clearTimeout(timer); }
function safe(f) {
  try { $("error").textContent = ""; f(); }
  catch (e) { stop(); $("error").textContent = "La simulación se detuvo. " + e.message; $("run").textContent = "Seguir"; console.error(e); }
}
function run(n) { init(); for (let i = 0; i < n && lab.index < lab.end; i++) lab.advance(); if (lab.index === lab.end) stop(); draw(); }
function tick() { safe(() => { run(+$("speed").value); if (running) timer = setTimeout(tick, 240); }); }
$("run").onclick = () => { if (running) { stop(); draw(); } else { running = true; tick(); } };
$("step").onclick = () => safe(() => run(1));
$("finish").onclick = () => safe(() => run(lab ? lab.end : 9999));
function reset() { stop(); lab = null; chosen = -1; which = "B"; fields.forEach((i) => (i.disabled = false)); settings(); draw(); }
$("reset").onclick = () => { if (!lab || confirm("¿Empezar un experimento nuevo? Guarda la sesión actual si la quieres recuperar.")) safe(reset); };
$("days").onchange = draw;
$("save").onclick = () => download("QSR_sesion_" + lab.c.seed + ".json", JSON.stringify(session(), null, 2));
$("load").onclick = () => { stop(); draw(); $("file").click(); };
$("file").onchange = async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = "";
  try {
    if (file.size > 20000000) throw Error("El archivo es demasiado grande.");
    const s = JSON.parse(await file.text()), c = Lab.config({ model: "0.2", ...s.config });
    if (!["0.2.0", Lab.version].includes(s.version) || ![...$("days").options].some((o) => +o.value === c.days) || !Number.isInteger(s.index) || s.index < 1 || s.index > 365 + c.days) throw Error("La sesión es de otra versión o está incompleta.");
    if (lab && !confirm("¿Reemplazar la sesión actual?")) return;
    reset();
    fields.forEach((i) => (i.value = i.id === "fee" ? c.fee / 100 : c[i.id]));
    settings();
    safe(() => run(s.index));
  } catch (err) { $("error").textContent = "No se pudo abrir la sesión. " + err.message; }
};
const pestanas = document.querySelectorAll(".pestanas button");
function elegir(k) { tab = k; pestanas.forEach((b, j) => { b.classList.toggle("activa", j === k); b.setAttribute("aria-current", j === k ? "page" : "false"); }); }
pestanas.forEach((b, k) => (b.onclick = () => { elegir(k); draw(); }));
settings();
draw();

// Atajos por enlace: ?modelo=0.2|0.3&escenario=regular&b=mean|same|scale|pro&semilla=42&pestana=0..4&dia=6&fin=1
{
  const q = new URLSearchParams(location.search);
  const map = { modelo: "model", escenario: "scenario", b: "policy", semilla: "seed", aceptacion: "accept", ajuste: "change", dias: "days" };
  for (const [k, id] of Object.entries(map)) if (q.has(k)) $(id).value = q.get(k);
  settings();
  if (q.has("pestana")) elegir(+q.get("pestana"));
  if (q.has("dia")) chosen = Math.max(0, +q.get("dia") - 1);
  if (q.has("fin")) safe(() => run(9999));
  else draw();
}

// Al cambiar el ancho de la ventana se vuelven a dibujar los gráficos.
{ let t; addEventListener("resize", () => { clearTimeout(t); t = setTimeout(() => { if (lab && !running) draw(); }, 200); }); }
