/* Siguiente carga a partir de la sesión anterior. No reescribe el historial.
   Doble progresión de hipertrofia: primero sube repeticiones hasta el tope
   del rango y, al lograrlo, sube un incremento real del equipo y vuelve
   a la base del rango. El peso sugerido siempre cae en el salto de la máquina. */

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
