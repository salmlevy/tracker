/* Regreso tras una pausa de gym. No borra marcas ni reescribe el historial.
   Solo baja la carga sugerida y la va subiendo.

   Menos de 7 días: nada, sigue la doble progresión.
   7 a 14 días: −12% (entre 10 y 15) solo la primera sesión de vuelta.
   15 a 28 días: −22% (entre 20 y 25) y sube en 4 sesiones.
   Más de 28 días: baja más al entrar y recupera en 6 sesiones (unas 2 a 3 semanas).

   Las sesiones ya guardadas sin esta marca no se tratan como descarga. */

import { dateKey, daysBetween, doneSetsOf, roundToStep } from "./regreso.js";
import { historialReal } from "./planDia.js";

/* Dos semanas sin ese ejercicio: no subir. Varias semanas (21 días): bajar un poco. */
export const HUECO_SIN_SUBIR = 14;
export const HUECO_BAJAR = 21;

export function frenoPorHueco(dias) {
  const g = Number(dias);
  if (!(g >= HUECO_SIN_SUBIR)) return null;
  if (g >= HUECO_BAJAR) return { subir: false, pct: 0.9 };
  return { subir: false, pct: 1 };
}

/* null = el plan que ya creció se queda. Si hay hueco, estos sets son los de la última sesión, sin subida. */
export function aplicarHuecoAlPlan(sets, ex, dias, pausaActiva) {
  const freno = frenoPorHueco(dias);
  if (!freno) return null;
  const base = (sets || []).map((s) => ({ ...s }));
  if (pausaActiva || !(freno.pct < 0.999)) return base;
  return aplicarPausa(base, ex, freno.pct);
}

export function planPausa(gapDays) {
  const g = Number(gapDays);
  if (!(g >= 7)) return null;
  if (g <= 14) return { tramo: "semana", pasos: [0.88] };
  if (g <= 28) return { tramo: "quincena", pasos: [0.78, 0.86, 0.93, 1] };
  const inicio = g > 56 ? 0.6 : 0.7;
  const n = 6;
  const pasos = [];
  for (let i = 0; i < n; i++) pasos.push(Math.round((inicio + (1 - inicio) * (i / (n - 1))) * 100) / 100);
  pasos[pasos.length - 1] = 1;
  return { tramo: "largo", pasos };
}

export function esReducida(session) {
  const p = session && session.pausa;
  return !!(p && Number(p.pct) > 0 && Number(p.pct) < 0.999);
}

function workGym(hist, timeZone) {
  return historialReal(hist).slice().sort((a, b) => {
    const da = dateKey(a.date, timeZone);
    const db = dateKey(b.date, timeZone);
    if (da < db) return -1;
    if (da > db) return 1;
    return 0;
  });
}

function vacio() {
  return { activo: false, gapDays: null, pct: 1, paso: 0, pasos: [], tramo: "", baselineDate: null, titulo: "", cuerpo: "" };
}

export function mensajePausa(gapDays, tramo, pct) {
  const d = Math.max(0, Math.round(Number(gapDays) || 0));
  const dias = d + (d === 1 ? " día" : " días");
  if (tramo === "semana") {
    return {
      titulo: "Volvemos suave",
      cuerpo: "Hace " + dias + " del último gym. Hoy el peso va un poco más bajo. La siguiente sesión ya sigue normal. Tus marcas siguen guardadas.",
    };
  }
  if (Number(pct) >= 0.999) {
    return {
      titulo: "Ya casi en lo de antes",
      cuerpo: "Hace " + dias + " que retomaste. Hoy el peso vuelve al de tu última sesión completa. Tus marcas siguen guardadas.",
    };
  }
  if (tramo === "quincena") {
    return {
      titulo: "Vamos de a poco",
      cuerpo: "Hace " + dias + ". Hoy la carga es más amable y en estas sesiones la vas subiendo. Nada se borró.",
    };
  }
  return {
    titulo: "Retorno con calma",
    cuerpo: "Pasó un buen rato (" + dias + "). Empezamos con menos peso y lo recuperamos en las próximas sesiones. Tus marcas siguen ahí.",
  };
}

