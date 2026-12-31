/* Saltos y topes del stack. Un solo lugar para editar.
   En Navy se propone y se muestra en kg.
   c1 y c8: salto de 10 kg y tope de 190 kg.
   El resto: 2.5 kg. Pendiente de confirmar con Simón. */

import { LB2KG, TECHNOGYM_ID } from "./gyms.js";

export const SALTO_NAVY_KG = {
  c1: 10,
  c8: 10,
  /* Mancuernas: 14 kg por lado tiene que poder quedar en 14, no saltar a 15. */
  c13: 2,
};
export const SALTO_NAVY_DEFAULT_KG = 2.5;
export const TOPE_NAVY_KG = {
  c1: 190,
  c8: 190,
};
export const REPS_EN_TOPE = 15;

/* Sin historial real, un solo peso de trabajo. En asistencia se queda
   el primero: más asistencia es más fácil, no se inventa una rampa. */
export function pesoDeTrabajo(sets, type) {
  const filas = (sets || []).map((p) => (Array.isArray(p) ? p : [p && p.w, p && p.r])).filter((p) => Number(p[0]) > 0 || Number(p[1]) > 0);
  if (!filas.length) return null;
  if (type === "assist") return [Number(filas[0][0]) || 0, Number(filas[0][1]) || 0];
  let best = filas[0];
  filas.forEach((p) => {
    if (Number(p[0]) > Number(best[0]) + 1e-6) best = p;
  });
  return [Number(best[0]) || 0, Number(best[1]) || 0];
}

export function esNavy(gym) {
  return !!(gym && (gym.id === TECHNOGYM_ID || gym.unidad === "kg" && /navy|technogym/i.test(String(gym.nombre || "") + String(gym.marca || ""))));
}

export function saltoKg(exId) {
  return SALTO_NAVY_KG[exId] || SALTO_NAVY_DEFAULT_KG;
}

export function topeKg(exId) {
  return TOPE_NAVY_KG[exId] || null;
}

function red(n) {
  const x = Math.round((Number(n) || 0) * 1000) / 1000;
  return Object.is(x, -0) ? 0 : x;
}

export function aKg(w, u) {
  const n = Number(w) || 0;
  return u === "kg" ? n : n * LB2KG;
}

export function desdeKg(kg, u) {
  const n = Number(kg) || 0;
  return u === "kg" ? n : n / LB2KG;
}

function unidadDe(ex) {
  return ex && ex.u === "kg" ? "kg" : "lb";
}

export function alSalto(kg, step) {
  const s = Number(step) > 0 ? Number(step) : SALTO_NAVY_DEFAULT_KG;
  const n = Number(kg) || 0;
  if (!(n > 0)) return 0;
  return red(Math.max(0, Math.round(n / s) * s));
}

/* Doble progresión en kg. En el tope no sube el peso: sube reps hasta 15. */
export function siguienteEnStack(wKg, r, ex) {
  const step = saltoKg(ex && ex.id);
  const cap = topeKg(ex && ex.id);
  const lo = ex && ex.rng ? Number(ex.rng[0]) || 0 : 0;
  const hi = ex && ex.rng ? Number(ex.rng[1]) || lo : lo;
  let w = alSalto(wKg, step);
  if (cap && w > cap) w = cap;
  const alTope = !!(cap && w >= cap - 0.01);
  const R = Number(r) || 0;
  if (alTope && R >= 12) return { wv: cap, r: Math.min(REPS_EN_TOPE, R >= REPS_EN_TOPE ? REPS_EN_TOPE : R + 1) };
  if (!alTope && R >= hi) {
    const next = alSalto(w + step, step);
    const wv = cap ? Math.min(cap, next) : next;
    return { wv, r: lo };
  }
  if (R >= lo) return { wv: w, r: Math.min(alTope ? REPS_EN_TOPE : hi, R + 1) };
  return { wv: w, r: R };
}

function empacar(base, wv, ex) {
  const uN = unidadDe(ex);
  return { ...base, w: red(desdeKg(wv, uN)), wv: red(wv), u: "kg" };
}

