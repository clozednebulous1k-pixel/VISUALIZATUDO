import { NextRequest, NextResponse } from "next/server";
import { getMetaOAuthConfig } from "@/lib/metaOAuth";

export async function GET(request: NextRequest) {
  const { configured, redirectUri } = getMetaOAuthConfig(request);
  return NextResponse.json({
    configured,
    redirectUri,
  });
}
