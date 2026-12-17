/* Siguiente carga a partir de la sesión anterior. No reescribe el historial.
   Doble progresión de hipertrofia: primero sube repeticiones hasta el tope
   del rango (rng[1], topeReps) y, al lograrlo, sube un incremento real del
   equipo y vuelve a la base del rango. En una máquina de Navy que ya está
   en su tope de peso, el techo de reps es 15 (REPS_EN_TOPE en equipo.js):
   ahí no hay más peso que subir.
   Si una serie quedó en fallo (técnica rota, f === false) y no llegó al
   tope, la siguiente no sube: se queda en el peso y las reps hechas.
   Si dentro de la sesión el peso subió y la serie pesada llegó a las reps
   de las series más ligeras, esas primeras eran suaves: la siguiente
   empieza en ese peso máximo y, si ese número ya es el tope, sube el peso
   y baja las reps. El peso sugerido siempre cae en el salto de la máquina. */

function enSalto(w, step) {
  const n = Number(w) || 0;
  const s = Number(step) > 0 ? Number(step) : 5;
  if (!(n > 0)) return 0;
  return Math.max(0, Math.round(n / s) * s);
}

export function pasoSiguiente(w, r, opts) {
  const o = opts || {};
  const R = Number(r) || 0;
  const W = Number(w) || 0;
  const lo = Number(o.lo) || 0;
  const hi = Number(o.hi) || lo;
  const st = Number(o.step) > 0 ? Number(o.step) : 5;
  const type = o.type || "weight";
  if (type === "time") return { w: 0, r: R >= hi ? hi : Math.min(hi, R + 5) };
  if (type === "body") return { w: 0, r: R >= lo ? Math.min(hi, R + 1) : R };
  if (type === "band") {
    if (R >= hi) return { w: 0, r: hi };
    if (R >= lo) return { w: 0, r: Math.min(hi, R + 1) };
    return { w: 0, r: R };
  }
  if (type === "assist") {
    if (!(W > 0)) return { w: 0, r: R };
    if (R >= hi) return { w: Math.max(st, enSalto(W - st, st)), r: lo };
    if (R >= lo) return { w: W, r: Math.min(hi, R + 1) };
    return { w: W, r: R };
  }
  if (!(W > 0)) {
    if (R >= hi) return { w: 0, r: hi };
    if (R >= lo) return { w: 0, r: Math.min(hi, R + 1) };
    return { w: 0, r: R };
  }
  /* El peso ya hecho se queda igual. Solo el salto nuevo cae en el incremento. */
  if (R >= hi) return { w: enSalto(W + st, st), r: lo };
  if (R >= lo) return { w: W, r: Math.min(hi, R + 1) };
  return { w: W, r: R };
}

/* Una línea corta. Vacía si la carga se queda igual. */
export function textoSiguiente(antes, despues, tipo, hi, salto) {
  if (!antes || !antes.length || !despues) return "";
  const ar = Number(antes[0][1]) || 0;
  const dr = Number(despues.r) || 0;
  const alTope = hi && ar >= hi && dr >= hi;
  if (tipo === "band" || tipo === "body" || tipo === "time") {
    if (dr > ar) return tipo === "time" ? "siguiente: más segundos" : "siguiente: +1 rep";
    if (alTope && salto) return "siguiente: " + salto;
    if (tipo === "band" && alTope) return "siguiente: banda más ligera";
    return "";
  }
  const aw = Number(antes[0][0]) || 0;
  const dw = Number(despues.w) || 0;
  if (dw > aw + 0.05) return "siguiente: sube peso";
  if (aw > 0 && dw < aw - 0.05) return "siguiente: baja ayuda";
  if (dr > ar) return "siguiente: +1 rep";
  return "";
}

/* Tope de reps del ejercicio: el alto del rango. Al llegar ahí, la siguiente
   sesión sube el peso y vuelve a la base. */
export function topeReps(ex) {
  const hi = ex && ex.rng ? Number(ex.rng[1]) : 0;
  return hi > 0 ? hi : null;
}

function filasDe(filas) {
  return (filas || []).map((p) => {
    if (Array.isArray(p)) {
      return { w: Number(p[0]) || 0, r: Number(p[1]) || 0, fallo: p[2] === 1 || p[2] === true };
    }
    return {
      w: Number(p && p.w) || 0,
      r: Number(p && p.r) || 0,
      fallo: !!(p && (p.fallo || p.f === false)),
    };
  }).filter((s) => s.w > 0 || s.r > 0);
}

/* Peso máximo de la sesión si las series de más peso llegaron a las reps
   de las más ligeras. Null si el peso no subió o la serie pesada falló. */
export function pesoMaximoDeRampa(filas) {
  const rows = filasDe(filas);
  if (rows.length < 2) return null;
  const maxW = Math.max(...rows.map((s) => s.w));
  if (!(maxW > rows[0].w + 0.05)) return null;
  const ligeras = rows.filter((s) => s.w < maxW - 0.05);
  if (!ligeras.length) return null;
  const topePrev = Math.max(...ligeras.map((s) => s.r));
  const pesadas = rows.filter((s) => s.w >= maxW - 0.05 && !s.fallo);
  if (!pesadas.some((s) => s.r + 0.01 >= topePrev)) return null;
  const mejor = pesadas.slice().sort((a, b) => b.r - a.r)[0];
  return { w: maxW, r: mejor.r };
}

/* Fallo: no crecer. Rampa de peso: todas las series salen del máximo.
   Null si la sesión no pide ninguno de los dos. No muta las filas. */
export function fuenteTrasSesion(filas, ex) {
  const rows = filasDe(filas);
  if (!rows.length || !ex) return null;
  if (rows.some((s) => s.fallo)) {
    return { filas: rows.map((s) => [s.w, s.r]), motivo: "fallo", crecer: false };
  }
  const type = ex.type || "weight";
  if (type !== "weight") return null;
  const rampa = pesoMaximoDeRampa(rows);
  if (!rampa) return null;
  return { filas: rows.map(() => [rampa.w, rampa.r]), motivo: "rampa", crecer: true };
}

/* El plan de la siguiente sesión a partir de lo hecho, sin tocar el historial.
   hold: el fallo frena la subida. cambio: hubo rampa o fallo. */
export function aplicarSesionAlPlan(fuente, detalle, ex, mode) {
  const base = (fuente || []).map((p) => (Array.isArray(p) ? [p[0], p[1]] : [p && p.w, p && p.r]));
  if (mode !== "grow") return { fuente: base, hold: false, cambio: false };
  const aj = fuenteTrasSesion(detalle && detalle.length ? detalle : base, ex);
  if (!aj) return { fuente: base, hold: false, cambio: false };
  return { fuente: aj.filas, hold: !aj.crecer, cambio: true };
}

/* Si la rampa llegó al tope de reps, la siguiente sube el peso y baja las reps.
   Si no llegó, se queda en el peso máximo y suma una rep. */
export function planDeRampa(filas, ex) {
  const aj = fuenteTrasSesion(filas, ex);
  if (!aj || aj.motivo !== "rampa" || !ex || !ex.rng) return null;
  const paso = pasoSiguiente(aj.filas[0][0], aj.filas[0][1], {
    lo: Number(ex.rng[0]) || 0,
    hi: Number(ex.rng[1]) || 0,
    step: Number(ex.step) > 0 ? Number(ex.step) : 5,
    type: ex.type || "weight",
  });
  return aj.filas.map(() => [paso.w, paso.r]);
}
