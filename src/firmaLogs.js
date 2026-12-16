/* Huella de los logs hechos, sin fecha ni nota.
   Sirve para no volver a guardar la misma sesión y para no contarla dos veces. */

function comoLog(l) {
  if (Array.isArray(l)) return { v: "main", sets: l };
  if (!l || typeof l !== "object") return { v: "main", sets: [] };
  return l;
}

export function firmaLogs(logs) {
  const keys = Object.keys(logs || {}).filter((k) => k !== "_extras").sort();
  const parts = [];
  keys.forEach((id) => {
    const l = comoLog(logs[id]);
    const sets = (l.sets || [])
      .filter((s) => s && s.done)
      .map((s) => [Number(s.w) || 0, Number(s.r) || 0, s.f === false ? 0 : 1].join(":"))
      .join(",");
    if (!sets) return;
    parts.push(id + "@" + (l.v || "main") + "=" + sets);
  });
  return parts.join("|");
}

export function logsRepetidos(hist, logs) {
  const f = firmaLogs(logs);
  if (!f) return false;
  return (hist || []).some((s) => s && firmaLogs(s.logs) === f);
}

function diaCivil(s) {
  return String((s && s.date) || "").slice(0, 10);
}

/* Un segundo toque el mismo día, con los mismos números, no se vuelve a guardar.
   Otra fecha con los mismos pesos sí es otra sesión. */
export function sesionDuplicada(hist, sesion) {
  const f = firmaLogs(sesion && sesion.logs);
  const dia = diaCivil(sesion);
  if (!f || !dia) return false;
  return (hist || []).some((s) => s && s.day === sesion.day && diaCivil(s) === dia && firmaLogs(s.logs) === f);
}

/* Dos guardados idénticos del mismo día cuentan una vez.
   La misma carga semanas después se queda: es la última sesión de verdad. */
export function sinCopias(hist) {
  const seen = new Set();
  const out = [];
  (hist || []).forEach((s) => {
    if (!s) return;
    const f = firmaLogs(s.logs);
    const k = f ? diaCivil(s) + "#" + (s.day || "") + "#" + f : "";
    if (k && seen.has(k)) return;
    if (k) seen.add(k);
    out.push(s);
  });
  return out;
}
