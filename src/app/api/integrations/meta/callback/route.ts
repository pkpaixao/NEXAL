import { NextResponse, type NextRequest } from "next/server";
import { finishMetaConnection } from "@/app/painel/actions";

/** Retorno do login oficial do Facebook (usado quando ADS_PROVIDER=meta). */
export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const state = request.nextUrl.searchParams.get("state") ?? "";
  if (!code) {
    return NextResponse.redirect(new URL("/painel/conectar?erro=autorizacao-negada", request.url));
  }
  try {
    await finishMetaConnection(code, state);
  } catch {
    return NextResponse.redirect(new URL("/painel/conectar?erro=falha-na-conexao", request.url));
  }
  return NextResponse.redirect(new URL("/painel/campanhas?conectado=1", request.url));
}
