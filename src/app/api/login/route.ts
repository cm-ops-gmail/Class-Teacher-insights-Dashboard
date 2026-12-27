import { NextResponse } from "next/server";
import { createSession, GOOGLE_CLIENT_ID, isLocalDev, Outsider, userFromGoogle, userFromPass, type User } from "@/lib/auth-server";

export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({ clientId: GOOGLE_CLIENT_ID, localDev: isLocalDev });
}

export async function POST(request: Request) {
  let user: User;
  try {
    const { pass, credential } = await request.json();
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    user = pass ? await userFromPass(String(pass), host) : await userFromGoogle(String(credential));
  } catch (e) {
    console.warn("Login refused:", (e as Error).message);
    const outsider = e instanceof Outsider;
    return NextResponse.json({ error: outsider ? "outsider" : "refused" }, { status: outsider ? 403 : 401 });
  }
  return NextResponse.json(createSession(user), { headers: { "Cache-Control": "no-store" } });
}
