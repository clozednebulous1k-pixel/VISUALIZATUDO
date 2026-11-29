import { NextResponse } from "next/server";
import { Company, UserProfile } from "@/types";

// Base simulada com persistência em memória durante execução e compatível com Firebase
let companiesList: Company[] = [
  {
    id: "act_1778751136912169",
    name: "Conta 01 - Alívio Ativo",
    adAccountId: "act_1778751136912169",
    active: true,
    createdAt: "2026-01-15",
  },
  {
    id: "act_2252482918830875",
    name: "Alessandro Silva",
    adAccountId: "act_2252482918830875",
    active: true,
    createdAt: "2026-02-10",
  },
];

let clientUsers: Array<{ email: string; name: string; companyId: string; role: "CLIENT" }> = [
  {
    email: "cliente@alivioativo.com",
    name: "Diretoria - Alívio Ativo",
    companyId: "act_1778751136912169",
    role: "CLIENT",
  },
];

export async function GET() {
  return NextResponse.json({
    companies: companiesList,
    clients: clientUsers,
  });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { name, email, companyId, password } = body;

    if (!email || !name || !companyId) {
      return NextResponse.json({ error: "Preencha todos os campos obrigatórios." }, { status: 400 });
    }

    const newClient = {
      email,
      name,
      companyId,
      role: "CLIENT" as const,
    };

    clientUsers.push(newClient);

    return NextResponse.json({ success: true, client: newClient });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
