/* Al cerrar, si dice que sí, propone dos ejercicios de ese día
   que no cupieron en la hora. El peso sale del catálogo (lo que ya
   usa), en dos series. Nada con carga axial. */

import { DAYS } from "./dias.js";
import { esCargaAxial } from "./gyms.js";

export const EXTRAS_IDS = {
  A: ["a4", "a7"],
  B: ["b8", "b11"],
  C: ["c6", "c10"],
};

export function extrasDelDia(dayId) {
  const day = DAYS[dayId];
  const ids = EXTRAS_IDS[dayId] || [];
  if (!day) return [];
  const byId = Object.fromEntries(day.ex.map((e) => [e.id, e]));
  return ids.map((id) => {
    const src = byId[id];
    if (!src) return null;
    const n = 2;
    const base = (src.prev || []).map((p) => p.slice());
    const seed = base[0] || [0, (src.rng && src.rng[0]) || 8];
    const prev = [];
    for (let i = 0; i < n; i++) prev.push((base[i] || seed).slice());
    return { ...src, nSets: n, maxSets: n, extra: true, prev };
  }).filter(Boolean);
}

/* El siguiente que todavía no está en la sesión. */
export function siguienteExtra(dayId, presentes) {
  const ya = new Set(presentes || []);
  return extrasDelDia(dayId).find((ex) => ex && !ya.has(ex.id)) || null;
}

export function agregarExtra(presentes, dayId) {
  const lista = Array.isArray(presentes) ? presentes.slice() : [];
  const next = siguienteExtra(dayId, lista);
  if (!next) return lista;
  return lista.concat(next.id);
}

export function quitarExtra(presentes, id) {
  return (presentes || []).filter((x) => x !== id);
}

/* Un log del extra solo se queda si marcó al menos una serie.
   «Hoy normal» no arrastra esos ejercicios. */
export function logsDeCierre(logs, dayId, conExtra) {
  const next = { ...(logs || {}) };
  for (const ex of extrasDelDia(dayId)) {
    const l = next[ex.id];
    const hecho = !!(l && Array.isArray(l.sets) && l.sets.some((s) => s && s.done));
    if (!conExtra || !hecho) delete next[ex.id];
  }
  return next;
}

export function textoAxial(ex) {
  return [ex && ex.n, ...((ex && ex.cues) || []), ex && ex.alt && ex.alt.n, ...((ex && ex.alt && ex.alt.cues) || [])].join(" ");
}

export function extraCargaAxial(ex) {
  return esCargaAxial(textoAxial(ex));
}
