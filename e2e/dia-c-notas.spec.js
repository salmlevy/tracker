import { expect, test } from "@playwright/test";

test("día C: lado, body saw, extras al final y espacio en la nota", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator("[data-gym-id='gym-technogym']")).toContainText("Navy");
  await page.getByRole("button", { name: /Legs/ }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();

  const ask = page.locator("[data-esfuerzo-ask]");
  const primero = page.locator("[data-ex-id]").first();
  await expect(ask).toContainText("meterle más");
  const [arriba, abajo] = await Promise.all([
    primero.evaluate((el) => el.getBoundingClientRect().top),
    ask.evaluate((el) => el.getBoundingClientRect().top),
  ]);
  expect(abajo).toBeGreaterThan(arriba);

  const c14 = page.locator("[data-ex-id='c14']");
  await c14.scrollIntoViewIfNeeded();
  await expect(c14.getByRole("radio", { name: "Body saw" })).toHaveAttribute("aria-checked", "true");
  await expect(c14.getByRole("radio", { name: "Rueda" })).toBeVisible();
  await c14.screenshot({ path: "/opt/cursor/artifacts/c14-body-saw-navy.png" });

  const c15 = page.locator("[data-ex-id='c15']");
  await c15.scrollIntoViewIfNeeded();
  const abrir = c15.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(c15.locator("[data-aclaracion-lado]")).toContainText("cada lado");
  await expect(c15.locator("[data-aclaracion-lado]")).toContainText("tiempo");
  await c15.locator("[data-aclaracion-lado]").screenshot({ path: "/opt/cursor/artifacts/aclaracion-plancha-lateral.png" });

  const c1 = page.locator("[data-ex-id='c1']");
  await c1.scrollIntoViewIfNeeded();
  const abrirC1 = c1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirC1.count()) await abrirC1.click();
  await expect(c1.locator("[data-aclaracion-lado]")).toContainText("dos lados");
  const nota = c1.locator("textarea.note-field");
  await nota.click();
  const cursor = await nota.evaluate((el) => {
    const antes = getComputedStyle(el).touchAction;
    let prevented = null;
    const onKey = (ev) => { if (ev.key === " ") prevented = ev.defaultPrevented; };
    el.addEventListener("keydown", onKey);
    el.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true, cancelable: true }));
    el.removeEventListener("keydown", onKey);
    return { touch: antes, prevented };
  });
  expect(cursor.touch).toBe("auto");
  expect(cursor.prevented).toBe(false);

  await page.evaluate(() => {
    const el = document.activeElement;
    if (el && el.blur) el.blur();
  });
  await ask.scrollIntoViewIfNeeded();
  await ask.getByRole("radio", { name: "Sí" }).click();
  await expect(ask).toBeVisible();
  await expect(page.locator("[data-esfuerzo-extras]")).toBeVisible();
  await expect(page.locator("[data-extra='1']")).toHaveCount(0);
  await ask.locator("[data-cuantos-extras='1']").click();
  await expect(page.locator("[data-extra='1']")).toHaveCount(1);
  await ask.screenshot({ path: "/opt/cursor/artifacts/meterle-mas-extras.png" });
  await ask.locator("[data-quitar-extra-opcion='c6']").click();
  await expect(page.locator("[data-extra='1']")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='c1']")).toBeVisible();
});
