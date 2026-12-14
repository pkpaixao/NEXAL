import "server-only";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { db } from "../db";
import { isNicheId, resolveArea, type NicheId } from "../domain/niches";
import { isPlanId, type PlanId } from "../domain/plans";
import { startTrial } from "./billing";

export const signupSchema = z.object({
  ownerName: z.string().trim().min(2, "Informe seu nome."),
  email: z.string().trim().toLowerCase().email("E-mail inválido."),
  password: z.string().min(8, "A senha precisa ter ao menos 8 caracteres."),
  businessName: z.string().trim().min(2, "Informe o nome do negócio."),
  niche: z.string().refine(isNicheId, "Escolha o nicho."),
  address: z.string().trim().min(5, "Informe o endereço."),
  neighborhood: z.string().trim().min(2, "Informe o bairro."),
  city: z.string().trim().min(2, "Informe a cidade."),
  state: z.string().trim().length(2, "Use a sigla do estado (ex.: SP)."),
  whatsapp: z
    .string()
    .trim()
    .refine((v) => v.replace(/\D/g, "").length >= 10, "WhatsApp com DDD."),
  instagram: z.string().trim().optional(),
  areaType: z.string().min(1, "Escolha a área."),
  radiusKm: z.coerce.number().optional(),
  reportingAreas: z.string().trim().optional(),
  plan: z.string().refine(isPlanId, "Escolha o plano."),
  consent: z.literal("on", { message: "É preciso autorizar para continuar." }),
});

export type SignupInput = z.infer<typeof signupSchema>;

export class SignupError extends Error {}

export async function registerBusiness(input: SignupInput) {
  const niche = input.niche as NicheId;
  const area = resolveArea(niche, input.areaType, input.areaType === "RADIUS" ? input.radiusKm : undefined);
  const existing = await db.user.findUnique({ where: { email: input.email } });
  if (existing) throw new SignupError("Já existe uma conta com este e-mail. Entre com sua senha.");

  const passwordHash = await bcrypt.hash(input.password, 10);
  const user = await db.user.create({
    data: {
      email: input.email,
      name: input.ownerName,
      passwordHash,
      business: {
        create: {
          name: input.businessName,
          niche,
          address: input.address,
          neighborhood: input.neighborhood,
          city: input.city,
          state: input.state.toUpperCase(),
          whatsapp: input.whatsapp,
          instagram: input.instagram || null,
          areaType: area.type,
          radiusKm: area.radiusKm ?? null,
          reportingAreas: input.reportingAreas ?? "",
        },
      },
    },
    include: { business: true },
  });
  await startTrial({
    businessId: user.business!.id,
    niche,
    desiredPlan: input.plan as PlanId,
    ownerName: user.name,
    email: user.email,
    businessName: input.businessName,
  });
  return user;
}

export async function verifyLogin(email: string, password: string) {
  const user = await db.user.findUnique({ where: { email: email.trim().toLowerCase() } });
  if (!user) return null;
  const ok = await bcrypt.compare(password, user.passwordHash);
  return ok ? user : null;
}
