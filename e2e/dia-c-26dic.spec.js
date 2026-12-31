import { expect, test } from "@playwright/test";

async function empezarLegs(page) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Legs/ }).click();
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  const ask = page.locator("[data-esfuerzo-ask]");
  if (await ask.count()) await ask.getByRole("radio", { name: "No" }).click();
}

test("c13 deja escribir el peso y c4 separa máquina y banca", async ({ page }) => {
  test.setTimeout(90000);
  await empezarLegs(page);

  const c13 = page.locator("[data-ex-id='c13']");
  await c13.scrollIntoViewIfNeeded();
  const abrir = c13.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(c13).toContainText("mancuernas");
  const peso = c13.locator("[data-set-input='peso']");
  await expect(peso).toBeVisible();
  await expect(peso).toHaveValue("14");
  await peso.click();
  await peso.fill("14");
  await expect(peso).toHaveValue("14");

  const c4 = page.locator("[data-ex-id='c4']");
  await c4.scrollIntoViewIfNeeded();
  await expect(c4.locator("[data-gif-mini] img")).toHaveAttribute("src", /lever-hip-extension-v-2\.gif/);
  await expect(c4.getByRole("radio", { name: "Máquina" })).toHaveAttribute("aria-checked", "true");
  await c4.getByRole("radio", { name: "Banca" }).click();
  await expect(c4.locator("[data-gif-mini] img")).toHaveAttribute("src", /glute-bridge-two-legs-on-bench-male\.gif/);
  await expect(c4.getByRole("button", { name: "Abrir ejercicio" })).toContainText("Hip thrust en banca");
  const abrirC4 = c4.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirC4.count()) await abrirC4.click();
  await expect(c4.locator("[data-set-input='peso']")).toHaveCount(0);
  await c4.getByRole("radio", { name: "Máquina" }).click();
  await expect(c4.locator("[data-gif-mini] img")).toHaveAttribute("src", /lever-hip-extension-v-2\.gif/);
  await expect(c4.locator("[data-set-input='peso']")).toBeVisible();
});
