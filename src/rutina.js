/* Una sola rutina por día de gym, unos 60 min con el calentamiento adentro.
   No hay modos de intensidad ni una rutina distinta si algo molesta:
   si un ejercicio molesta, se cambia solo ese. Cero carga axial. */

import { DAYS } from "./dias.js";
import { rehabEx } from "./hombro.js";
import { esCargaAxial } from "./gyms.js";
import { MODOS } from "./modo.js";

export const RUTINA_ID = "unica";
export const MODOS_RETIRADOS = MODOS.slice();

const AXIAL = /sentadilla|peso muerto|deadlift|good morning|press militar|military press|barbell squat|overhead press|carga axial/i;

function iso(partial) {
  return {
    u: "lb",
    type: "time",
    step: 5,
    rng: [20, 20],
    nSets: 2,
    maxSets: 2,
    warm: true,
    ...partial,
  };
}

function pared() {
  const src = rehabEx().h4;
  return {
    ...src,
    nSets: 2,
    maxSets: 2,
    warm: true,
    prev: [[0, 10], [0, 10]],
  };
}

const ESC = iso({
  id: "wEsc",
  n: "Apriete de escápulas sentado",
  lbl: "segundos",
  cues: [
    "Sentado, espalda en el respaldo",
    "Junta los omóplatos y aguanta, sin peso",
    "La lumbar no se arquea",
  ],
  prev: [[0, 20], [0, 20]],
  alt: {
    n: "Apriete de escápulas acostado",
    lbl: "segundos",
    type: "time",
    factor: 0,
    cues: [
      "Boca arriba, rodillas flexionadas",
      "Aprieta los omóplatos contra el piso",
      "Sin despegar la lumbar",
    ],
  },
});

function rotacion(externa) {
  const id = externa ? "wRotE" : "wRotI";
  const nombre = externa ? "Rotación externa en el marco" : "Rotación interna en el marco";
  const empuje = externa
    ? "Empuja el dorso de la mano hacia afuera"
    : "Empuja la palma hacia adentro";
  return iso({
    id,
    n: nombre,
    lbl: "segundos",
    rng: [20, 30],
    nSets: 2,
    maxSets: 2,
    cues: [
      "De pie, sin peso y sin carga en la columna",
      "Codo pegado al costado, a 90°",
      empuje,
      "Presión moderada, sin dolor",
      "20 a 30 segundos, y lo mismo del otro lado",
    ],
    prev: [[0, 25], [0, 25]],
    alt: {
      n: nombre.replace("en el marco", "sentado"),
      lbl: "segundos",
      type: "time",
      factor: 0,
      cues: [
        "Sentado, espalda en el respaldo, sin peso",
        "Codo pegado al costado, a 90°",
        empuje,
        "La columna no hace fuerza",
      ],
    },
  });
}

function facePullLigero() {
  const src = rehabEx().a12r;
  return {
    ...src,
    n: "Face pull en polea (ligero)",
    nSets: 2,
    maxSets: 2,
    warm: true,
    rehab: false,
    fresh: true,
    cues: [
      "Polea a la altura del pecho, o un poco más abajo",
      "Jala la cuerda hacia la cara",
      "Codos más altos que las muñecas",
      "Ligero: es calentamiento",
    ],
  };
}

