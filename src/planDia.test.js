import assert from "node:assert/strict";
import { TECHNOGYM_ID, asegurarGyms } from "./gyms.js";
import { lastTwoGym } from "./historial.js";
import { aplicarPausaEnStack, pesoDeTrabajo, planEnStack, saltoKg, topeKg, verPeso } from "./equipo.js";
import { diaQueToca, diasDesde, historialReal, marcasDeSesion, serieDudosa } from "./planDia.js";
import { estadoPausa } from "./pausa.js";
import { pesoLeido } from "./historial.js";
import { CLIPS, CLIPS_CDN, previewSrc } from "./clips.js";

const hecho = (w, r) => ({ w, r, done: true, f: true });
const gyms = asegurarGyms([], []);
const c1 = { id: "c1", u: "lb", step: 5, rng: [8, 12], type: "weight", nSets: 4, prev: [[170, 12]] };

/* EW antes del 16 nov: 275 lb de un lado se leen como 550 lb (249.5 kg). */
const ew = {
  date: "2026-10-20T18:00:00",
  day: "C",
  gymId: "habitual",
  logs: { c1: { v: "main", sets: [hecho(275, 12)] } },
};
/* Navy, 16 nov: 330.7 lb = 150 kg, ya es el total. */
const navy = {
  date: "2026-11-16T18:00:00",
  day: "C",
  gymId: TECHNOGYM_ID,
  logs: { c1: { v: "main", sets: [hecho(330.7, 12), hecho(330.7, 12)] } },
};
assert.equal(pesoLeido("c1", "main", ew, 275, gyms), 550);
assert.equal(pesoLeido("c1", "main", navy, 330.7, gyms), 330.7);
const ult = lastTwoGym([ew, navy], "C", c1, "main", TECHNOGYM_ID, gyms);
assert.deepEqual(ult[0].map((s) => s[0]), [330.7, 330.7]);
const plan = planEnStack(ult[0], c1, { id: TECHNOGYM_ID, unidad: "kg", nombre: "Navy" });
plan.forEach((s) => {
  assert.ok(s.wv <= 190, "c1 no pasa de 190 kg");
  assert.equal(s.wv % 10, 0, "c1 cae en saltos de 10");
  assert.equal(s.u, "kg");
});
assert.equal(plan[0].wv, 160);
assert.notEqual(plan[0].wv, 249.5);

/* En el tope, 12 reps no suben el peso: suben hasta 15. */
const alTope = planEnStack([[418.9, 12]], c1, { id: TECHNOGYM_ID, unidad: "kg" });
assert.equal(alTope[0].wv, 190);
assert.equal(alTope[0].r, 13);
const quince = planEnStack([[418.9, 15]], c1, { id: TECHNOGYM_ID, unidad: "kg" });
assert.equal(quince[0].wv, 190);
assert.equal(quince[0].r, 15);
assert.equal(saltoKg("c2"), 2.5);
assert.equal(topeKg("c2"), null);
assert.equal(saltoKg("c8"), 10);
assert.equal(topeKg("c8"), 190);

/* 20 nov Día B y la misma carga el 2 dic. Las dos se guardan.
   Al 8 dic van 6 días desde la última, no 18. */
const pull = {
  date: "2026-11-20T18:00:00",
  day: "B",
  gymId: TECHNOGYM_ID,
  logs: { b1: { v: "main", sets: [hecho(100, 10)] } },
};
const copia = { ...pull, date: "2026-12-02T18:00:00" };
const hist = [pull, copia];
assert.equal(historialReal(hist).length, 2);
assert.equal(diasDesde(hist, "2026-12-08", null), 6);
assert.equal(estadoPausa(hist, "2026-12-08").gapDays, 6);
assert.equal(estadoPausa(hist, "2026-12-08").activo, false);
assert.equal(diaQueToca(hist), "C");
assert.equal(diaQueToca([{ date: "2026-11-18", day: "C", logs: { c1: { v: "main", sets: [hecho(100, 8)] } } }]), "A");

