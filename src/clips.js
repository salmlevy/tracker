/* Silent looping movement clip (Hevy-style). Prefer /previews/{id}.gif|mp4, else jsDelivr GIF. */
export const CLIPS_CDN = "https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/";
export const CLIPS = {
  a1: "pectorals/lever-chest-press.gif",
  "a1~alt": "pectorals/dumbbell-bench-press.gif",
  a2: "pectorals/lever-seated-fly.gif",
  "a2~alt": "pectorals/cable-middle-fly.gif",
  a3: "delts/lever-military-press.gif", // seated plate-loaded machine (TRUE), not standing landmine
  "a3~alt": "delts/dumbbell-arnold-press.gif",
  a4: "delts/dumbbell-front-raise.gif",
  "a4~alt": "delts/cable-front-raise.gif",
  /* 20 dic 2026, Navy: la foto es la máquina Technogym de elevación lateral
     sentado (almohadillas en los brazos), no mancuernas. El peso en pantalla no cambia.
     https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/delts/lever-lateral-raise.gif */
  a5: "delts/lever-lateral-raise.gif",
  "a5~alt": "delts/cable-one-arm-lateral-raise.gif",
  a6: "pectorals/barbell-incline-bench-press.gif",
  "a6~alt": "pectorals/lever-incline-chest-press.gif",
  a7: "/previews/a7.gif",
  "a7~alt": "pectorals/dumbbell-fly.gif",
  /* 12 nov: el peso es el total de las dos mancuernas, no una barra EZ. */
  a8: "triceps/dumbbell-lying-triceps-extension.gif",
  "a8~alt": "triceps/dumbbell-seated-triceps-extension.gif",
  a9: "triceps/cable-pushdown-with-rope-attachment.gif",
  "a9~alt": "triceps/dumbbell-kickback.gif",
  a14: "triceps/cable-overhead-triceps-extension-rope-attachment.gif",
  "a14~alt": "triceps/dumbbell-seated-triceps-extension.gif",
  a10: "pectorals/assisted-chest-dip-kneeling.gif",
  "a10~alt": "triceps/bench-dip-knees-bent.gif",
  a11: "pectorals/kneeling-push-up-male.gif",
  "a11~alt": "pectorals/push-up.gif",
  b1: "lats/cable-pulldown.gif",
  "b1~alt": "lats/cable-straight-arm-pulldown-with-rope.gif",
  b2: "upper-back/cable-seated-row.gif",
  "b2~alt": "upper-back/lever-seated-row.gif",
  b3: "upper-back/dumbbell-one-arm-bent-over-row.gif",
  "b3~alt": "upper-back/cable-one-arm-bent-over-row.gif",
  b4: "upper-back/dumbbell-incline-row.gif",
  "b4~alt": "upper-back/dumbbell-reverse-grip-incline-bench-one-arm-row.gif",
  b5: "lats/lever-assisted-chin-up.gif",
  "b5~alt": "lats/assisted-standing-chin-up.gif",
  b10: "lats/assisted-pull-up.gif",
  "b10~alt": "lats/band-assisted-pull-up.gif",
  b6: "biceps/ez-barbell-curl.gif",
  "b6~alt": "biceps/cable-curl.gif",
  b7: "biceps/dumbbell-hammer-curl.gif",
  "b7~alt": "biceps/cable-hammer-curl-with-rope.gif",
  b8: "biceps/dumbbell-incline-curl.gif",
  "b8~alt": "biceps/dumbbell-concentration-curl.gif",
  b9: "/previews/b9.gif",
  "b9~alt": "abs/dead-bug.gif",
  b11: "spine/hyperextension.gif",
  "b11~alt": "spine/lever-back-extension.gif",
  /* Prensa horizontal, sentado, empuje hacia adelante. El catálogo no tiene
     la de dos piernas; esta es la misma máquina con una pierna.
     ExerciseGymGifsDB v1.1.0, el repo solo organiza los GIF de sus autores. */
  c1: "glutes/lever-horizontal-one-leg-press.gif",
  "c1~alt": "glutes/sled-45-degrees-one-leg-press.gif",
  /* 16 dic 2026: la foto de la máquina es curl femoral sentado, no tumbado.
     https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/hamstrings/lever-seated-leg-curl.gif */
  c2: "hamstrings/lever-seated-leg-curl.gif",
  "c2~alt": "hamstrings/standing-single-leg-curl.gif",
  c3: "quads/lever-leg-extension.gif",
  "c3~alt": "quads/resistance-band-leg-extension.gif",
  /* El catálogo no tiene hip thrust en máquina. El puente en banco no carga la columna. */
  c4: "glutes/glute-bridge-two-legs-on-bench-male.gif",
  "c4~alt": "glutes/low-glute-bridge-on-floor.gif",
  c5: "abductors/lever-seated-hip-abduction.gif",
  "c5~alt": "abductors/side-hip-abduction.gif",
  c6: "adductors/lever-seated-hip-adduction.gif",
  "c6~alt": "adductors/cable-hip-adduction.gif",
  c7: "/previews/c7.gif",
  "c7~alt": "abs/cable-kneeling-crunch.gif",
  /* 16 nov: pantorrilla en la prensa, las dos piernas. No es el calf sentado ni una sola pierna. */
  c8: "calves/lever-seated-squat-calf-raise-on-leg-press-machine.gif",
  "c8~alt": "calves/lever-standing-calf-raise.gif",
  /* No hay en el catálogo una extensión de cadera de pie con la otra pierna
     solo en el piso. El de palanca es arrodillado. Se deja el video local. */
  c11: "/previews/c11.mp4",
  "c11~alt": "glutes/cable-standing-hip-extension.gif",
  c12: "abs/band-horizontal-pallof-press.gif",
  "c12~alt": "abs/band-vertical-pallof-press.gif",
  c9: "abs/weighted-front-plank.gif",
  "c9~alt": "abs/kneeling-plank-tap-shoulder-male.gif",
  c13: "glutes/dumbbell-rear-lunge.gif",
  "c13~alt": "glutes/forward-lunge-male.gif",
  c14: "abs/wheel-rollerout.gif",
  "c14~alt": "abs/band-assisted-wheel-rollerout.gif",
  "c14~rueda": "abs/wheel-rollerout.gif",
  "c14~saw": "abs/roller-body-saw.gif",
  c15: "abs/side-bridge-v-2.gif",
  "c15~alt": "abs/bodyweight-incline-side-plank.gif",
  c16: "abs/cable-kneeling-crunch.gif",
  "c16~alt": "abs/cable-seated-crunch.gif",
  c10: "abs/reverse-crunch.gif",
  "c10~flat": "abs/reverse-crunch.gif",
  "c10~dec10": "abs/decline-crunch.gif",
  "c10~alt": "abs/tuck-crunch.gif",
  a13r: "delts/lever-lateral-raise.gif",
  "a13r~alt": "delts/cable-lateral-raise.gif",
  /* 8 nov 2026, Navy, variante principal con liga, de pie.
     No hay un bucle con esa liga en ExerciseGymGifsDB v1.2.0, ni en
     workout-guide (CC BY-SA, 302 ejercicios), ni en Openverse.
     Wikimedia solo tiene un GIF anatómico del hueso (CC BY 3.0, Young Lae Moon),
     sin persona ni banda. Gymvisual es de pago. MedlinePlus/A.D.A.M. no se puede
     redistribuir. free-exercise-db no acredita la licencia de sus fotos.
     No se usa la polea de pie (esa es la ⇄) ni la mancuerna tumbado como si fuera la liga. */
  h1: "delts/dumbbell-lying-external-shoulder-rotation.gif",
  "h1~alt": "delts/cable-standing-shoulder-external-rotation.gif",
  /* 8 nov: liga o elástico, de pie, giro hacia el abdomen.
     v1.2.0 no tiene esa banda. La ⇄ sigue en la polea sentado.
     El clip de la banda no es una rotación interna: es mancuerna hacia afuera. */
  /* El clip que había era rotación externa, el gesto contrario.
     No hay banda de rotación interna en el catálogo. La ⇄ sí es polea hacia adentro. */
  "h2~alt": "delts/cable-seated-shoulder-internal-rotation.gif",
  h3: "delts/dumbbell-full-can-lateral-raise.gif",
  "h3~alt": "delts/cable-one-arm-lateral-raise.gif",
  /* 9 nov: Simón confirmó el isométrico de ColumbiaDoctors (codo a 90°,
     palma como para dar la mano, antebrazo y codo cerca de la pared,
     empuja el codo). No hay un gif de ese gesto con licencia para copiar
     en el estilo de la biblioteca. No se muestra la mancuerna tumbada
     ni la elevación de cable. La ficha enlaza la referencia. */
  /* 9 nov: polea a la altura del pecho y cuerda hacia la cara.
     El clip de polea alta no es ese gesto. La ficha enlaza el video
     de Scott Herman. La ⇄ de banda conserva su clip. */
  "h5~alt": "delts/band-standing-rear-delt-row.gif",
  a1r: "pectorals/lever-chest-press.gif",
  "a1r~alt": "pectorals/dumbbell-bench-press.gif",
  a6r: "pectorals/barbell-incline-bench-press.gif",
  "a6r~alt": "pectorals/lever-incline-chest-press.gif",
  a3r: "delts/dumbbell-seated-shoulder-press-parallel-grip.gif",
  "a3r~alt": "delts/lever-military-press.gif",
  a5r: "delts/dumbbell-full-can-lateral-raise.gif",
  "a5r~alt": "delts/cable-one-arm-lateral-raise.gif",
  /* Face pull: de pie, cuerda a la cara, codos altos. No es el clip de polea alta.
     https://cdn.jsdelivr.net/gh/JahelCuadrado/ExerciseGymGifsDB@v1.1.0/delts/cable-standing-rear-delt-row-with-rope.gif
     Pájaro: las dos mancuernas, pecho en el banco inclinado.
     Polea cruzada: de pie, cables altos cruzados. */
  a12r: "delts/cable-standing-rear-delt-row-with-rope.gif",
  "a12r~alt": "delts/band-standing-rear-delt-row.gif",
  "a12r~pajaro": "delts/dumbbell-incline-rear-lateral-raise.gif",
  "a12r~cruzada": "delts/cable-standing-cross-over-high-reverse-fly.gif",
  b1r: "lats/cable-lateral-pulldown-with-v-bar.gif",
  "b1r~alt": "lats/cable-one-arm-pulldown.gif",
  b2r: "upper-back/cable-seated-row.gif",
  "b2r~alt": "upper-back/lever-seated-row.gif",
  b3r: "upper-back/dumbbell-one-arm-bent-over-row.gif",
  "b3r~alt": "upper-back/cable-one-arm-bent-over-row.gif",
  b4r: "upper-back/dumbbell-incline-row.gif",
  "b4r~alt": "upper-back/dumbbell-reverse-grip-incline-bench-one-arm-row.gif",
  b10r: "lats/assisted-parallel-close-grip-pull-up.gif",
  "b10r~alt": "lats/band-assisted-pull-up.gif",
  b12r: "delts/dumbbell-upright-shoulder-external-rotation.gif",
  "b12r~alt": "delts/cable-standing-shoulder-external-rotation.gif",
};

