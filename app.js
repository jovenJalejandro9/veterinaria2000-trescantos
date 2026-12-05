// Clínica Veterinaria 2000 · la sala de espera de la portada, la herramienta y el horario en vivo
const TEL_CONSULTA = "+34918034519";
const CORREO = "clinica2000@gmail.com"; // de su Facebook y MascoMAD; WhatsApp sin confirmar, no se ofrece
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- la sala: el que eliges pasa al frente, la cola avanza ---------- */
const FICHAS = {
  perro: { nombre: "Perros", cita: "«Siempre los trata con muchísima delicadeza.»", quien: "Paloma L." },
  gato: { nombre: "Gatos", cita: "«Siempre da en el clavo con mis 2 gatos.»", quien: "Silvia C." },
  conejo: { nombre: "Conejos", cita: "«Muy profesionales en todos los cuidados aplicados a mis conejas.»", quien: "Enrique C." },
  pajaro: { nombre: "Pájaros y exóticos", cita: "«Ha tratado a mi agaporni y a mi perrita.»", quien: "Cristina S." },
};
const sala = document.getElementById("sala");
const animales = Object.fromEntries([...sala.querySelectorAll(".sala__animal")].map(b => [b.dataset.animal, b]));
const nombres = [...sala.querySelectorAll("[data-elige]")];
const ficha = sala.querySelector(".sala__ficha");
const pausaSala = sala.querySelector(".sala__pausa");
let cola = ["perro", "gato", "conejo", "pajaro"];
let tFicha = 0, tFunde = 0;
// máquina de estados: «auto» rota, «pausa» no. Las suspensiones (ratón encima, fuera de pantalla, pestaña oculta)
// solo aplazan. UN solo temporizador: cada acción lo cancela y lo vuelve a programar.
let estado = reduce ? "pausa" : "auto", tRotar = 0;
const suspensiones = new Set();

function colocar() {
  cola.forEach((a, pos) => {
    const b = animales[a];
    b.dataset.pos = pos;
    b.tabIndex = pos === 0 ? -1 : 0;
    b.setAttribute("aria-label", pos === 0 ? `${FICHAS[a].nombre}: en consulta` : `Pasar a ${FICHAS[a].nombre.toLowerCase()} al frente`);
  });
  nombres.forEach(n => n.setAttribute("aria-pressed", String(n.dataset.elige === cola[0])));
}
function pintarFicha() {
  const f = FICHAS[cola[0]];
  ficha.querySelector(".sala__nombre").textContent = f.nombre;
  ficha.querySelector("blockquote").textContent = f.cita;
  ficha.querySelector("figcaption").textContent = f.quien;
  ficha.classList.remove("cambia");
}
function pasar(animal) {
  if (animal === cola[0]) return;
  const frente = cola[0];
  cola = [animal, ...cola.filter(a => a !== animal && a !== frente), frente];
  clearTimeout(tFicha); clearTimeout(tFunde);
  ficha.classList.add("cambia");
  if (reduce) {
    Object.values(animales).forEach(b => b.classList.add("funde"));
    tFunde = setTimeout(() => { colocar(); pintarFicha(); requestAnimationFrame(() => Object.values(animales).forEach(b => b.classList.remove("funde"))); }, 200);
  } else {
    colocar();
    tFicha = setTimeout(pintarFicha, 380);
  }
}
function programar() {
  clearTimeout(tRotar);
  if (estado === "auto" && !suspensiones.size) tRotar = setTimeout(() => { pasar(cola[1]); programar(); }, 3000);
}
function pintarPausa() {
  const p = estado === "pausa";
  pausaSala.setAttribute("aria-pressed", String(p));
  pausaSala.querySelector("use").setAttribute("href", p ? "#i-play" : "#i-pausa");
  pausaSala.querySelector(".sr").textContent = p ? "Que vayan pasando solos" : "Pausar el cambio de animales";
}
function elegir(animal) { estado = "pausa"; pasar(animal); pintarPausa(); programar(); }
function suspender(m, si) { si ? suspensiones.add(m) : suspensiones.delete(m); programar(); }