/* Registros dudosos no son base ni marca. */
assert.equal(serieDudosa({ date: "2026-11-18" }, "c3", { w: 126.02 }, 2), true);
assert.equal(serieDudosa({ date: "2026-11-10" }, "c2", { w: 137.8 }, 0), true);
assert.equal(serieDudosa({ date: "2026-11-06" }, "a1", { w: 160 }, 2), true);
assert.equal(serieDudosa({ date: "2026-11-06" }, "a1", { w: 66.1 }, 0), false);

const kg = (n) => n / 0.45359237;
const antes = {
  date: "2026-11-16T12:00:00",
  day: "C",
  gymId: TECHNOGYM_ID,
  logs: {
    c11: { v: "main", sets: [hecho(kg(40), 12)] },
    c1: { v: "main", sets: [hecho(kg(150), 12)] },
    c3: { v: "main", sets: [hecho(50, 12), hecho(50, 12), hecho(126.02, 12)] },
  },
};
const hoy = {
  date: "2026-12-08T18:00:00",
  day: "C",
  gymId: TECHNOGYM_ID,
  logs: {
    c11: { v: "main", sets: [hecho(kg(45), 13)] },
    c1: { v: "main", sets: [hecho(kg(150), 10)] },
    c3: { v: "main", sets: [hecho(50, 12)] },
  },
};
const ewAlto = {
  date: "2026-11-01T12:00:00",
  day: "C",
  gymId: "habitual",
  logs: { c11: { v: "main", sets: [hecho(400, 15)] } },
};
const marcas = marcasDeSesion(hoy, [ewAlto, antes], TECHNOGYM_ID, gyms, pesoLeido);
assert.deepEqual(marcas, ["c11"]);

assert.equal(CLIPS.c1, "glutes/lever-horizontal-one-leg-press.gif");
assert.equal(CLIPS.c8, "calves/lever-seated-squat-calf-raise-on-leg-press-machine.gif");
assert.equal(previewSrc({ id: "c1" }, "main"), CLIPS_CDN + CLIPS.c1);
assert.equal(previewSrc({ id: "c8" }, "main"), CLIPS_CDN + CLIPS.c8);

for (const src of [CLIPS_CDN + CLIPS.c1, CLIPS_CDN + CLIPS.c8]) {
  const res = await fetch(src);
  assert.equal(res.status, 200, src);
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.slice(0, 6).toString("ascii"), "GIF89a", src);
}

const a1 = { id: "a1", u: "lb", step: 5, rng: [8, 12], type: "weight" };
const navyGym = gyms.find((g) => g.id === TECHNOGYM_ID);
const pausaA1 = aplicarPausaEnStack(planEnStack([[80, 10]], a1, navyGym), a1, navyGym, 0.88);
assert.equal(verPeso(pausaA1[0], a1, "kg"), 32.5);
assert.equal(verPeso({ w: 80 }, a1, "kg"), 36.5);
const pausaPrensa = aplicarPausaEnStack([{ w: 286.6, r: 11, wv: 130, u: "kg" }], c1, navyGym, 0.88);
assert.equal(pausaPrensa[0].wv, 110);
assert.equal(pausaPrensa[0].wv % 10, 0);
const pausaTope = aplicarPausaEnStack([{ w: 418.9, r: 15, wv: 190, u: "kg" }], c1, navyGym, 0.78);
assert.ok(pausaTope[0].wv <= 190);
assert.equal(pausaTope[0].wv % 10, 0);

assert.deepEqual(pesoDeTrabajo([[65, 11], [70, 11], [70, 8]], "weight"), [70, 11]);
assert.deepEqual(pesoDeTrabajo([[31.8, 7], [27.2, 7], [22.7, 7]], "assist"), [31.8, 7]);

console.log("plan dia ok", "c1", plan[0].wv + "kg x" + plan[0].r, "pausa", estadoPausa(hist, "2026-12-08").gapDays);
