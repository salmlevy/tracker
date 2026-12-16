/* Plan, días y marcas a partir del historial real.
   No usa el prefer de gymu_regreso_v1 ni sesiones de otro gym.
   No reescribe datos. */

import { ORDER } from "./dias.js";
import { sinCopias } from "./firmaLogs.js";
import { HABITUAL_ID, TECHNOGYM_ID, gymAtribuido } from "./gyms.js";
import { aKg } from "./equipo.js";
import { dateKey, daysBetween, sessionHasWork } from "./regreso.js";
import { esSinGym } from "./sinGym.js";

export function historialReal(hist) {
  const ordered = (hist || []).filter(Boolean).slice().sort((a, b) => String(a.date || "").localeCompare(String(b.date || "")));
  return sinCopias(ordered).filter((s) => sessionHasWork(s) && !esSinGym(s));
}

export function ultimaSesion(hist, dayId) {
  const list = historialReal(hist).filter((s) => !dayId || s.day === dayId);
  return list.length ? list[list.length - 1] : null;
}

/* Día civil de la última vez que ese ejercicio quedó hecho, en ese día.
   Cuenta la variante y la principal: si lo hizo de otra forma, no es un hueco. */
export function fechaUltimoHecho(hist, dayId, exId, timeZone) {
  const rows = historialReal(hist);
  for (let i = rows.length - 1; i >= 0; i--) {
    const s = rows[i];
    if (dayId && s.day !== dayId) continue;
    const l = s.logs && s.logs[exId];
    if (!l || Array.isArray(l)) continue;
    const sets = Array.isArray(l.sets) ? l.sets : (Array.isArray(l) ? l : []);
    const hecho = sets.some((x) => x && x.done && ((Number(x.w) || 0) > 0 || (Number(x.r) || 0) > 0));
    if (!hecho) continue;
    const dia = dateKey(s.date, timeZone);
    if (dia) return dia;
  }
  return "";
}

export function diasDesdeEjercicio(hist, dayId, exId, hoy, timeZone) {
  const fecha = fechaUltimoHecho(hist, dayId, exId, timeZone);
  const hasta = dateKey(hoy, timeZone);
  if (!fecha || !hasta) return null;
  return daysBetween(fecha, hasta, timeZone);
}

/* A → B → C, según la última sesión hecha. Sin historial, empieza en A. */
export function diaQueToca(hist) {
  const last = ultimaSesion(hist);
  const i = ORDER.indexOf(last && last.day);
  if (i < 0) return ORDER[0];
  return ORDER[(i + 1) % ORDER.length];
}

export function diasDesde(hist, today, dayId, timeZone) {
  const s = ultimaSesion(hist, dayId);
  if (!s) return null;
  const a = dateKey(s.date, timeZone);
  const b = dateKey(today, timeZone);
  if (!a || !b) return null;
  return daysBetween(a, b, timeZone);
}

function cerca(a, b, tol) {
  return Math.abs((Number(a) || 0) - b) <= (tol == null ? 0.25 : tol);
}

/* Registros que no sirven de base. El JSON guardado no se toca. */
export function serieDudosa(sesion, exId, set, index) {
  const dia = String((sesion && sesion.date) || "").slice(0, 10);
  const w = Number(set && set.w) || 0;
  if (dia === "2026-11-18" && exId === "c3" && index === 2 && (cerca(w, 126.02, 0.05) || cerca(aKg(w, "lb"), 57.2, 0.35))) return true;
  if (dia === "2026-11-10" && exId === "c2" && (cerca(w, 62.5, 0.05) || cerca(aKg(w, "lb"), 62.5, 0.4))) return true;
  if (dia === "2026-11-06" && exId === "a1" && index === 2 && cerca(w, 160, 0.05)) return true;
  return false;
}

export function sesionEsEw(sesion, gyms) {
  if (!sesion) return false;
  const id = gymAtribuido(sesion, gyms);
  if (id === TECHNOGYM_ID) return false;
  if (id && id !== HABITUAL_ID) return false;
  const blob = JSON.stringify(sesion.note || "") + " " + JSON.stringify(sesion.logs || {});
  if (/technogym|\bnavy\b/i.test(blob)) return false;
  return true;
}

const score = (w, r) => ((Number(w) || 0) > 0 ? Number(w) * (1 + (Number(r) || 0) / 30) : Number(r) || 0);

/* Ids cuya mejor serie de hoy supera la mejor serie previa del mismo gym. */
export function marcasDeSesion(sesion, hist, gymId, gyms, leer) {
  if (!sesion || !sesion.logs) return [];
  const previas = historialReal(hist).filter((s) => s !== sesion && String(s.date || "") < String(sesion.date || ""));
  const out = [];
  Object.keys(sesion.logs).forEach((id) => {
    if (id === "_extras") return;
    const l = sesion.logs[id];
    if (!l || !l.sets) return;
    const v = l.v || "main";
    let mejorHoy = 0;
    l.sets.forEach((set, i) => {
      if (!set || !set.done || serieDudosa(sesion, id, set, i)) return;
      const w = leer ? leer(id, v, sesion, set.w) : Number(set.w) || 0;
      mejorHoy = Math.max(mejorHoy, score(w, set.r));
    });
    if (!(mejorHoy > 0)) return;
    let mejorAntes = 0;
    previas.forEach((s) => {
      const pl = s.logs && s.logs[id];
      if (!pl || !pl.sets) return;
      if ((pl.v || "main") !== v) return;
      pl.sets.forEach((set, i) => {
        if (!set || !set.done || serieDudosa(s, id, set, i)) return;
        if (gymId && gyms) {
          const gid = set.gymId || gymAtribuido(s, gyms);
          if (gid && gid !== gymId) return;
          if (!gid && gymId !== HABITUAL_ID && sesionEsEw(s, gyms)) return;
        }
        const w = leer ? leer(id, v, s, set.w) : Number(set.w) || 0;
        mejorAntes = Math.max(mejorAntes, score(w, set.r));
      });
    });
    if (mejorHoy > mejorAntes + 0.01) out.push(id);
  });
  return out;
}
