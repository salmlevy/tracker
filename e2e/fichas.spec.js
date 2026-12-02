import { expect, test } from "@playwright/test";

async function abrirTarjeta(card) {
  await card.evaluate((node) => {
    const sc = node.closest(".app-scroll") || document.querySelector(".app-scroll");
    const head = document.querySelector(".sess-head");
    const bajo = head ? head.getBoundingClientRect().bottom : 0;
    if (!sc) return;
    sc.scrollTop += node.getBoundingClientRect().top - bajo - 8;
  });
  const abrir = card.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
}

async function abrirPush(page) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
}

function rgb(color) {
  return (String(color).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
}

async function encuadrar(page, card) {
  await card.evaluate((node) => {
    const sc = node.closest(".app-scroll") || document.querySelector(".app-scroll");
    const head = document.querySelector(".sess-head");
    const bajo = head ? head.getBoundingClientRect().bottom : 0;
    if (!sc) return;
    sc.scrollTop += node.getBoundingClientRect().top - bajo - 8;
  });
}

test("al empezar no pregunta el esfuerzo y al cerrar sí", async ({ page }, info) => {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator("[data-gym-id='gym-technogym']")).toContainText("Navy");
  await page.getByRole("button", { name: /Push/ }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await expect(page.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
  await expect(page.locator("[data-hombro-ask]")).toHaveCount(0);
  await expect(page.locator("[data-molestia-ask]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(page.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  const ask = page.locator("[data-esfuerzo-cierre]");
  await expect(ask).toBeVisible();
  await expect(ask).toContainText("empujarle");
  if (info.project.name === "iphone-14-light-webkit") {
    await page.screenshot({ path: "/opt/cursor/artifacts/esfuerzo-cierre-iphone14.png" });
  }
  if (info.project.name === "iphone-14-dark-webkit") {
    await page.screenshot({ path: "/opt/cursor/artifacts/esfuerzo-cierre-iphone14-oscuro.png" });
  }
  await ask.getByRole("radio", { name: "Hoy normal" }).click();
  await expect(page.locator("[data-extras]")).toHaveCount(0);
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  expect(guardado[guardado.length - 1].empuje).toBeUndefined();
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator("[data-dolor-ex]")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='a1r']")).toHaveCount(0);
  const primera = page.locator("[data-ex-id]").first();
  const mas = primera.getByRole("button", { name: "Más", exact: true });
  if (await mas.count()) await mas.click();
  await expect(page.locator("[data-dolor-ex]")).toHaveCount(0);
});

test("acordeón, nota a lo ancho, borde y contador", async ({ page }, info) => {
  await abrirPush(page);
  const cards = page.locator("[data-ex-id]");
  const primera = cards.first();
  const segunda = cards.nth(1);
  const tercera = cards.nth(2);
  await expect(page.locator("[data-progreso]")).toHaveText(/^0\/\d+$/);
  const head = await page.locator(".sess-head").boundingBox();
  const prog = await page.locator("[data-progreso]").boundingBox();
  expect(prog.y).toBeGreaterThanOrEqual(head.y - 1);
  expect(prog.y + prog.height).toBeLessThanOrEqual(head.y + head.height + 1);
  expect(head.height).toBeLessThan(96);
  const progEntero = await page.locator("[data-progreso]").evaluate((el) => el.scrollWidth <= el.clientWidth + 2);
  expect(progEntero).toBe(true);

  await expect(primera).toHaveAttribute("data-estado", "nada");
  const nota = primera.locator("textarea.note-field");
  await expect(nota).toBeVisible();
  const notaBox = await nota.boundingBox();
  const iconos = await primera.locator("[data-note-icons]").boundingBox();
  const tarjeta = await primera.boundingBox();
  expect(iconos.y).toBeGreaterThanOrEqual(notaBox.y + notaBox.height - 4);
  expect(notaBox.width).toBeGreaterThan(tarjeta.width * 0.72);
  await nota.fill("nota ancha");
  await expect(nota).toHaveValue("nota ancha");
  if (info.project.name === "iphone-14-light-webkit") {
    await primera.locator("[data-note-panel]").screenshot({ path: "/opt/cursor/artifacts/nota-grok-iphone14.png" });
  }
  if (info.project.name === "iphone-14-dark-webkit") {
    await primera.locator("[data-note-panel]").screenshot({ path: "/opt/cursor/artifacts/nota-grok-iphone14-oscuro.png" });
  }
  const sinCorte = await nota.evaluate((el) => el.value === "nota ancha" && el.scrollWidth <= el.clientWidth + 8);
  expect(sinCorte).toBe(true);

  await abrirTarjeta(segunda);
  await expect(segunda).toHaveAttribute("data-abierto", "1");
  await expect(primera).toHaveAttribute("data-abierto", "0");
  await abrirTarjeta(tercera);
  await expect(tercera).toHaveAttribute("data-abierto", "1");
  await expect(segunda).toHaveAttribute("data-abierto", "0");

  await abrirTarjeta(primera);
  await expect(primera).toHaveAttribute("data-abierto", "1");
  await expect(tercera).toHaveAttribute("data-abierto", "0");
  await primera.locator("button").filter({ hasText: "✓" }).last().click();
  await expect(primera).toHaveAttribute("data-estado", "media");
  const amarillo = rgb(await primera.evaluate((el) => getComputedStyle(el).borderTopColor));
  expect(amarillo[0]).toBeGreaterThan(180);
  expect(amarillo[1]).toBeGreaterThan(140);
  expect(amarillo[2]).toBeLessThan(120);

  if (info.project.name === "iphone-14-light-webkit") {
    await encuadrar(page, primera);
    await page.screenshot({ path: "/opt/cursor/artifacts/tarjeta-amarilla-nota-iphone14.png" });
  }
  if (info.project.name === "iphone-14-dark-webkit") {
    await encuadrar(page, tercera);
    await abrirTarjeta(tercera);
    await page.screenshot({ path: "/opt/cursor/artifacts/tarjeta-blanca-nota-iphone14-oscuro.png" });
    await abrirTarjeta(primera);
  }

  for (let i = 0; i < 8 && await primera.getAttribute("data-estado") !== "listo"; i++) {
    const marca = primera.locator("button").filter({ hasText: "✓" }).last();
    if (await marca.count() === 0) break;
    await marca.click();
  }
  await expect(primera).toHaveAttribute("data-estado", "listo");
  if (await primera.getAttribute("data-abierto") !== "1") {
    await abrirTarjeta(primera);
  }
  const verde = rgb(await primera.evaluate((el) => getComputedStyle(el).borderTopColor));
  expect(verde[1]).toBeGreaterThan(verde[0]);
  expect(verde[1]).toBeGreaterThan(140);
  await expect(page.locator("[data-progreso]")).toHaveText(/^1\/\d+$/);

  if (info.project.name === "iphone-14-light-webkit") {
    await encuadrar(page, primera);
    await page.screenshot({ path: "/opt/cursor/artifacts/tarjeta-verde-nota-iphone14.png" });
    await abrirTarjeta(tercera);
    await encuadrar(page, tercera);
    await page.screenshot({ path: "/opt/cursor/artifacts/tarjeta-blanca-contador-iphone14.png" });
  }
});