const CALOR = {
  A: [
    pared(),
    ESC,
    rotacion(true),
    rotacion(false),
    iso({
      id: "wA1",
      nSets: 1,
      maxSets: 1,
      n: "Apretón de pecho sentado",
      lbl: "segundos",
      cues: [
        "Sentado, palmas juntas frente al pecho",
        "Empuja una palma contra la otra y aguanta",
        "Hombros abajo, sin peso",
      ],
      prev: [[0, 20]],
      alt: {
        n: "Empuje de pecho contra la pared",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "Sentado de lado a la pared, codo a la altura del pecho",
          "Empuja el antebrazo contra la pared y aguanta",
          "Sin cargar la columna",
        ],
      },
    }),
    iso({
      id: "wA2",
      nSets: 1,
      maxSets: 1,
      n: "Empuje de tríceps sentado",
      lbl: "segundos",
      cues: [
        "Sentado, manos en el asiento junto a las caderas",
        "Empuja el asiento hacia abajo y aguanta",
        "Hombros lejos de las orejas, sin peso extra",
      ],
      prev: [[0, 20]],
      alt: {
        n: "Extensión de tríceps contra la pared",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "De frente a la pared, antebrazos apoyados",
          "Empuja suave y aguanta",
          "El cuerpo no se cuelga de la lumbar",
        ],
      },
    }),
    facePullLigero(),
  ],
  B: [
    pared(),
    ESC,
    rotacion(true),
    rotacion(false),
    iso({
      id: "wB1",
      n: "Remo isométrico sentado",
      lbl: "segundos",
      cues: [
        "Sentado, codos atrás como si jalaras",
        "Aguanta el apriete de la espalda, sin carga",
        "Pecho alto, lumbar quieta",
      ],
      prev: [[0, 20], [0, 20]],
      alt: {
        n: "Remo isométrico con banda suave",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "Banda ligera, sentado",
          "Jala apenas y aguanta",
          "No arquees la espalda",
        ],
      },
    }),
    iso({
      id: "wB2",
      n: "Curl isométrico sentado",
      lbl: "segundos",
      cues: [
        "Sentado, palmas hacia arriba bajo el borde del banco",
        "Empuja hacia arriba y aguanta",
        "Codos quietos, sin mancuerna",
      ],
      prev: [[0, 20], [0, 20]],
      alt: {
        n: "Curl isométrico con banda suave",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "Banda bajo el pie, sentado",
          "Sube un poco y aguanta",
          "El torso no se balancea",
        ],
      },
    }),
  ],
  C: [
    pared(),
    ESC,
    iso({
      id: "wC1",
      n: "Puente de glúteo",
      lbl: "segundos",
      cues: [
        "Boca arriba, pies en el piso",
        "Sube la cadera y aguanta apretando el glúteo",
        "La lumbar no hace el esfuerzo",
      ],
      prev: [[0, 20], [0, 20]],
      alt: {
        n: "Apriete de glúteo acostado",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "Boca arriba, sin subir la cadera de más",
          "Aprieta el glúteo y aguanta",
          "Pies apoyados, sin peso",
        ],
      },
    }),
    iso({
      id: "wC2",
      n: "Extensión de rodilla sentada",
      lbl: "segundos",
      cues: [
        "Sentado, una pierna estirada al frente",
        "Aprieta el muslo y aguanta, sin disco",
        "La espalda sigue en el respaldo",
      ],
      prev: [[0, 20], [0, 20]],
      alt: {
        n: "Empuje de pie contra el piso",
        lbl: "segundos",
        type: "time",
        factor: 0,
        cues: [
          "Sentado, empuja el pie contra el piso",
          "Aguanta sin levantarte",
          "La lumbar no empuja",
        ],
      },
    }),
  ],
};

/* Push aprobado para el preview: 22 series de trabajo, unos 43-50 min
   más el calentamiento. Pull y Legs no cambian. a2, a8 y a9 siguen en
   el catálogo para el historial; no entran en el día salvo el pec deck
   cuando hoy duelen los fondos. */
const PUSH = [
  { t: "Pecho", note: "Cada uno solo. 2 min entre series.", ids: [["a1", 4], ["a6", 3]], descanso: 120 },
  { t: "Hombro", note: "Solo. 2 min entre series.", ids: [["a3", 3]], descanso: 120 },
  { t: "Par", note: "Alterna una serie de cada uno. 60 s al terminar el par. La 5.ª de laterales va sola.", ids: [["a5", 5], ["a14", 4]], descanso: 60, par: "laterales-triceps" },
  { t: "Fondos", note: "Solo. 2 min entre series. Si duele, toca Duele y hoy pasa a Pec Deck.", ids: [["a10", 3]], descanso: 120 },
];

const NOMBRE_PUSH = {
  a1: "Chest press",
  a6: "Press inclinado 30°",
  a3: "Press de hombro sentado",
  a5: "Elevaciones laterales sentado",
};