/* Ajusta un plan ya calculado al salto y al tope. w de entrada está en la unidad del ejercicio. */
export function ajustarAlStack(sets, ex, gym) {
  if (!esNavy(gym) || !ex || !sets) return sets;
  const tipo = ex.type || "";
  if (tipo === "body" || tipo === "time" || tipo === "band") return sets;
  const uN = unidadDe(ex);
  return sets.map((s) => {
    if (!s || !(Number(s.w) > 0)) return s;
    const kg = s.u === "kg" && s.wv != null ? Number(s.wv) : aKg(s.w, s.u || uN);
    let wv = alSalto(kg, saltoKg(ex.id));
    const cap = topeKg(ex.id);
    if (cap && wv > cap) wv = cap;
    return empacar(s, wv, ex);
  });
}

/* El plan de Navy, a partir de las series de la última sesión (unidad nativa). */
export function planEnStack(prevSets, ex, gym) {
  if (!esNavy(gym) || !ex) return null;
  const tipo = ex.type || "";
  if (tipo === "body" || tipo === "time" || tipo === "band") return null;
  const uN = unidadDe(ex);
  const filas = (prevSets || []).filter((p) => p && (Number(p[0] || p.w) > 0));
  if (!filas.length) return null;
  const pesos = filas.map((p) => aKg(Array.isArray(p) ? p[0] : p.w, uN));
  const reps = filas.map((p) => Number(Array.isArray(p) ? p[1] : p.r) || 0);
  const mismo = pesos.every((w) => Math.abs(w - pesos[0]) < 0.2);
  const baseW = mismo ? pesos[0] : null;
  const baseR = mismo ? Math.min(...reps) : null;
  const uno = mismo ? siguienteEnStack(baseW, baseR, ex) : null;
  return filas.map((p, i) => {
    const sig = uno || siguienteEnStack(pesos[i], reps[i], ex);
    return empacar({ r: sig.r, f: true }, sig.wv, ex);
  });
}

function vistoConvertido(n) {
  return Math.round((Number(n) || 0) * 2) / 2;
}

export function verPeso(set, ex, viewU) {
  const vu = viewU === "kg" ? "kg" : "lb";
  if (set && set.wv != null && (set.u === "kg" || set.u === "lb")) {
    if (set.u === vu) return red(set.wv);
    const conv = set.u === "lb" ? Number(set.wv) * LB2KG : Number(set.wv) / LB2KG;
    return vistoConvertido(conv);
  }
  const nu = unidadDe(ex);
  const w = Number(set && set.w) || 0;
  if (!(w > 0)) return 0;
  if (nu === vu) return red(w);
  const conv = nu === "lb" ? w * LB2KG : w / LB2KG;
  return vistoConvertido(conv);
}

/* El porcentaje de la pausa se aplica en kg y después cae al salto y al tope.
   Null si este gym no usa el stack (la pausa en lb sigue en pausa.js). */
export function aplicarPausaEnStack(sets, ex, gym, pct) {
  if (!esNavy(gym) || !ex || !sets) return null;
  const tipo = ex.type || "";
  if (tipo === "body" || tipo === "time" || tipo === "band") return null;
  const factor = Number(pct);
  const f = factor > 0 && factor <= 1 ? factor : 1;
  const uN = unidadDe(ex);
  const scaled = sets.map((s) => {
    if (!s || !(Number(s.w) > 0)) return s;
    const kg = s.u === "kg" && s.wv != null ? Number(s.wv) : aKg(Number(s.w), s.u || uN);
    return empacar({ ...s }, kg * f, ex);
  });
  return ajustarAlStack(scaled, ex, gym);
}

export function anotarPeso(typed, viewU, cur, ex) {
  const vu = viewU === "kg" ? "kg" : "lb";
  const n = Number(typed);
  if (!(n >= 0)) return { w: 0 };
  if (cur && cur.wv != null && cur.u === vu && Math.abs(n - Number(cur.wv)) < 0.06) {
    return { w: cur.w, wv: cur.wv, u: cur.u };
  }
  const uN = unidadDe(ex);
  if (vu === "kg") return { w: red(desdeKg(n, uN)), wv: red(n), u: "kg" };
  if (vu === uN) return { w: n, wv: n, u: vu };
  return { w: n, wv: n, u: vu };
}
