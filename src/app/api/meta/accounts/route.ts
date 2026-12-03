import { connection, NextRequest, NextResponse } from "next/server";
import { fetchUserAdAccounts, formatAdAccountId } from "@/services/metaAdsService";
import {
  listConnectedAccounts,
  removeConnectedAccount,
  toPublicAccount,
  upsertConnectedAccount,
} from "@/services/connectedAccountsStore";
import {
  encryptOAuthCookiePayload,
  META_CONNECTED_COOKIE,
  readConnectedAccountsCookie,
} from "@/lib/metaOAuth";

const DEFAULT_FALLBACK_ACCOUNTS = [
  {
    id: "act_1778751136912169",
    name: "Conta 01 - Alívio Ativo",
    adAccountId: "act_1778751136912169",
    active: true,
    currency: "BRL",
    connectedVia: "env" as const,
    hasCustomToken: false,
    createdAt: "2026-01-15",
  },
  {
    id: "act_2252482918830875",
    name: "Alessandro Silva",
    adAccountId: "act_2252482918830875",
    active: true,
    currency: "BRL",
    connectedVia: "env" as const,
    hasCustomToken: false,
    createdAt: "2026-02-10",
  },
];

export async function GET(request: NextRequest) {
  await connection();
  const storedRecords = await listConnectedAccounts();
  const storedPublic = storedRecords.map(toPublicAccount);
  const cookieAccounts = readConnectedAccountsCookie(request).map(({ accessToken, ...rest }) => ({
    ...rest,
    hasCustomToken: Boolean(accessToken),
  }));

  let envAccounts: any[] = [];
  const token = process.env.META_ACCESS_TOKEN;

  if (token) {
    try {
      const rawAccounts = await fetchUserAdAccounts(token);
      envAccounts = rawAccounts.map((acc: any) => {
        const formattedId = formatAdAccountId(String(acc.id || acc.account_id || ""));
        return {
          id: formattedId,
          name: acc.name || `Conta ${acc.account_id}`,
          adAccountId: formattedId,
          active: acc.account_status === 1,
          currency: acc.currency || "BRL",
          timezone: acc.timezone_name,
          connectedVia: "env" as const,
          hasCustomToken: false,
          createdAt: new Date().toISOString(),
        };
      });
    } catch (error: any) {
      console.warn("Falha ao buscar contas do META_ACCESS_TOKEN global:", error?.message);
    }
  }

  // Prioridade: contas salvas via OAuth/manual > cookie fallback > contas do token global > defaults
  const mergedMap = new Map<string, any>();

  for (const acc of storedPublic) {
    mergedMap.set(formatAdAccountId(acc.adAccountId), acc);
  }
  for (const acc of cookieAccounts) {
    const id = formatAdAccountId(acc.adAccountId);
    if (!mergedMap.has(id)) {
      mergedMap.set(id, acc);
    }
  }
  for (const acc of envAccounts) {
    const id = formatAdAccountId(acc.adAccountId);
    if (!mergedMap.has(id)) {
      mergedMap.set(id, acc);
    }
  }

  if (mergedMap.size === 0) {
    for (const acc of DEFAULT_FALLBACK_ACCOUNTS) {
      mergedMap.set(acc.id, acc);
    }
  } else {
    // Mantém compatibilidade caso o env global não tenha retornado contas
    if (envAccounts.length === 0) {
      for (const acc of DEFAULT_FALLBACK_ACCOUNTS) {
        if (!mergedMap.has(acc.id)) {
          mergedMap.set(acc.id, acc);
        }
      }
    }
  }

  return NextResponse.json({ accounts: Array.from(mergedMap.values()) });
}

// Endpoint para conectar nova conta/BM manualmente (com ou sem token próprio)
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, adAccountId, customToken } = body;

    if (!adAccountId || !name) {
      return NextResponse.json(
        { error: "Nome e ID da conta são obrigatórios." },
        { status: 400 }
      );
    }

    const cleanId = formatAdAccountId(String(adAccountId));

    const record = await upsertConnectedAccount({
      name: String(name).trim(),
      adAccountId: cleanId,
      active: true,
      currency: "BRL",
      connectedVia: "manual",
      accessToken: customToken ? String(customToken).trim() : undefined,
    });

    return NextResponse.json({
      success: true,
      account: toPublicAccount(record),
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// Endpoint para desconectar uma conta conectada via OAuth ou manual
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID da conta é obrigatório." }, { status: 400 });
    }

    await removeConnectedAccount(id);
    const normalizedId = formatAdAccountId(id);
    const response = NextResponse.json({ success: true, removedId: normalizedId });

    const remainingCookie = readConnectedAccountsCookie(request).filter(
      (a) => formatAdAccountId(a.adAccountId) !== normalizedId
    );
    if (remainingCookie.length === 0) {
      response.cookies.delete(META_CONNECTED_COOKIE);
    } else {
      const packed = encryptOAuthCookiePayload(remainingCookie);
      if (packed) {
        response.cookies.set(META_CONNECTED_COOKIE, packed, {
          httpOnly: true,
          sameSite: "lax",
          secure: request.url.startsWith("https://"),
          path: "/",
          maxAge: 60 * 60 * 24 * 60,
        });
      }
    }

    return response;
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
