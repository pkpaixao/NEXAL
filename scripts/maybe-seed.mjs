// Usado no build da Vercel: recria os dados de demonstração só se SEED_DEMO_DATA=true.
import { execSync } from "node:child_process";

if (process.env.SEED_DEMO_DATA === "true") {
  if (process.env.VERCEL_ENV === "production" && !process.env.ADMIN_PASSWORD) {
    console.error("Defina ADMIN_PASSWORD antes de gerar dados de demonstração num link público.");
    process.exit(1);
  }
  execSync("npx tsx prisma/seed.ts", { stdio: "inherit" });
} else {
  console.log("SEED_DEMO_DATA diferente de true: sem dados de demonstração.");
}
