import { NextRequest, NextResponse } from "next/server";
import { META_OAUTH_SESSION_COOKIE } from "@/lib/metaOAuth";
import {
  deletePendingOAuthSession,
  getPendingOAuthSession,
} from "@/services/connectedAccountsStore";

export async function GET(request: NextRequest) {
  const sessionId = request.cookies.get(META_OAUTH_SESSION_COOKIE)?.value;
  if (!sessionId) {
    return NextResponse.json(
      { error: "Nenhuma sessão de autenticação do Facebook encontrada ou sessão expirada." },
      { status: 404 }
    );
  }

  const session = await getPendingOAuthSession(sessionId);
  if (!session) {
    const res = NextResponse.json(
      { error: "Sessão do Facebook expirada. Clique novamente em Conectar com Facebook." },
      { status: 404 }
    );
    res.cookies.delete(META_OAUTH_SESSION_COOKIE);
    return res;
  }

  // Nunca retorna o accessToken para o navegador
  return NextResponse.json({
    fbUser: {
      id: session.fbUserId,
      name: session.fbUserName,
    },
    tokenExpiresAt: session.tokenExpiresAt,
    accounts: session.accounts,
  });
}

export async function DELETE(request: NextRequest) {
  const sessionId = request.cookies.get(META_OAUTH_SESSION_COOKIE)?.value;
  if (sessionId) {
    await deletePendingOAuthSession(sessionId);
  }
  const res = NextResponse.json({ success: true });
  res.cookies.delete(META_OAUTH_SESSION_COOKIE);
  return res;
}
