/**
 * Contrato do gateway de pagamento (assinatura por cartão e Pix).
 * Candidatos para a implementação real: Asaas ou Pagar.me (precisam de conta PJ).
 */
export type PaymentMethod = "PIX" | "CARD";

export type Charge = {
  gatewayChargeId: string;
  status: "PENDING" | "PAID" | "FAILED";
  /** Código Pix copia e cola, quando o método for Pix. */
  pixCopyPaste?: string;
};

export interface PaymentGateway {
  readonly simulated: boolean;
  createCustomer(input: { name: string; email: string; businessName: string }): Promise<{ customerId: string }>;
  createCharge(input: {
    customerId: string;
    amountCents: number;
    description: string;
    dueDate: Date;
    method: PaymentMethod;
    /** Cartão: no gateway real, um token gerado no navegador. Nunca o número do cartão. */
    cardToken?: string;
  }): Promise<Charge>;
  /** Consulta se uma cobrança foi paga (o gateway real também avisa por webhook). */
  getChargeStatus(gatewayChargeId: string): Promise<Charge["status"]>;
}
