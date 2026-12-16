/* Guardar sesiones sin perder las anteriores.
   estado.datos en Supabase guarda el JSON de gymu_history_v1 y gymu_trote_v1.
   No borra filas ni reescribe una sesión que ya está. */

import { sesionDuplicada, firmaLogs } from "./firmaLogs.js";

export const HIST_KEY = "gymu_history_v1";
export const TROTE_KEY = "gymu_trote_v1";

function parseJson(v) {
  if (v == null || v === "") return null;
  if (typeof v === "object") return v;
  try { return JSON.parse(v); } catch { return null; }
}

function diaCivil(s) {
  return String((s && s.date) || "").slice(0, 10);
}

export function anexarSesion(hist, sesion) {
  const list = Array.isArray(hist) ? hist.slice() : [];
  if (!sesion) return { hist: list, duplicada: false, recien: false };
  if (sesionDuplicada(list, sesion)) {
    const dia = diaCivil(sesion);
    const recien = list.some((s) => s && s.day === sesion.day && diaCivil(s) === dia && firmaLogs(s.logs) === firmaLogs(sesion.logs));
    return { hist: list, duplicada: true, recien };
  }
  return { hist: [...list, sesion], duplicada: false, recien: false };
}

export function escribirLocal(storage, key, value) {
  const s = JSON.stringify(value);
  storage.setItem("trk_" + key, s);
  return s;
}

export function leerLocal(storage, key) {
  const raw = storage.getItem("trk_" + key);
  if (raw == null || raw === "") return null;
  return JSON.parse(raw);
}

/* Lo que va en el POST a estado: el cache completo, con el historial en texto. */
export function payloadEstado(usuario, datos, actualizado) {
  return {
    usuario,
    datos: { ...(datos || {}) },
    actualizado: actualizado || new Date().toISOString(),
  };
}

export function cacheCon(cache, key, value) {
  return { ...(cache || {}), [key]: JSON.stringify(value) };
}

function claveSesion(s) {
  return diaCivil(s) + "|" + (s.day || "") + "|" + (s.savedAt || "") + "|" + firmaLogs(s.logs);
}

/* Une sin tirar sesiones que solo están en un lado. */
export function fusionarHistorial(nube, local) {
  const a = parseJson(nube);
  const b = parseJson(local);
  const out = [];
  const seen = new Set();
  const add = (s) => {
    if (!s || typeof s !== "object") return;
    const k = claveSesion(s);
    if (seen.has(k)) return;
    seen.add(k);
    out.push(s);
  };
  (Array.isArray(a) ? a : []).forEach(add);
  (Array.isArray(b) ? b : []).forEach(add);
  out.sort((x, y) => diaCivil(x).localeCompare(diaCivil(y)) || String(x.savedAt || "").localeCompare(String(y.savedAt || "")));
  return out;
}

export function fusionarTrote(nube, local) {
  const a = parseJson(nube) || {};
  const b = parseJson(local) || {};
  const runs = [];
  const ids = new Set();
  [...(Array.isArray(a.runs) ? a.runs : []), ...(Array.isArray(b.runs) ? b.runs : [])].forEach((r) => {
    if (!r || r.id == null || ids.has(r.id)) return;
    ids.add(r.id);
    runs.push(r);
  });
  const weeks = { ...(b.weeks || {}) };
  Object.entries(a.weeks || {}).forEach(([wk, slots]) => {
    weeks[wk] = { ...(weeks[wk] || {}), ...(slots || {}) };
  });
  return { ...b, ...a, runs, weeks, assign: { ...(b.assign || {}), ...(a.assign || {}) } };
}

export function fusionarDatos(nube, local) {
  const n = nube && typeof nube === "object" ? nube : {};
  const l = local && typeof local === "object" ? local : {};
  const datos = { ...l, ...n };
  if (n[HIST_KEY] != null || l[HIST_KEY] != null) datos[HIST_KEY] = JSON.stringify(fusionarHistorial(n[HIST_KEY], l[HIST_KEY]));
  if (n[TROTE_KEY] != null || l[TROTE_KEY] != null) datos[TROTE_KEY] = JSON.stringify(fusionarTrote(n[TROTE_KEY], l[TROTE_KEY]));
  return datos;
}

export function historialCrece(nube, fusionado) {
  const antes = fusionarHistorial(nube, null);
  const despues = fusionarHistorial(fusionado, null);
  return despues.length > antes.length;
}

export function idSesionNube(usuario, sesion) {
  const dia = diaCivil(sesion);
  const marca = String((sesion && (sesion.savedAt || sesion.date)) || "");
  return String(usuario || "") + "|" + dia + "|" + ((sesion && sesion.day) || "") + "|" + marca;
}