const TRABAJO = {
  B: [["b1", 4], ["b2", 4], ["b4", 4], ["b3", 3], ["b10", 3], ["b5", 3], ["b6", 4], ["b7", 3], ["b9", 3]],
  C: [["c1", 4], ["c2", 4], ["c3", 4], ["c4", 4], ["c8", 3], ["c5", 3], ["c11", 3], ["c12", 3], ["c9", 3]],
};

const GRUPO = {
  a1: "Pecho", a2: "Pecho", a6: "Pecho", a3: "Hombro", a5: "Hombro",
  a8: "Tríceps", a9: "Tríceps", a10: "Cierre",
  b1: "Espalda", b2: "Espalda", b4: "Espalda", b3: "Espalda", b10: "Espalda", b5: "Espalda",
  b6: "Bíceps", b7: "Bíceps", b9: "Core",
  c1: "Piernas", c2: "Piernas", c3: "Piernas", c4: "Glúteo", c8: "Pantorrilla",
  c5: "Glúteo", c11: "Glúteo", c12: "Core", c9: "Core",
};

function catalogo() {
  const map = {};
  Object.values(DAYS).forEach((day) => day.ex.forEach((ex) => { map[ex.id] = ex; }));
  return map;
}

function armarEjercicio(byId, id, n, extra) {
  const src = byId[id];
  if (!src) return null;
  const cues = (src.cues || []).slice();
  if (id === "a5" && !cues.some((c) => /sentado/i.test(c))) cues.unshift("Sentado, espalda en el respaldo");
  const nota = id === "a10"
    ? "Baja solo hasta que el brazo quede paralelo al piso; si molesta el hombro o la clavícula, cambia a pec deck"
    : src.nota;
  if (id === "a10" && !cues.some((c) => /paralelo al piso/i.test(c))) cues.unshift(nota);
  return {
    ...src,
    n: NOMBRE_PUSH[id] || src.n,
    cues,
    nota,
    nSets: n,
    maxSets: n,
    ...extra,
  };
}

export function diaUnico(dayId) {
  const base = DAYS[dayId];
  if (!base) return base;
  const byId = catalogo();
  const warm = (CALOR[dayId] || []).map((ex) => ({ ...ex }));
  const secs = [{
    t: "Calentamiento",
    note: "Unos 8 a 10 min. Sin peso y sin carga en la columna. Activa el hombro y lo de hoy.",
    ids: warm.map((e) => e.id),
  }];
  let work;
  if (dayId === "A") {
    work = [];
    PUSH.forEach((sec) => {
      const ids = [];
      sec.ids.forEach(([id, n]) => {
        const ex = armarEjercicio(byId, id, n, { descanso: sec.descanso, par: sec.par || "" });
        if (!ex) return;
        work.push(ex);
        ids.push(ex.id);
      });
      if (ids.length) secs.push({ t: sec.t, note: sec.note, ids, par: sec.par || "" });
    });
  } else {
    work = (TRABAJO[dayId] || []).map(([id, n]) => {
      const src = byId[id];
      if (!src) return null;
      return { ...src, nSets: n, maxSets: n };
    }).filter(Boolean);
    work.forEach((ex) => {
      const tit = GRUPO[ex.id] || "Trabajo";
      const last = secs[secs.length - 1];
      if (last && last.t === tit) last.ids.push(ex.id);
      else secs.push({ t: tit, ids: [ex.id] });
    });
  }
  return {
    ...base,
    secs,
    ex: [...warm, ...work],
    modo: null,
    molestia: false,
    rutina: RUTINA_ID,
  };
}