/* Estiramiento final: los mismos GIF que Gym, mismo CDN (tag v1.1.0).
   Licencia: el README de ExerciseGymGifsDB en ese tag dice que los GIF
   pertenecen a sus autores y el repo solo los organiza. El tracker ya
   los reproduce en Gym con previewSrc. No hay otro origen.
   https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/README.md
   Si el catálogo no tiene el gesto exacto, se usa el GIF del mismo
   catálogo que más se acerca, sin flexión con rotación ni peso sobre la espalda. */
export const CIERRE_CLIPS = {
  deadbug: "abs/dead-bug.gif",
  birddog: "quads/all-fours-squad-stretch.gif",
  plancha: "abs/weighted-front-plank.gif",
  lateral: "abs/side-bridge-v-2.gif",
  puente: "glutes/low-glute-bridge-on-floor.gif",
  pallof: "abs/band-horizontal-pallof-press.gif",
  cadera: "glutes/band-seated-hip-internal-rotation.gif",
  flexor: "quads/intermediate-hip-flexor-and-quad-stretch.gif",
  isquio: "hamstrings/leg-up-hamstring-stretch.gif",
  gato: "lats/kneeling-lat-stretch.gif",
};

Object.keys(CIERRE_CLIPS).forEach((id) => {
  CLIPS["cierre-" + id] = CIERRE_CLIPS[id];
});

