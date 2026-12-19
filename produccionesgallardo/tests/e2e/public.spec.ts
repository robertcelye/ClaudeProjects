import { expect, test } from "@playwright/test";
import { trackErrors } from "./helpers";

test("la landing muestra la propuesta de valor y lleva a cotizar", async ({ page }) => {
  const errors = trackErrors(page);
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.locator("#cobertura")).toBeVisible();
  await page.getByRole("link", { name: /Cotizar/ }).first().click();
  await expect(page).toHaveURL(/\/cotizar/);
  expect(errors).toEqual([]);
});

test("el catálogo filtra por búsqueda y abre la ficha técnica", async ({ page }) => {
  await page.goto("/catalogo");
  await expect(page.getByRole("heading", { name: "Equipos y especificaciones" })).toBeVisible();
  const cards = page.locator("main button.panel");
  const total = await cards.count();
  expect(total).toBeGreaterThan(3);
  await page.getByPlaceholder(/Buscar equipo/).fill("pantalla");
  await expect.poll(() => cards.count()).toBeLessThan(total);
  await expect(cards.first()).toContainText(/Pantalla/i);
});

test("la API de salud y los endpoints protegidos responden correctamente", async ({ request }) => {
  expect((await request.get("/api/health")).status()).toBe(200);
  expect((await request.get("/api/admin/feed")).status()).toBe(401);
  expect((await request.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=malo&hub.challenge=1")).status()).toBe(403);
  const ok = await request.get("/api/whatsapp/webhook?hub.mode=subscribe&hub.verify_token=e2e-verify&hub.challenge=777");
  expect(await ok.text()).toBe("777");
});
