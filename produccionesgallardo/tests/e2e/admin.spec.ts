import { expect, test } from "@playwright/test";
import { login, trackErrors } from "./helpers";

test("sin sesión, el panel redirige al login", async ({ page }) => {
  await page.goto("/admin/crm");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("credenciales inválidas muestran un error genérico", async ({ page }) => {
  await page.goto("/admin/login");
  await page.getByLabel("Correo").fill("admin@produccionesgallardo.com");
  await page.getByLabel("Contraseña").fill("incorrecta");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText(/Credenciales inválidas/);
});

test("el administrador recorre todas las vistas del panel", async ({ page }) => {
  const errors = trackErrors(page);
  await login(page, "admin");
  await expect(page.getByRole("heading", { name: /Hola, Administrador/ })).toBeVisible();
  for (const [path, title] of [
    ["/admin/calendario", "Calendario maestro"],
    ["/admin/crm", "CRM de solicitudes"],
    ["/admin/inventario", "Inventario y activos propios"],
    ["/admin/configuracion", "Configuración del sistema y agente IA"],
  ] as const) {
    const res = await page.goto(path);
    expect(res?.status(), path).toBe(200);
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
  }
  expect(errors).toEqual([]);
});

test("Ventas no puede entrar a Configuración ni ve el enlace", async ({ page }) => {
  await login(page, "ventas");
  await expect(page.getByRole("link", { name: "Configuración" })).toHaveCount(0);
  await page.goto("/admin/configuracion");
  await expect(page).toHaveURL(/\/admin\?denegado=1$/);
  await expect(page.getByText("No tienes permiso para acceder a esa sección.")).toBeVisible();
});

test("cerrar sesión vuelve al login", async ({ page }) => {
  await login(page, "logistica");
  await page.getByRole("button", { name: "Salir" }).first().click();
  await expect(page).toHaveURL(/\/admin\/login$/);
});
