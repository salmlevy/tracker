/* aplicarEmpuje sube una sesión si alguien lo llama a propósito.
   La pregunta “¿Hoy quieres meterle más?” va al final y no usa esto:
   el sí propone extras y el volumen de la rutina no cambia. */

import { sessionHasWork } from "./regreso.js";
import { esSinGym } from "./sinGym.js";

export const PREGUNTA_EMPUJE = "¿Hoy quieres meterle más?";
export const OPCION_SI = "Sí";
export const OPCION_NORMAL = "No";

function enSalto(w, step) {
  const n = Number(w) || 0;
  const s = Number(step) > 0 ? Number(step) : 5;
  if (!(n > 0)) return 0;
  return Math.max(0, Math.round(n / s) * s);
}

/* Copia las series y, si hace falta, suma un extra chico.
   serieExtra solo en un ejercicio de la sesión, y solo si ya iba al tope
   y todavía cabe una serie (máximo 4) para no alargar el día. */
export function aplicarEmpuje(sets, ex, opts) {
  const o = opts || {};
  const list = (sets || []).map((s) => ({ ...s }));
  if (!o.si || !list.length || (ex && ex.warm)) return list;
  const step = ex && Number(ex.step) > 0 ? Number(ex.step) : 5;
  const hi = ex && ex.rng && ex.rng.length > 1 ? Number(ex.rng[1]) : null;
  const type = (ex && ex.type) || "weight";
  const bumpR = type === "time" ? 5 : 1;
  const alTope = hi != null && list.every((s) => (Number(s.r) || 0) >= hi);
  if (!alTope) {
    return list.map((s) => {
      const r = (Number(s.r) || 0) + bumpR;
      return { ...s, r: hi != null ? Math.min(hi, r) : r };
    });
  }
  if (o.serieExtra && list.length < 4) return [...list, { ...list[list.length - 1] }];
  if (type === "assist") {
    return list.map((s) => ({ ...s, w: Math.max(step, enSalto((Number(s.w) || 0) - step, step)) }));
  }
  if (type === "weight" && list.some((s) => (Number(s.w) || 0) > 0)) {
    return list.map((s) => ({ ...s, w: enSalto((Number(s.w) || 0) + step, step) }));
  }
  return list.map((s, i) => (i === 0 ? { ...s, r: (Number(s.r) || 0) + bumpR } : s));
}

/* La última sesión de ese día, si al cerrarla dijo que sí. */
export function empujePendiente(hist, dayId) {
  const list = (hist || []).filter((s) => s && s.day === dayId && !esSinGym(s) && sessionHasWork(s));
  if (!list.length) return false;
  const orden = list.slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  return orden[orden.length - 1].empuje === true;
}

/* La doble progresión no lee la pregunta: solo el peso y las reps hechas.
   El extra se suma después, y solo en la sesión que sigue a un sí. */
export function empujeNoEntraEnProgresion(paso) {
  return typeof paso === "function" && paso.length <= 3;
}