/* Sin gym. ExerciseGymGifsDB v1.1.0 no tiene gato-camello, postura del
   niño ni rotación de pecho en cuatro puntos. sg6, sg8 y sg9 son cuadros
   nuevos en el mismo estilo del catálogo: figura anatómica en gris, músculo
   en rojo, 360 px, fondo blanco. Sin peso, sin salto y sin carga axial. */
export const SIN_GYM_CLIPS = {
  sg1: "glutes/low-glute-bridge-on-floor.gif",
  "sg1~alt": "glutes/single-leg-bridge-with-outstretched-leg.gif",
  sg2: "pectorals/push-up.gif",
  "sg2~alt": "pectorals/incline-push-up.gif",
  sg3: "/previews/b9.gif",
  "sg3~alt": "abs/dead-bug.gif",
  sg4: "calves/bodyweight-standing-calf-raise.gif",
  "sg4~alt": "calves/one-leg-floor-calf-raise.gif",
  sg5: "abs/weighted-front-plank.gif",
  "sg5~alt": "abs/kneeling-plank-tap-shoulder-male.gif",
  sg6: "/previews/sg6.gif",
  sg7: "adductors/butterfly-yoga-pose.gif",
  "sg7~alt": "glutes/seated-piriformis-stretch.gif",
  sg8: "/previews/sg8.gif",
  sg9: "/previews/sg9.gif",
};
Object.assign(CLIPS, SIN_GYM_CLIPS);