/* Solo esta sesión. El historial de a10 y de a2 no se toca. */
export function conDolorEnFondos(day, duele) {
  if (!day || !duele) return day;
  if (!day.ex.some((e) => e.id === "a10")) return day;
  const src = catalogo().a2;
  if (!src) return day;
  const pec = {
    ...src,
    nSets: 3,
    maxSets: 3,
    rng: [10, 15],
    porDolor: "a10",
    nota: "Hoy, en lugar de los fondos, porque marcaste dolor.",
    descanso: 120,
    par: "",
  };
  return {
    ...day,
    ex: day.ex.map((e) => (e.id === "a10" ? pec : e)),
    secs: day.secs.map((s) => ({
      ...s,
      ids: s.ids.map((id) => (id === "a10" ? "a2" : id)),
      note: s.ids.includes("a10") ? "Hoy es Pec Deck, 3×10-15, porque los fondos duelen. 2 min entre series." : s.note,
    })),
  };
}

/* Minutos del bloque. El calentamiento es el arreglo de isométricos;
   el trabajo usa el mismo ritmo que las sesiones reales: 0.5 min por
   ejercicio y 1.5 min por serie. */
export function minutosDe(day) {
  const exs = (day && day.ex) || [];
  const warm = exs.filter((e) => e.warm);
  const work = exs.filter((e) => !e.warm);
  const sets = (e) => e.nSets || (e.prev && e.prev.length) || 3;
  const cal = warm.reduce((t, e) => t + 0.35 + sets(e) * (esIsometrico(e) ? 0.85 : 0.7), 0);
  const conDescanso = work.some((e) => e.descanso);
  let job;
  if (!conDescanso) job = work.length * 0.5 + work.reduce((t, e) => t + sets(e), 0) * 1.5;
  else {
    const vistos = new Set();
    job = 0;
    work.forEach((e) => {
      if (vistos.has(e.id)) return;
      if (e.par) {
        const otro = work.find((x) => x.par === e.par && x.id !== e.id);
        vistos.add(e.id);
        if (otro) vistos.add(otro.id);
        const a = sets(e);
        const b = otro ? sets(otro) : 0;
        const rondas = Math.min(a, b);
        const sueltas = Math.abs(a - b);
        const pausa = (e.descanso || 60) / 60;
        job += rondas * (0.65 * (otro ? 2 : 1) + pausa);
        job += sueltas * (0.65 + pausa);
        job += 0.4;
      } else {
        vistos.add(e.id);
        job += sets(e) * (0.65 + (e.descanso || 120) / 60) + 0.3;
      }
    });
  }
  return {
    calentamiento: Math.round(cal * 10) / 10,
    trabajo: Math.round(job * 10) / 10,
    total: Math.round((cal + job) * 10) / 10,
  };
}

export function esIsometrico(ex) {
  if (!ex || !ex.warm) return false;
  const txt = [ex.n, ...(ex.cues || []), ex.alt && ex.alt.n, ...((ex.alt && ex.alt.cues) || [])].join(" ");
  return /aguanta|apriete|isométr|isometr|empuja|sostén|sosten/i.test(txt);
}

export function tieneCargaAxial(ex) {
  if (!ex) return false;
  const txt = [ex.n, ...(ex.cues || []), ex.alt && ex.alt.n, ...((ex.alt && ex.alt.cues) || [])].join(" ");
  return esCargaAxial(txt) || AXIAL.test(txt);
}

/* Nombres para leer sesiones viejas (modos, rehab, calentamiento nuevo). */
export function catalogoHistorial() {
  const map = {};
  Object.values(DAYS).forEach((day) => day.ex.forEach((ex) => { map[ex.id] = ex; }));
  Object.values(rehabEx()).forEach((ex) => { map[ex.id] = ex; });
  ["A", "B", "C"].forEach((id) => diaUnico(id).ex.forEach((ex) => { if (!map[ex.id]) map[ex.id] = ex; }));
  return map;
}

export function sesionLegible(session) {
  if (!session || !session.logs) return { ok: true, faltan: [] };
  const map = catalogoHistorial();
  const faltan = Object.keys(session.logs).filter((id) => id !== "_extras" && !map[id]);
  return { ok: faltan.length === 0, faltan };
}

export function resumenDias() {
  return ["A", "B", "C"].map((id) => {
    const day = diaUnico(id);
    const min = minutosDe(day);
    return { id, nombre: day.name, ...min, ejercicios: day.ex.length };
  });
}