Object.values(animales).forEach(b => b.addEventListener("click", () => elegir(b.dataset.animal)));
nombres.forEach(n => n.addEventListener("click", () => elegir(n.dataset.elige)));
pausaSala.addEventListener("click", () => {
  if (estado === "pausa") { estado = "auto"; pasar(cola[1]); }
  else estado = "pausa";
  pintarPausa(); programar();
});
const escena = sala.querySelector(".sala__escena");
escena.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") suspender("raton", true); });
escena.addEventListener("pointerleave", () => suspender("raton", false));
document.addEventListener("visibilitychange", () => suspender("oculta", document.hidden));
new IntersectionObserver(([e]) => suspender("fuera", !e.isIntersecting), { threshold: .35 }).observe(escena);
colocar(); pintarPausa(); programar();

/* ---------- horario (hora de Madrid, el de Google) ---------- */
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
// festivos nacionales y de la Comunidad de Madrid y locales de Tres Cantos (BOCM 12-12-2025; 2027 según Decreto 82/2026)
const FESTIVOS = new Set(["2026-12-07", "2026-12-08", "2026-12-25", "2027-01-01", "2027-01-06", "2027-03-19", "2027-03-25", "2027-03-26", "2027-05-01", "2027-08-16", "2027-10-12", "2027-11-01", "2027-12-06", "2027-12-08", "2027-12-25"]);
function hoyMadrid() {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Madrid", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" })
    .formatToParts(new Date()).map(x => [x.type, x.value]));
  return { fecha: new Date(Date.UTC(+p.year, +p.month - 1, +p.day)), min: +p.hour * 60 + +p.minute };
}
const iso = d => d.toISOString().slice(0, 10);
const abreEse = d => d.getUTCDay() > 0 && d.getUTCDay() < 6 && !FESTIVOS.has(iso(d));
function abiertoAhora() {
  try { const { fecha, min } = hoyMadrid(); return abreEse(fecha) && ((min >= 630 && min < 840) || (min >= 1020 && min < 1200)); }
  catch { return true; }
}
function proximaApertura() {
  const { fecha, min } = hoyMadrid();
  if (abreEse(fecha) && min < 630) return "hoy a las 10:30";
  if (abreEse(fecha) && min < 1020) return "hoy a las 17:00";
  const d = new Date(fecha);
  for (let k = 1; k < 10; k++) { d.setUTCDate(d.getUTCDate() + 1); if (abreEse(d)) return (k === 1 ? "mañana" : `el ${DIAS[d.getUTCDay()]}`) + " a las 10:30"; }
  return "el próximo día laborable";
}
function cierre() {
  const { min } = hoyMadrid(); return min < 840 ? "14:00" : "20:00";
}
document.querySelectorAll(".estado-vivo").forEach(e => {
  const ab = abiertoAhora();
  e.hidden = false;
  e.classList.toggle("abierto", ab);
  e.textContent = ab ? `Consulta abierta · hasta las ${cierre()}` : `Consulta cerrada · abre ${proximaApertura()}`;
});

/* ---------- Pide cita ---------- */
const form = document.getElementById("form-cita");
const caja = document.getElementById("mensaje");
const bRehacer = document.getElementById("b-rehacer");
const bCorreo = document.getElementById("b-correo");
const bCopiar = document.getElementById("b-copiar");
const panelPie = document.getElementById("panel-pie");
const escenaPanel = document.getElementById("panel-escena");
const mini = document.getElementById("panel-mini");
const cuenta = document.getElementById("panel-cuenta");
const campoOtro = document.getElementById("campo-otro");
const campoSintoma = document.getElementById("campo-sintoma");
const avisoPelu = document.getElementById("aviso-pelu");

// días: los próximos 8 en los que abrimos, desde mañana, más «cualquier día»
(function pintarDias() {
  const caja = document.getElementById("dias");
  const d = new Date(hoyMadrid().fecha);
  const html = [];
  while (html.length < 8) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (!abreEse(d)) continue;
    const corto = DIAS[d.getUTCDay()].slice(0, 3);
    const largo = `el ${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`;
    html.push(`<label class="ficha"><input type="radio" name="dia" value="${iso(d)}" data-texto="${largo}"><span>${corto}</span><small>${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}</small></label>`);
  }
  html.push(`<label class="ficha ficha--igual"><input type="radio" name="dia" value="igual" data-texto="igual"><span>Cualquier día</span></label>`);
  caja.innerHTML = html.join("");
})();

