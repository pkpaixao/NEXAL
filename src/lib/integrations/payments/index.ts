import "server-only";
import { SimulatedPaymentGateway } from "./simulated";
import type { PaymentGateway } from "./types";

export type { PaymentGateway, PaymentMethod } from "./types";

export function getPaymentGateway(): PaymentGateway {
  // PAYMENT_PROVIDER=asaas entra aqui quando houver conta PJ.
  return new SimulatedPaymentGateway();
}
