import { expect, test } from "@playwright/test";

async function empezarPush(page) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  const ask = page.locator("[data-esfuerzo-ask]");
  if (await ask.count()) await ask.getByRole("radio", { name: "No" }).click();
}

test("rotación de hombro se entiende y a1 puede ser press con mangueras", async ({ page }, info) => {
  test.setTimeout(90000);
  await empezarPush(page);

  await expect(page.getByRole("radio", { name: "Relajado" })).toHaveCount(0);
  await expect(page.getByRole("radio", { name: "Espartano" })).toHaveCount(0);
  await expect(page.locator("[data-a1-alterno]")).toHaveCount(1);

  for (const id of ["wRotE", "wRotI"]) {
    const img = page.locator("[data-ex-id='" + id + "'] [data-gif-mini] img");
    await img.scrollIntoViewIfNeeded();
    await expect(img).toHaveAttribute("src", new RegExp("/previews/" + id + "\\.gif"));
    await expect.poll(async () => img.evaluate((el) => (el.complete && el.naturalWidth) || 0)).toBeGreaterThan(200);
  }
  await page.locator("[data-ex-id='wRotE']").getByRole("button", { name: "Técnica y notas" }).click();
  await expect(page.locator("[data-ex-id='wRotE'] [data-tips]")).toContainText("dorso de la mano");
  await page.locator("[data-ex-id='wRotI']").getByRole("button", { name: "Técnica y notas" }).click();
  await expect(page.locator("[data-ex-id='wRotI'] [data-tips]")).toContainText("palma hacia adentro");

  const a6 = page.locator("[data-ex-id='a6']");
  await expect(a6.locator("[data-a1-alterno]")).toHaveCount(0);
  await expect(a6.getByRole("button", { name: /Variante:/ })).toHaveCount(0);

  const a1 = page.locator("[data-ex-id='a1']");
  await a1.scrollIntoViewIfNeeded();
  const abrir = a1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(a1.locator("[data-maquina-linea]")).toHaveText("en poleas");
  await expect(a1.locator("[data-gif-mini] img")).toHaveAttribute("src", /cable-seated-chest-press\.gif/);
  for (const serie of ["S1", "S2", "S3", "S4"]) await expect(a1.getByText(serie, { exact: true })).toBeVisible();
  const pesoAntes = await a1.locator("[data-set-input='peso']").inputValue();
  const repsAntes = await a1.locator("[data-set-input='reps']").inputValue();

  await a1.locator("[data-a1-alterno]").click();
  await expect(a1).toContainText("Chest press en banca con mangueras");
  await expect(a1.locator("[data-maquina-linea]")).toHaveCount(0);
  await expect(a1.locator("[data-gif-mini] img")).toHaveAttribute("src", /band-bench-press\.gif/);
  await expect(a1.locator("[data-gif-mini] img")).not.toHaveAttribute("src", /cable/);
  for (const serie of ["S1", "S2", "S3", "S4"]) await expect(a1.getByText(serie, { exact: true })).toBeVisible();
  await expect(a1.locator("[data-set-input='peso']")).toHaveValue(pesoAntes);
  await expect(a1.locator("[data-set-input='reps']")).toHaveValue(repsAntes);
  await expect(a6.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  await expect(page.locator("[data-a1-alterno]")).toHaveCount(1);

  if (info.project.name === "iphone-14-light-chromium") {
    await a1.screenshot({ path: "/opt/cursor/artifacts/a1-mangueras.png" });
    const rot = page.locator("[data-ex-id='wRotE']");
    await rot.scrollIntoViewIfNeeded();
    await rot.screenshot({ path: "/opt/cursor/artifacts/wRotE-ficha.png" });
  }

  await a1.locator("[data-a1-alterno]").click();
  await expect(a1.getByRole("button", { name: "Cerrar ejercicio" })).toContainText("Chest press");
  await expect(a1.getByRole("button", { name: "Cerrar ejercicio" })).not.toContainText("mangueras");
  await expect(a1.locator("[data-a1-alterno]")).toHaveText("En banca con mangueras");
  await expect(a1.locator("[data-maquina-linea]")).toHaveText("en poleas");
  await expect(a1.locator("[data-gif-mini] img")).toHaveAttribute("src", /cable-seated-chest-press\.gif/);
  await expect(a1.locator("[data-set-input='peso']")).toHaveValue(pesoAntes);
  await expect(a1.locator("[data-set-input='reps']")).toHaveValue(repsAntes);
});

test("un borrador conserva el press con mangueras y no revive otras variantes", async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem("trk_gymu_draft_v4", JSON.stringify({
      dayId: "A",
      gymId: "habitual",
      logs: {
        a1: { v: "alt", banda: true, sets: [{ w: 22, r: 9, done: false }, { w: 22, r: 9, done: false }, { w: 22, r: 9, done: false }, { w: 22, r: 9, done: false }] },
        a6: { v: "alt", opt: "otra", sets: [{ w: 40, r: 8, done: false }] },
      },
    }));
  });
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator(".sess-head")).toBeVisible();
  const a1 = page.locator("[data-ex-id='a1']");
  await a1.scrollIntoViewIfNeeded();
  const abrir = a1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(a1).toContainText("mangueras");
  await expect(a1.locator("[data-set-input='peso']").first()).toHaveValue("22");
  await expect(a1.locator("[data-set-input='reps']").first()).toHaveValue("9");
  await expect(a1.locator("[data-gif-mini] img")).toHaveAttribute("src", /band-bench-press\.gif/);

  const a6 = page.locator("[data-ex-id='a6']");
  await a6.scrollIntoViewIfNeeded();
  const abrir6 = a6.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir6.count()) await abrir6.click();
  await expect(a6).toContainText("Press inclinado");
  await expect(a6).not.toContainText("Máquina Inclinado");
  await expect(a6.locator("[data-a1-alterno]")).toHaveCount(0);
  await expect(a6.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  await a6.getByRole("button", { name: "Más", exact: true }).click();
  await expect(a6.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  await expect(a6.locator("[data-set-input='peso']").first()).toHaveValue("40");
});
