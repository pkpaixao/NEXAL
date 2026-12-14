import { describe, expect, it } from "vitest";
import { applyNicheFactor, contributionMargin, quote } from "@/lib/domain/pricing";

describe("preço por nicho", () => {
  it("mantém o preço base no fator 1,0", () => {
    expect(quote("GOLD", "FOOD", "MONTHLY_PLUS_MEDIA").monthlyFeeCents).toBe(19700);
    expect(quote("PLATINUM", "SERVICES", "MONTHLY_PLUS_MEDIA").monthlyFeeCents).toBe(39700);
    expect(quote("DIAMOND", "FOOD", "MONTHLY_PLUS_MEDIA").monthlyFeeCents).toBe(69700);
  });

  it("bate com a tabela do escopo para saúde (1,3×) e premium (1,6×)", () => {
    expect(["GOLD", "PLATINUM", "DIAMOND"].map((p) => quote(p as "GOLD", "HEALTH", "MONTHLY_PLUS_MEDIA").monthlyFeeCents / 100)).toEqual([257, 517, 907]);
    expect(["GOLD", "PLATINUM", "DIAMOND"].map((p) => quote(p as "GOLD", "PREMIUM", "MONTHLY_PLUS_MEDIA").monthlyFeeCents / 100)).toEqual([317, 637, 1117]);
  });

  it("arredonda para preço terminado em 7", () => {
    expect(applyNicheFactor(19700, 1.3)).toBe(25700);
  });

  it("sobe a verba sugerida em nichos de clique mais caro", () => {
    expect(quote("GOLD", "FOOD").mediaBudgetCents).toBe(30000);
    expect(quote("GOLD", "HEALTH").mediaBudgetCents).toBe(40000);
  });
});

describe("modelo de cobrança", () => {
  it("mensalidade + mídia: NEXAL cobra só a mensalidade", () => {
    const q = quote("PLATINUM", "FOOD", "MONTHLY_PLUS_MEDIA");
    expect(q.chargeCents).toBe(39700);
    expect(q.mediaPaidBy).toBe("CLIENT");
  });

  it("preço único: NEXAL cobra mensalidade + mídia com margem", () => {
    const q = quote("PLATINUM", "FOOD", "ALL_INCLUSIVE");
    expect(q.mediaPaidBy).toBe("NEXAL");
    expect(q.chargeCents).toBeGreaterThan(39700 + 60000);
  });

  it("margem do Platinum fica em torno de R$ 285 (72%), como no escopo", () => {
    const { marginCents, marginRate } = contributionMargin(39700);
    expect(Math.round(marginCents / 100)).toBe(285);
    expect(Math.round(marginRate * 100)).toBe(72);
  });
});
