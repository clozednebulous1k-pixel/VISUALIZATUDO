import { NextResponse } from "next/server";
import { fetchUserAdAccounts } from "@/services/metaAdsService";

export async function GET() {
  const token = process.env.META_ACCESS_TOKEN;
  if (!token) {
    return NextResponse.json({
      error: "Token não configurado",
      accounts: [],
    });
  }

  try {
    const rawAccounts = await fetchUserAdAccounts(token);
    const accounts = rawAccounts.map((acc: any) => ({
      id: acc.id.replace("act_", "comp_"),
      name: acc.name || `Conta ${acc.account_id}`,
      adAccountId: acc.id,
      active: acc.account_status === 1,
      currency: acc.currency,
      timezone: acc.timezone_name,
    }));

    return NextResponse.json({ accounts });
  } catch (error: any) {
    console.error("Erro ao listar contas:", error);
    return NextResponse.json({
      error: error.message,
      accounts: [],
    });
  }
}