/* Calentamiento de la rutina única. El catálogo v1.1.0 se usa solo cuando
   el GIF es ese gesto: apretón de pecho con las palmas juntas, y puente
   de glúteo en el piso. El resto son isométricos sin un GIF exacto ahí
   (pared, escápulas, tríceps sentado, remo y curl sin carga, cuádriceps
   sentado). Esos viven en /previews, mismo estilo: figura en gris, músculo
   en rojo, 360 px, fondo blanco, sin peso y sin carga axial. */
export const CALOR_CLIPS = {
  h4: "/previews/h4.gif",
  "h4~alt": "/previews/h4-alt.gif",
  wEsc: "/previews/wEsc.gif",
  "wEsc~alt": "/previews/wEsc-alt.gif",
  wA1: "pectorals/isometric-chest-squeeze.gif",
  "wA1~alt": "/previews/wA1-alt.gif",
  wA2: "/previews/wA2.gif",
  "wA2~alt": "/previews/wA2-alt.gif",
  wRotE: "/previews/wRotE.gif",
  "wRotE~alt": "/previews/wRotE-alt.gif",
  wRotI: "/previews/wRotI.gif",
  "wRotI~alt": "/previews/wRotI-alt.gif",
  wB1: "/previews/wB1.gif",
  "wB1~alt": "/previews/wB1-alt.gif",
  wB2: "/previews/wB2.gif",
  "wB2~alt": "/previews/wB2-alt.gif",
  wC1: "glutes/low-glute-bridge-on-floor.gif",
  "wC1~alt": "/previews/wC1-alt.gif",
  wC2: "/previews/wC2.gif",
  "wC2~alt": "/previews/wC2-alt.gif",
  wC3: "quads/squat-to-overhead-reach.gif",
  "wC3~alt": "quads/split-squats.gif",
};
Object.assign(CLIPS, CALOR_CLIPS);

export function cierrePreviewEx(id) {
  const key = "cierre-" + id;
  if (!CLIPS[key]) return null;
  return { id: key };
}

/* 20 dic 2026: a1 en Navy seguía mostrando el press de polea porque la máquina
   está sembrada como «poleas». La nota pide el gif de press de pecho con
   mancuernas en banca plana. El nombre de la máquina y los pesos no cambian.
   El alterno de mangueras sigue en band-bench-press.
   https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/pectorals/dumbbell-bench-press.gif */
export const CLIP_POLEA = {
  a1: "pectorals/dumbbell-bench-press.gif",
};

export function esMaquinaPolea(nombre) {
  const t = String(nombre || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  return /\bpoleas?\b|\bcables?\b/.test(t);
}

export function previewSrc(ex, v, opt, maquina) {
  if (!ex) return null;
  /* 14 nov 2026, Navy: b5 es chin-up con banda de goma, no la máquina de asistencia.
     El catálogo no tiene el agarre supino con banda; esta es la de banda en las rodillas.
     https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/lats/band-assisted-pull-up.gif */
  if (ex.id === "b10" && ex.agarre === "neutro" && ex.type !== "band" && !ex.pasos) {
    return CLIPS_CDN + "lats/assisted-parallel-close-grip-pull-up.gif";
  }
  if ((ex.id === "b5" || ex.id === "b10") && (ex.type === "band" || ex.pasos)) {
    const libre = v === "alt" || v === "libre" || v === "neg" || v === "iso";
    const file = libre
      ? (ex.id === "b10" ? "lats/pull-up.gif" : "lats/chin-up.gif")
      : "lats/band-assisted-pull-up.gif";
    return CLIPS_CDN + file;
  }
  if (ex.id === "c12" && v === "twist") return CLIPS_CDN + "abs/weighted-russian-twist.gif";
  if (v !== "alt" && esMaquinaPolea(maquina) && CLIP_POLEA[ex.id]) {
    return CLIPS_CDN + CLIP_POLEA[ex.id];
  }
  /* 11 dic 2026: el alterno de a1 es press en banca con mangueras, no la polea
     ni el press de mancuernas del catálogo viejo.
     https://github.com/JahelCuadrado/ExerciseGymGifsDB/blob/v1.1.0/pectorals/band-bench-press.gif */
  if (v === "alt" && ex.id === "a1" && /manguera/i.test((ex.alt && ex.alt.n) || "")) {
    return CLIPS_CDN + "pectorals/band-bench-press.gif";
  }
  let key = ex.id;
  if (v === "alt" && ex.alt) key = ex.id + "~alt";
  else if (opt && CLIPS[ex.id + "~" + opt]) key = ex.id + "~" + opt;
  const file = CLIPS[key];
  if (!file) return null;
  if (/^https?:/i.test(file) || file.startsWith("/")) return file;
  return CLIPS_CDN + file;
}
