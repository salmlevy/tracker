import assert from "node:assert/strict";
import { DAYS } from "./dias.js";
import { MODOS, dayForModo } from "./modo.js";
import { diaDeSesion } from "./escala.js";
import { rehabEx } from "./hombro.js";
import { CLIPS_CDN, previewSrc } from "./clips.js";
import {
  MODOS_RETIRADOS, catalogoHistorial, conDolorEnFondos, diaUnico, esIsometrico, minutosDe, planArranque, sesionLegible, tieneCargaAxial,
} from "./rutina.js";

assert.deepEqual(MODOS_RETIRADOS, ["relajado", "normal", "intermedio", "espartano"]);

for (const id of ["A", "B", "C"]) {
  const day = diaUnico(id);
  assert.equal(day.modo, null, id + " ya no trae modo");
  assert.equal(day.molestia, false);
  assert.equal(day.rutina, "unica");
  assert.equal(day.secs[0].t, "Calentamiento");
  const warm = day.ex.filter((e) => e.warm);
  assert.ok(warm.length >= 3, id);
  warm.forEach((e) => {
    if (e.id !== "a12r" && e.id !== "wC3") assert.equal(esIsometrico(e), true, e.n);
    assert.equal(tieneCargaAxial(e), false, e.n);
    assert.ok(e.alt && e.alt.n, e.id + " se puede cambiar solo ese");
    assert.equal(tieneCargaAxial({ n: e.alt.n, cues: e.alt.cues }), false, e.alt.n);
  });
  day.ex.forEach((e) => assert.equal(tieneCargaAxial(e), false, e.id));
  day.ex.forEach((e) => {
    const minimo = e.id === "wA1" || e.id === "wA2" || e.id === "wC3" ? 1 : 2;
    assert.ok(e.nSets >= minimo, e.id + " series " + e.nSets);
  });
  const ids = day.ex.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, id + " sin repetidos");
  assert.equal(ids.some((x) => /r$/.test(x) && x !== "wEsc" && x !== "a12r" && !x.startsWith("w")), false);
  assert.equal(ids.includes("a1r") || ids.includes("b1r") || ids.includes("a5r"), false);
  const min = minutosDe(day);
  const topeCalor = id === "C" ? 10 : 13;
  assert.ok(min.calentamiento >= 8 && min.calentamiento <= topeCalor, id + " calentamiento " + min.calentamiento);
  if (id === "A") {
    assert.ok(min.trabajo >= 43 && min.trabajo <= 50, id + " trabajo " + min.trabajo);
    assert.ok(min.total >= 51 && min.total <= 60, id + " total " + min.total);
  } else if (id === "B") {
    assert.ok(min.trabajo >= 45 && min.trabajo <= 49, id + " trabajo " + min.trabajo);
    assert.ok(min.total >= 57 && min.total <= 61, id + " total " + min.total);
  } else {
    assert.ok(min.trabajo >= 48 && min.trabajo <= 54, id + " trabajo " + min.trabajo);
    assert.ok(min.total >= 56 && min.total <= 64, id + " total " + min.total);
  }
  day.ex.filter((e) => e.warm).forEach((e) => {
    const src = previewSrc(e, "main");
    const alt = previewSrc(e, "alt");
    if (e.id === "a12r") {
      assert.ok(src && src.includes("cable-standing-rear-delt-row-with-rope"), "face pull sin su gif");
      assert.equal((src || "").includes("cable-rear-delt-row-with-rope.gif"), false);
      assert.ok(e.yt, "face pull sin video");
    } else {
      assert.ok(src && /\.gif/.test(src), e.id + " sin gif de calentamiento");
      assert.equal(/dumbbell-side-lying|cable-rear-delt-row-with-rope/.test(src || ""), false, e.id);
    }
    assert.ok(alt && /\.gif/.test(alt) && alt !== src, e.id + " la variante queda sin gif");
  });
}
assert.equal(previewSrc(diaUnico("A").ex.find((e) => e.id === "wA1"), "main"), CLIPS_CDN + "pectorals/isometric-chest-squeeze.gif");
assert.equal(previewSrc(diaUnico("C").ex.find((e) => e.id === "wC1"), "main"), CLIPS_CDN + "glutes/low-glute-bridge-on-floor.gif");
assert.equal(previewSrc(diaUnico("A").ex.find((e) => e.id === "h4"), "main"), "/previews/h4.gif");