const NOMBRE = { perro: "Perro", gato: "Gato", conejo: "Conejo", pajaro: "Pájaro" };
const MOTIVO = { vacuna: "una vacuna o revisión", malo: "ver algo que no va bien", operacion: "una operación o esterilización", pruebas: "un análisis o una radiografía", peluqueria: "peluquería" };
const MOTIVO_CORTO = { vacuna: "Vacuna o revisión", malo: "Algo no va bien", operacion: "Operación", pruebas: "Análisis o radiografía", peluqueria: "Peluquería" };
const limpio = t => (t || "").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
const lista = xs => xs.length < 2 ? xs.join("") : xs.slice(0, -1).join(", ") + " y " + xs[xs.length - 1];

function datos() {
  const f = new FormData(form);
  return {
    animal: f.get("animal"), otro: limpio(f.get("otroAnimal")), motivos: f.getAll("motivo"), sintoma: limpio(f.get("sintoma")),
    dia: f.get("dia"), diaTexto: form.querySelector("input[name=dia]:checked")?.dataset.texto, franja: f.get("franja"),
    nombreAnimal: limpio(f.get("nombreAnimal")), nombre: limpio(f.get("nombre")), primera: f.get("primera") === "on",
  };
}
function componer(d) {
  let quien = "";
  if (d.animal === "otro") quien = "mi " + (d.otro ? d.otro.replace(/^(un|una|el|la|mi)\s+/i, "") : "animal");
  else if (d.animal) quien = "mi " + NOMBRE[d.animal].toLowerCase();
  if (d.nombreAnimal) quien = quien ? `${quien}, ${d.nombreAnimal},` : d.nombreAnimal;
  const frases = ["Hola, quería pedir cita" + (quien ? " para " + quien.replace(/,$/, "") : "") + "."];
  if (d.motivos.length) frases.push("Es para " + lista(d.motivos.map(m => MOTIVO[m])) + ".");
  if (d.motivos.includes("malo") && d.sintoma) frases.push(`Le noto esto: ${d.sintoma}.`);
  const franja = d.franja === "manana" ? "por la mañana" : d.franja === "tarde" ? "por la tarde" : d.franja === "igual" ? "a cualquier hora" : "";
  if (d.dia === "igual") frases.push("Me viene bien cualquier día" + (franja ? ", " + franja : "") + ".");
  else if (d.dia) frases.push(`Me vendría bien ${d.diaTexto}` + (franja ? ", " + franja : "") + ".");
  else if (franja) frases.push(`Me viene mejor ${franja}.`);
  if (d.primera) frases.push("Es la primera vez que venimos.");
  if (d.nombre) frases.push(`Soy ${d.nombre}.`);
  frases.push("Gracias.");
  return frases.join(" ");
}
function resumen(d) {
  const r = [];
  if (d.animal) r.push(d.animal === "otro" ? (d.otro || "Otro animal") : NOMBRE[d.animal]);
  d.motivos.forEach(m => r.push(MOTIVO_CORTO[m]));
  if (d.dia) r.push(d.dia === "igual" ? "Cualquier día" : d.diaTexto.replace(/^el /, ""));
  return r.length ? r.join(" · ") : "Hola, quería pedir cita.";
}

