import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { db } from "./db";
import { readSession } from "./session";

/** Camada de acesso: toda tela e ação do painel passa por aqui. */
export const getCurrentUser = cache(async () => {
  const session = await readSession();
  if (!session) return null;
  return db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, name: true, email: true, role: true },
  });
});

export async function requireUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/entrar");
  return user;
}

export async function requireBusiness() {
  const user = await requireUser();
  const business = await db.business.findUnique({
    where: { ownerId: user.id },
    include: { subscription: true, connections: true },
  });
  if (!business) {
    if (user.role === "ADMIN") redirect("/admin");
    redirect("/cadastro");
  }
  return { user, business };
}

export async function requireAdmin() {
  const user = await requireUser();
  if (user.role !== "ADMIN") redirect("/painel");
  return user;
}
