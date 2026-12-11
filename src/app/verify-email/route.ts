import { NextResponse, type NextRequest } from "next/server";
import { consumeVerification } from "../../lib/auth/verify";
import { record } from "../../lib/auth/store";
import { syncFromRemote } from "../../lib/data/persist";

/** Opened from the email. Works once; a used or expired link says so on the dashboard. */
export async function GET(req: NextRequest) {
  await syncFromRemote();
  const token = req.nextUrl.searchParams.get("token") ?? "";
  const u = token.length > 20 ? consumeVerification(token) : null;
  if (u) record({ userId: u.id, who: u.name, action: "email_verified", ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1", device: "Email link" });
  return NextResponse.redirect(new URL(u ? "/account?done=verified" : "/account?error=link-expired", req.url));
}
