import { expect, test } from "@playwright/test";
import { login } from "./helpers";

test("en móvil, el menú lateral del panel navega entre secciones", async ({ page }) => {
  await login(page, "admin");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await page.locator('[role=dialog] a[href="/admin/inventario"]').click();
  await expect(page).toHaveURL(/\/admin\/inventario$/);
});

test("en móvil, el catálogo es usable sin desplazamiento horizontal", async ({ page }) => {
  await page.goto("/catalogo");
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});
