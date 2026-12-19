import { describe, expect, it } from "vitest";
import { authorize, ForbiddenError } from "@/controllers/core/authorize";
import { fail, ok } from "@/controllers/core/result";

describe("authorize", () => {
  it("permite a cada rol solo sus secciones", () => {
    expect(() => authorize({ id: "1", name: "A", role: "ADMIN" }, "configuracion")).not.toThrow();
    expect(() => authorize({ id: "2", name: "V", role: "VENTAS" }, "presupuesto")).not.toThrow();
    expect(() => authorize({ id: "2", name: "V", role: "VENTAS" }, "inventarioEditar")).toThrow(ForbiddenError);
    expect(() => authorize({ id: "3", name: "L", role: "LOGISTICA" }, "crm")).toThrow(ForbiddenError);
  });
});

describe("ActionResult", () => {
  it("ok y fail construyen resultados uniformes", () => {
    expect(ok()).toEqual({ ok: true });
    expect(ok("Guardado")).toEqual({ ok: true, message: "Guardado" });
    expect(fail("Error")).toEqual({ ok: false, message: "Error" });
  });
});