let generado = "", editado = false;
function actualizar() {
  const d = datos();
  campoOtro.hidden = d.animal !== "otro";
  campoSintoma.hidden = !d.motivos.includes("malo");
  avisoPelu.hidden = !(d.motivos.includes("peluqueria") && d.animal && !["perro", "gato"].includes(d.animal));
  const nuevo = componer(d);
  if (!editado) { caja.value = nuevo; generado = nuevo; }
  ajustarAlto();
  bRehacer.hidden = !editado || caja.value === nuevo;
  // lo elegido, en grande
  const conocido = d.animal && d.animal !== "otro";
  escenaPanel.classList.toggle("fila", !conocido);
  escenaPanel.querySelectorAll("img").forEach(i => i.classList.toggle("es-visible", conocido && i.dataset.animal === d.animal));
  mini.hidden = !conocido;
  if (conocido) mini.src = `img/serie/${d.animal}-480.webp`;
  cuenta.textContent = resumen(d);
  enlaces();
}
function ajustarAlto() { if (CSS.supports("field-sizing", "content")) return; caja.style.height = "auto"; caja.style.height = caja.scrollHeight + 4 + "px"; }
function enlaces() {
  const texto = caja.value.trim();
  bCorreo.href = `mailto:${CORREO}?subject=${encodeURIComponent("Cita")}&body=${encodeURIComponent(texto)}`;
}
form.addEventListener("input", actualizar);
form.addEventListener("change", actualizar);
form.addEventListener("submit", e => e.preventDefault());
caja.addEventListener("input", () => { editado = caja.value !== generado; actualizar(); });
bRehacer.addEventListener("click", () => { editado = false; actualizar(); caja.focus(); });
bCopiar.addEventListener("click", async () => {
  try { await navigator.clipboard.writeText(caja.value); }
  catch { caja.select(); document.execCommand("copy"); }
  bCopiar.classList.add("hecho"); bCopiar.setAttribute("aria-label", "Copiado");
  bCopiar.querySelector("use").setAttribute("href", "#i-ok");
  setTimeout(() => { bCopiar.classList.remove("hecho"); bCopiar.setAttribute("aria-label", "Copiar el mensaje"); bCopiar.querySelector("use").setAttribute("href", "#i-copiar"); }, 1600);
});
panelPie.textContent = abiertoAhora() ? "" : `La consulta abre ${proximaApertura()}.`;
document.querySelectorAll("[data-peluqueria]").forEach(b => b.addEventListener("click", () => {
  const c = form.querySelector("input[name=motivo][value=peluqueria]");
  c.checked = true; actualizar();
  document.getElementById("cita").scrollIntoView({ behavior: reduce ? "auto" : "smooth" });
}));
actualizar();

/* móvil: el mensaje viaja en una barra inferior mientras eliges */
const panel = document.getElementById("panel");
const hueco = document.getElementById("panel-hueco");
const barra = document.getElementById("panel-barra");
const seccion = document.getElementById("cita");
const movil = matchMedia("(max-width: 899px)");
let formVisible = false, huecoVisible = false;
function flotar() {
  const f = movil.matches && formVisible && !huecoVisible;
  if (f && !panel.classList.contains("flota")) hueco.style.minHeight = panel.offsetHeight + "px";
  if (!f) { panel.classList.remove("abierto"); barra.setAttribute("aria-expanded", "false"); barra.querySelector(".panel__abrir").textContent = "Ver y enviar"; hueco.style.minHeight = ""; }
  panel.classList.toggle("flota", f);
  seccion.classList.toggle("con-barra", f);
}
new IntersectionObserver(([e]) => { formVisible = e.isIntersecting; flotar(); }, { rootMargin: "0px 0px -30% 0px" }).observe(form);
new IntersectionObserver(([e]) => { huecoVisible = e.isIntersecting; flotar(); }, { rootMargin: "0px 0px -120px 0px" }).observe(hueco);
movil.addEventListener("change", flotar);
barra.addEventListener("click", () => {
  const ab = !panel.classList.contains("abierto");
  panel.classList.toggle("abierto", ab);
  barra.setAttribute("aria-expanded", String(ab));
  barra.querySelector(".panel__abrir").textContent = ab ? "Cerrar" : "Ver y enviar";
});
document.addEventListener("keydown", e => { if (e.key === "Escape" && panel.classList.contains("abierto")) barra.click(); });

/* indicador de desplazamiento: se va en cuanto se baja un poco (y deja de ser enfocable) */
;(() => { const d = document.querySelector('.desliza'); if (!d) return; const ver = () => d.classList.toggle('fuera', scrollY > 40); addEventListener('scroll', ver, { passive: true }); ver(); })();
