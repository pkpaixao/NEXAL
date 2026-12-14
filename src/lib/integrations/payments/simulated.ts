import { randomUUID } from "node:crypto";
import type { PaymentGateway } from "./types";

/**
 * Gateway simulado: cartão é aprovado na hora; Pix gera um código fictício e fica
 * pendente até alguém clicar em "Simular pagamento" no painel.
 */
export class SimulatedPaymentGateway implements PaymentGateway {
  readonly simulated = true;

  async createCustomer() {
    return { customerId: `sim_cus_${randomUUID().slice(0, 8)}` };
  }

  async createCharge(input: Parameters<PaymentGateway["createCharge"]>[0]) {
    const id = `sim_chg_${randomUUID().slice(0, 12)}`;
    if (input.method === "CARD") {
      return { gatewayChargeId: id, status: "PAID" as const };
    }
    const amount = (input.amountCents / 100).toFixed(2);
    return {
      gatewayChargeId: id,
      status: "PENDING" as const,
      pixCopyPaste: `00020126SIMULADO-NEXAL-${id}-5204000053039865406${amount}5802BR`,
    };
  }

  async getChargeStatus() {
    return "PENDING" as const;
  }
}
