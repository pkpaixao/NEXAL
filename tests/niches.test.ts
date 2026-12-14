import { describe, expect, it } from "vitest";
import { NICHE_LIST, resolveArea } from "@/lib/domain/niches";

describe("área de atuação por nicho", () => {
  it("só alimentação usa raio", () => {
    for (const n of NICHE_LIST) {
      const usesRadius = n.areaOptions.some((a) => a.type === "RADIUS");
      expect(usesRadius).toBe(n.id === "FOOD");
    }
  });

  it("aceita raio válido para alimentação e recusa para serviços", () => {
    expect(resolveArea("FOOD", "RADIUS", 3).radiusKm).toBe(3);
    expect(() => resolveArea("FOOD", "RADIUS", 50)).toThrow();
    expect(() => resolveArea("SERVICES", "RADIUS", 3)).toThrow();
    expect(resolveArea("SERVICES", "NEIGHBORHOOD").label).toBe("Meu bairro");
  });

  it("a área padrão de cada nicho está entre as opções", () => {
    for (const n of NICHE_LIST) {
      expect(n.areaOptions.some((a) => a.type === n.defaultArea)).toBe(true);
    }
  });
});
