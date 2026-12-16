import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { CLIPS_CDN, previewSrc } from "./clips.js";
import { diaUnico } from "./rutina.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const vistos = new Map();

function anotar(id, src) {
  assert.ok(src, id + " sin gif");
  assert.match(src, /\.gif($|\?)/, id);
  assert.ok(src.startsWith("/") || src.startsWith(CLIPS_CDN), id + " origen");
  if (!vistos.has(src)) vistos.set(src, []);
  vistos.get(src).push(id);
}

for (const dayId of ["A", "B", "C"]) {
  const warm = diaUnico(dayId).ex.filter((e) => e.warm);
  assert.ok(warm.length >= 4, dayId);
  for (const ex of warm) {
    if (ex.id === "a12r") {
      const src = previewSrc(ex, "main");
      assert.ok(src && src.includes("cable-standing-rear-delt-row-with-rope"), "face pull");
      anotar(dayId + " " + ex.id, src);
      anotar(dayId + " " + ex.id + " alt", previewSrc(ex, "alt"));
      continue;
    }
    anotar(dayId + " " + ex.id, previewSrc(ex, "main"));
    anotar(dayId + " " + ex.id + " alt", previewSrc({ ...ex, alt: ex.alt }, "alt"));
    assert.notEqual(previewSrc(ex, "main"), previewSrc(ex, "alt"), ex.id);
  }
}

for (const [src, ids] of vistos) {
  if (src.startsWith("/")) {
    const file = path.join(root, "public", src.replace(/^\//, ""));
    assert.equal(fs.existsSync(file), true, src + " no está en public");
    const buf = fs.readFileSync(file);
    assert.equal(buf.slice(0, 6).toString("ascii"), "GIF89a", src);
    assert.ok(buf.length > 1000, src);
  }
}

const remotos = [...vistos.keys()].filter((src) => src.startsWith("http"));
for (const src of remotos) {
  const res = await fetch(src, { method: "GET" });
  assert.equal(res.status, 200, src);
  const tipo = res.headers.get("content-type") || "";
  assert.match(tipo, /gif|image|octet-stream/i, src + " " + tipo);
  const buf = Buffer.from(await res.arrayBuffer());
  assert.equal(buf.slice(0, 6).toString("ascii"), "GIF89a", src);
  assert.ok(buf.length > 1000, src);
}

console.log("calor gif ok", vistos.size, "clips,", remotos.length, "en el catálogo");