/* Estado de hoy. No muta hist. */
export function estadoPausa(hist, today, timeZone) {
  const sessions = workGym(hist, timeZone);
  const todayK = dateKey(today, timeZone);
  if (!sessions.length || !todayK) return vacio();
  const snap = JSON.stringify(hist);

  let i = sessions.length - 1;
  const cola = [];
  while (i >= 0 && esReducida(sessions[i])) {
    cola.unshift(sessions[i]);
    i -= 1;
  }
  const base = i >= 0 ? sessions[i] : null;
  const baseDate = base ? dateKey(base.date, timeZone) : null;

  const armar = (gap, paso, program, baselineDate) => {
    const idx = Math.max(0, paso || 0);
    if (!program || idx >= program.pasos.length) {
      return { ...vacio(), gapDays: gap, baselineDate, activo: false };
    }
    const pct = program.pasos[idx];
    const msg = mensajePausa(gap, program.tramo, pct);
    return {
      activo: true,
      gapDays: gap,
      pct,
      paso: idx,
      pasos: program.pasos,
      tramo: program.tramo,
      baselineDate,
      titulo: msg.titulo,
      cuerpo: msg.cuerpo,
      timeZone: timeZone || "",
    };
  };

  if (cola.length) {
    const primero = dateKey(cola[0].date, timeZone);
    const ultimo = dateKey(cola[cola.length - 1].date, timeZone);
    const gapAbrio = baseDate ? daysBetween(baseDate, primero, timeZone) : 0;
    const gapHoy = daysBetween(ultimo, todayK, timeZone);
    if (gapHoy >= 7) {
      const out = armar(gapHoy, 0, planPausa(gapHoy), baseDate);
      if (JSON.stringify(hist) !== snap) throw new Error("estadoPausa mutó el historial");
      return out;
    }
    const guardado = Number(cola[0].pausa && cola[0].pausa.gapDays) || gapAbrio;
    const program = planPausa(guardado >= 7 ? guardado : 7);
    const out = armar(guardado, cola.length, program, baseDate);
    if (JSON.stringify(hist) !== snap) throw new Error("estadoPausa mutó el historial");
    return out;
  }

  const last = dateKey(sessions[sessions.length - 1].date, timeZone);
  const gap = daysBetween(last, todayK, timeZone);
  const out = gap >= 7 ? armar(gap, 0, planPausa(gap), last) : { ...vacio(), gapDays: gap, baselineDate: last };
  if (JSON.stringify(hist) !== snap) throw new Error("estadoPausa mutó el historial");
  return out;
}

/* Quita solo las descargas marcadas por esta app. El resto del historial sigue. */
export function histParaProgresion(hist, timeZone) {
  const list = hist || [];
  const skip = new Set();
  list.forEach((s) => {
    if (!esReducida(s)) return;
    const k = dateKey(s.date, timeZone);
    if (k) skip.add(k + ":" + (s.day || ""));
  });
  if (!skip.size) return list;
  return list.filter((s) => !skip.has(dateKey(s && s.date, timeZone) + ":" + ((s && s.day) || "")));
}

export function seriesBase(hist, exId, v, baselineDate, timeZone) {
  const cut = dateKey(baselineDate, timeZone);
  if (!cut) return null;
  const sessions = workGym(hist, timeZone).filter((s) => {
    if (esReducida(s)) return false;
    const d = dateKey(s.date, timeZone);
    return d && d <= cut;
  });
  for (let i = sessions.length - 1; i >= 0; i--) {
    const sets = doneSetsOf(sessions[i], exId, v);
    if (sets.length) return sets.map((s) => ({ w: s.w, r: s.r }));
  }
  return null;
}

export function aplicarPausa(sets, ex, pct) {
  const step = ex && Number(ex.step) > 0 ? Number(ex.step) : 5;
  const p = Number(pct);
  const factor = p > 0 && p <= 1 ? p : 1;
  const type = (ex && ex.type) || "weight";
  return (sets || []).map((s) => {
    const w = Number(s.w) || 0;
    const r = Number(s.r) || 0;
    if (type === "assist") {
      const extra = factor >= 0.9 ? 1 : factor >= 0.75 ? 1 : factor >= 0.65 ? 2 : 3;
      return { w: roundToStep(w + extra * step, step), r };
    }
    if (type === "time" || type === "body" || type === "band" || !(w > 0)) {
      return { w: 0, r: Math.max(1, Math.round(r * factor)) };
    }
    return { w: roundToStep(w * factor, step), r };
  });
}

export function marcaPausa(estado) {
  if (!estado || !estado.activo) return null;
  return { tramo: estado.tramo, pct: estado.pct, paso: estado.paso, gapDays: estado.gapDays };
}
