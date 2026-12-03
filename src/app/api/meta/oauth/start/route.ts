import crypto from "node:crypto";
import { connection, NextRequest, NextResponse } from "next/server";
import {
  getMetaOAuthConfig,
  META_API_VERSION,
  META_OAUTH_STATE_COOKIE,
} from "@/lib/metaOAuth";

export async function GET(request: NextRequest) {
  await connection();
  const config = getMetaOAuthConfig(request);

  if (!config.configured) {
    const errorUrl = new URL("/", config.origin);
    errorUrl.searchParams.set("meta_oauth_error", "missing_config");
    return NextResponse.redirect(errorUrl);
  }

  const state = crypto.randomBytes(24).toString("hex");

  const dialogUrl = new URL(`https://www.facebook.com/${META_API_VERSION}/dialog/oauth`);
  dialogUrl.searchParams.set("client_id", config.appId);
  dialogUrl.searchParams.set("redirect_uri", config.redirectUri);
  dialogUrl.searchParams.set("scope", config.scopes);
  dialogUrl.searchParams.set("response_type", "code");
  dialogUrl.searchParams.set("state", state);
  dialogUrl.searchParams.set("auth_type", "rerequest");

  const response = NextResponse.redirect(dialogUrl);
  response.cookies.set(META_OAUTH_STATE_COOKIE, state, {
    httpOnly: true,
    sameSite: "lax",
    secure: config.origin.startsWith("https://"),
    path: "/",
    maxAge: 60 * 10, // 10 minutos
  });

  return response;
}
