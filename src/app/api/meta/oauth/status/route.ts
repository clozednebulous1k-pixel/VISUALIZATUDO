import { connection, NextRequest, NextResponse } from "next/server";
import { getMetaOAuthConfig } from "@/lib/metaOAuth";

export async function GET(request: NextRequest) {
  await connection();
  const { configured, redirectUri } = getMetaOAuthConfig(request);
  return NextResponse.json({
    configured,
    redirectUri,
  });
}
