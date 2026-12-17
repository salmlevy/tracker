/* Aclara si el número es de cada lado o de los dos juntos.
   No cambia el peso, las reps ni la unidad: solo el texto. */

function textoDe(ex) {
  return [ex && ex.n, ex && ex.lbl, ...((ex && ex.cues) || [])].filter(Boolean).join(" \n ");
}

function esPorLado(ex) {
  const blob = textoDe(ex);
  if (/×\s*(lado|mano|pierna)|\/\s*lado|por lado|una pierna|un brazo|1 pierna/i.test(blob)) return true;
  if (/plancha lateral|pallof|zancada|bird-dog|dead-bug|rotaci[oó]n externa|rotaci[oó]n interna|curl martillo|curl inclinado|remo mancuerna/i.test(blob)) return true;
  if (/del otro lado/i.test(blob)) return true;
  return false;
}

export function aclaracionExtremidad(ex) {
  if (!ex) return "";
  const tiempo = ex.type === "time" || /segundo/i.test(String(ex.lbl || ""));
  if (esPorLado(ex)) {
    if (tiempo) return "De cada lado: el tiempo es de cada lado.";
    if (ex.type === "body") return "De cada lado: las reps son de cada lado.";
    return "De cada lado: el peso y las reps son de cada lado.";
  }
  if (tiempo) return "En los dos lados: el tiempo es de la postura, no de cada lado.";
  if (ex.type === "body" || ex.type === "assist" || ex.type === "band") return "En los dos lados.";
  return "En los dos lados: el peso es de los dos juntos.";
}
