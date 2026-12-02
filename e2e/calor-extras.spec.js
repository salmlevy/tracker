import { expect, test } from "@playwright/test";

const CALOR = {
  Push: ["h4", "wEsc", "wA1", "wA2"],
  Pull: ["h4", "wEsc", "wB1", "wB2"],
  "Legs + Core": ["h4", "wEsc", "wC1", "wC2"],
};

async function empezar(page, nombre) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: new RegExp(nombre === "Legs + Core" ? "Legs" : nombre) }).click();
  await page.getByRole("button", { name: "Empezar " + nombre }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
}

async function gifVisible(img) {
  await expect(img).toHaveCount(1);
  await expect.poll(async () => img.evaluate((el) => (el.complete && el.naturalWidth) || 0), { timeout: 15000 }).toBeGreaterThan(0);
}

test("cada calentamiento muestra su gif y se puede ampliar", async ({ page }, info) => {
  test.setTimeout(120000);
  for (const [nombre, ids] of Object.entries(CALOR)) {
    await empezar(page, nombre);
    for (const id of ids) {
      const card = page.locator("[data-ex-id='" + id + "']");
      await card.scrollIntoViewIfNeeded();
      const img = card.locator("[data-gif-mini] img");
      await gifVisible(img);
      const src = await img.getAttribute("src");
      expect(src, id).toMatch(/\.gif/);
      const caja = await card.locator("[data-gif-mini]").boundingBox();
      expect(caja.width).toBeGreaterThan(60);
      expect(caja.height).toBeGreaterThan(60);
    }
  }
  await empezar(page, "Push");
  const mini = page.locator("[data-ex-id='wA1'] [data-gif-mini]");
  await mini.scrollIntoViewIfNeeded();
  await mini.click();
  const grande = page.locator("[data-gif-grande] img");
  await gifVisible(grande);
  await expect(grande).toHaveAttribute("src", /isometric-chest-squeeze\.gif/);
  if (info.project.name === "iphone-14-light-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/calor-gif-ampliado-claro.png" });
  }
  if (info.project.name === "iphone-14-dark-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/calor-gif-ampliado-oscuro.png" });
  }
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("[data-gif-grande]")).toHaveCount(0);
});

test("sí al cerrar propone extras con gif y se pueden registrar", async ({ page }, info) => {
  test.setTimeout(90000);
  await empezar(page, "Push");
  await expect(page.locator("[data-extras]")).toHaveCount(0);
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  const ask = page.locator("[data-esfuerzo-cierre]");
  await ask.getByRole("radio", { name: "Sí" }).click();
  const extras = page.locator("[data-extras]");
  await expect(extras).toBeVisible();
  await expect(extras).toContainText("Elev. Frontales");
  await expect(extras).toContainText("Crossover");
  for (const id of ["a4", "a7"]) {
    const card = extras.locator("[data-ex-id='" + id + "']");
    await gifVisible(card.locator("[data-gif-mini] img"));
    await card.locator("[data-gif-mini]").click();
    const grande = page.locator("[data-gif-grande] img");
    await gifVisible(grande);
    await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });
    await expect(page.locator("[data-gif-grande]")).toHaveCount(0);
  }
  const a4 = extras.locator("[data-ex-id='a4']");
  const peso = a4.locator("[data-set-input='peso']").first();
  await expect(peso).toHaveValue("30");
  await peso.fill("35");
  await peso.blur();
  await a4.getByRole("button", { name: "Listo serie 1" }).click();
  await expect(a4).toContainText("35");
  if (info.project.name === "iphone-14-light-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/extras-push-claro.png" });
  }
  if (info.project.name === "iphone-14-dark-webkit") {
    await page.screenshot({ path: "/opt/cursor/artifacts/extras-push-oscuro.png" });
  }
  await page.locator("[data-guardar-sesion]").click();
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  const sesion = guardado[guardado.length - 1];
  expect(sesion.empuje).toBe(true);
  expect(sesion.day).toBe("A");
  expect(sesion.logs.a4.sets[0].done).toBe(true);
  expect(sesion.logs.a4.sets[0].w).toBe(35);
  expect(sesion.logs.a7).toBeUndefined();

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Pull/ }).click();
  await page.getByRole("button", { name: "Empezar Pull" }).click();
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await page.locator("[data-esfuerzo-cierre]").getByRole("radio", { name: "Sí" }).click();
  const pull = page.locator("[data-extras]");
  await expect(pull).toContainText("Curl Inclinado");
  await expect(pull).toContainText("Hiperextensión");
  for (const id of ["b8", "b11"]) await gifVisible(pull.locator("[data-ex-id='" + id + "'] [data-gif-mini] img"));
  await page.locator("[data-esfuerzo-cierre]").getByRole("radio", { name: "Hoy normal" }).click();
  await expect(page.getByLabel("Guardado")).toBeVisible();

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Legs/ }).click();
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await page.locator("[data-esfuerzo-cierre]").getByRole("radio", { name: "Sí" }).click();
  const legs = page.locator("[data-extras]");
  await expect(legs).toContainText("Aductor");
  await expect(legs).toContainText("Reverse Crunch");
  for (const id of ["c6", "c10"]) await gifVisible(legs.locator("[data-ex-id='" + id + "'] [data-gif-mini] img"));
  const aductor = legs.locator("[data-ex-id='c6'] [data-set-input='peso']").first();
  await expect(aductor).toHaveValue("95");
});