const trabajo = (id) => diaUnico(id).ex.filter((e) => !e.warm).map((e) => [e.id, e.nSets]);
assert.deepEqual(trabajo("A"), [["a1", 4], ["a6", 3], ["a3", 3], ["a5", 5], ["a14", 4], ["a10", 3]]);
assert.equal(trabajo("A").reduce((t, [, n]) => t + n, 0), 22);
assert.deepEqual(trabajo("B"), [["b10", 3], ["b1", 3], ["b2", 3], ["b4", 3], ["a12r", 3], ["b8", 3], ["b7", 2], ["b9", 2]]);
const pull = diaUnico("B");
assert.equal(pull.ex.some((e) => ["b3", "b5", "b6", "b11"].includes(e.id)), false);
assert.equal(DAYS.B.ex.some((e) => e.id === "b5"), true);
assert.equal(DAYS.B.ex.some((e) => e.id === "b3"), true);
assert.equal(DAYS.B.ex.some((e) => e.id === "b11"), true);
assert.equal(pull.ex.find((e) => e.id === "b10").nota, "Usa más asistencia: buscamos 5 a 8 repeticiones limpias.");
assert.equal(pull.ex.find((e) => e.id === "b10").agarre, "neutro");
assert.deepEqual(pull.ex.find((e) => e.id === "a12r").opts.map((o) => o.id), ["polea", "pajaro", "cruzada"]);
assert.equal(pull.ex.find((e) => e.id === "a12r").optDefault, "polea");
assert.equal(pull.secs.find((s) => s.par === "face-curl").ids.join(), "a12r,b8");
assert.equal(pull.secs.find((s) => s.par === "martillo-birddog").ids.join(), "b7,b9");
assert.equal(previewSrc(pull.ex.find((e) => e.id === "a12r"), "main", "pajaro"), CLIPS_CDN + "delts/dumbbell-incline-rear-lateral-raise.gif");
assert.equal(previewSrc(pull.ex.find((e) => e.id === "a12r"), "main", "cruzada"), CLIPS_CDN + "delts/cable-standing-cross-over-high-reverse-fly.gif");
assert.equal(previewSrc(pull.ex.find((e) => e.id === "b10"), "main"), CLIPS_CDN + "lats/assisted-parallel-close-grip-pull-up.gif");
const minB = minutosDe(pull);
assert.ok(minB.total >= 58 && minB.total <= 60, "pull total " + minB.total);
assert.deepEqual(trabajo("C"), [["c1", 3], ["c13", 2], ["c8", 3], ["c2", 3], ["c3", 3], ["c4", 3], ["c5", 2], ["c14", 3], ["c15", 2], ["c12", 2], ["c16", 2]]);
const legs = diaUnico("C");
assert.equal(legs.ex.some((e) => ["c6", "c7", "c9", "c10", "c11"].includes(e.id)), false);
assert.equal(DAYS.C.ex.some((e) => e.id === "c11"), true);
assert.equal(DAYS.C.ex.some((e) => e.id === "c6"), true);
assert.equal(DAYS.C.ex.some((e) => e.id === "c9"), true);
assert.equal(legs.ex.find((e) => e.id === "wC3").nota, "Sin peso. Cuando salga fácil y sin dolor, pasamos a mancuerna al pecho");
assert.equal(legs.ex.find((e) => e.id === "wC3").nSets, 1);
assert.equal(legs.ex.find((e) => e.id === "c1").nota, "Lumbar pegada al respaldo. Baja profundo.");
assert.equal(legs.ex.find((e) => e.id === "c16").nota, "Ligero y con poco recorrido. Si molesta la espalda, se quita.");
assert.equal(legs.ex.find((e) => e.id === "c16").fresh, true);
assert.equal(legs.ex.find((e) => e.id === "c14").elegir, true);
assert.equal(legs.secs.find((s) => s.par === "curl-extension").ids.join(), "c2,c3");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c14"), "main"), CLIPS_CDN + "abs/wheel-rollerout.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c14"), "main", "saw"), CLIPS_CDN + "abs/roller-body-saw.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c15"), "main"), CLIPS_CDN + "abs/side-bridge-v-2.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c16"), "main"), CLIPS_CDN + "abs/cable-kneeling-crunch.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c13"), "main"), CLIPS_CDN + "glutes/dumbbell-rear-lunge.gif");
assert.equal(legs.ex.find((e) => e.id === "c13").type, undefined);
assert.equal(legs.ex.find((e) => e.id === "c13").lbl, "mancuernas, × lado");
assert.equal(legs.ex.find((e) => e.id === "c13").nota, "Mancuernas, peso por lado. Da el paso hacia atrás.");
assert.equal(legs.secs.find((s) => s.t === "Core").note.includes("Rueda o body saw"), false);
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c4"), "main"), CLIPS_CDN + "glutes/lever-hip-extension-v-2.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c4"), "main", "banca"), CLIPS_CDN + "glutes/glute-bridge-two-legs-on-bench-male.gif");
assert.equal(previewSrc(legs.ex.find((e) => e.id === "c2"), "main"), CLIPS_CDN + "hamstrings/lever-lying-leg-curl.gif");
assert.equal(legs.ex.find((e) => e.id === "c12").arranqueKg, 12.5);
assert.deepEqual(planArranque([[33.07, 7], [33.07, 7]], legs.ex.find((e) => e.id === "c12")).map((p) => Math.round(p[0] * 0.45359237 * 10) / 10), [12.5, 12.5]);
assert.equal(planArranque([[20, 12], [20, 12]], legs.ex.find((e) => e.id === "c12")), null);
const minC = minutosDe(legs);
assert.ok(minC.total >= 58 && minC.total <= 64, "legs total " + minC.total);
const push = diaUnico("A");
assert.equal(push.ex.some((e) => e.id === "a1"), true);
const a1unico = push.ex.find((e) => e.id === "a1");
assert.equal(a1unico.nSets, 4);
assert.equal(a1unico.alt.n, "Chest press en banca con mangueras");
assert.equal(a1unico.alt.lbl, a1unico.lbl);
assert.equal(a1unico.alt.factor, 1);
assert.deepEqual(a1unico.rng, DAYS.A.ex.find((e) => e.id === "a1").rng);
assert.equal(previewSrc(a1unico, "alt"), CLIPS_CDN + "pectorals/band-bench-press.gif");
assert.ok(previewSrc(a1unico, "main", null, "poleas").includes("cable-seated-chest-press"));
assert.equal(DAYS.A.ex.find((e) => e.id === "a1").alt.n, "Press Mancuernas Plano");
assert.equal(push.ex.find((e) => e.id === "a6").alt.n, DAYS.A.ex.find((e) => e.id === "a6").alt.n);
assert.equal(push.ex.find((e) => e.id === "a6").nSets, 3);
assert.equal(push.ex.some((e) => e.id === "a2" || e.id === "a8" || e.id === "a9"), false);
assert.equal(push.ex.find((e) => e.id === "a12r").warm, true);
assert.equal(push.ex.find((e) => e.id === "wRotE").nSets, 2);
assert.equal(push.ex.find((e) => e.id === "wRotI").nSets, 2);
assert.deepEqual(push.ex.find((e) => e.id === "wRotE").rng, [20, 30]);
assert.match(push.ex.find((e) => e.id === "wRotE").cues.join(" "), /dorso de la mano/);
assert.match(push.ex.find((e) => e.id === "wRotI").cues.join(" "), /palma hacia adentro/);
assert.equal(push.ex.find((e) => e.id === "wA1").nSets, 1);
assert.equal(push.ex.find((e) => e.id === "wA2").nSets, 1);
assert.equal(diaUnico("B").ex.filter((e) => e.id === "wRotE" || e.id === "wRotI").length, 2);
assert.equal(diaUnico("C").ex.some((e) => e.id === "wRotE"), false);
const a10 = push.ex.find((e) => e.id === "a10");
assert.equal(a10.nota, "Baja solo hasta que el brazo quede paralelo al piso; si molesta el hombro o la clavícula, cambia a pec deck");
assert.equal(esIsometrico(push.ex.find((e) => e.id === "a12r")), false);
const a14 = push.ex.find((e) => e.id === "a14");
assert.equal(a14.nota, "hazlo sentado con la espalda apoyada");
assert.equal(a14.u, "kg");
assert.equal(a14.prev[0][0], 12.5);
assert.deepEqual(a14.rng, [10, 15]);
assert.equal(previewSrc(a14, "main"), CLIPS_CDN + "triceps/cable-overhead-triceps-extension-rope-attachment.gif");
assert.equal(push.secs.find((s) => s.t === "Par").ids.join(), "a5,a14");
const pec = conDolorEnFondos(push, true);
assert.deepEqual(pec.ex.filter((e) => !e.warm).map((e) => e.id), ["a1", "a6", "a3", "a5", "a14", "a2"]);
assert.equal(pec.ex.find((e) => e.id === "a2").n, "Pec Deck");
assert.equal(pec.ex.find((e) => e.id === "a2").nSets, 3);
assert.deepEqual(pec.ex.find((e) => e.id === "a2").rng, [10, 15]);
assert.equal(conDolorEnFondos(push, false), push);
assert.equal(DAYS.A.ex.some((e) => e.id === "a2"), true);
assert.equal(DAYS.A.ex.some((e) => e.id === "a8"), true);
assert.equal(DAYS.A.ex.some((e) => e.id === "a9"), true);
assert.equal(diaUnico("B").ex.some((e) => e.id === "b10"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c1"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c8"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c12"), true);

/* Sesiones viejas de modo o de dolor siguen leyéndose. No se reescriben. */
const vieja = {
  date: "2026-10-14T18:00:00",
  day: "A",
  energy: "espartano",
  hombro: { dolor: true, intensidad: 3, semana: 1 },
  logs: {
    a1r: { v: "main", sets: [{ w: 105, r: 10, done: true }] },
    h4: { v: "main", sets: [{ w: 0, r: 10, done: true }] },
    a1: { v: "main", sets: [{ w: 155, r: 8, done: true }] },
  },
};
const copia = JSON.stringify(vieja);
const legible = sesionLegible(vieja);
assert.equal(legible.ok, true);
assert.deepEqual(legible.faltan, []);
assert.equal(JSON.stringify(vieja), copia);
assert.equal(catalogoHistorial().a1r.n.includes("Chest"), true);
assert.equal(catalogoHistorial().h5.n.includes("Face"), true);

/* El catálogo y los modos viejos siguen en el código para el historial,
   pero la rutina de hoy no sale de ellos. */
assert.equal(DAYS.A.ex.length > diaUnico("A").ex.filter((e) => !e.warm).length, true);
assert.ok(MODOS.includes("relajado"));
assert.notEqual(dayForModo(DAYS.A, "A", "relajado").ex.map((e) => e.id).join(), diaUnico("A").ex.map((e) => e.id).join());
const dolor = diaDeSesion("A", "relajado", { molestia: true, semana: 1 });
assert.ok(dolor.ex.some((e) => e.id === "a1r"));
assert.equal(diaUnico("A").ex.some((e) => e.id === "a1r"), false);
assert.ok(rehabEx().a1r);

console.log("rutina ok", ["A", "B", "C"].map((id) => {
  const m = minutosDe(diaUnico(id));
  return id + " " + m.calentamiento + "+" + m.trabajo + "=" + m.total;
}).join(" · "));
