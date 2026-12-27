import crypto from "node:crypto";
import { NextResponse } from "next/server";

/**
 * Who is using the dashboard? Server side only.
 *
 * People prove who they are once, with one of these:
 *   - a pass from Ops Hub, when the dashboard is open inside it (signed by Ops Hub, lasts a minute)
 *   - a Google sign-in, when the dashboard is opened by its own address
 *
 * They then get a session token, which every data route checks with denyUnlessSignedIn().
 */
export const DOMAIN = "10minuteschool.com";
export const SESSION_MS = 7 * 24 * 60 * 60 * 1000;

// Not secret.
export const GOOGLE_CLIENT_ID =
  process.env.GOOGLE_CLIENT_ID || "298426571479-a7o2k7s4l5bp0i3ipnqrr9rr4bq7u4tu.apps.googleusercontent.com";
const OPS_HUB_URL = process.env.OPS_HUB_URL || "https://tenms-ops-hub.vercel.app";

/** `next dev` on your own computer needs no login. Never true on the website. */
export const isLocalDev = process.env.NODE_ENV === "development";

export interface User {
  email: string;
  name: string;
}

export class Outsider extends Error {}

const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");
const decode = (part: string) => JSON.parse(Buffer.from(part, "base64url").toString("utf8"));

type Key = { key: crypto.KeyObject; alg: string; hash: string | null };

/** A signed token's contents, once its signature and dates are right. */
async function openToken(token: string, keyFor: (header: any) => Key | Promise<Key>): Promise<any> {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("not a token");
  const header = decode(parts[0]);
  const { key, alg, hash } = await keyFor(header);
  if (header.alg !== alg) throw new Error("wrong algorithm");
  const signed = Buffer.from(`${parts[0]}.${parts[1]}`);
  if (!crypto.verify(hash, signed, key, Buffer.from(parts[2], "base64url"))) throw new Error("wrong signature");
  const claims = decode(parts[1]);
  const now = Date.now() / 1000;
  if (!(claims.exp > now - 30)) throw new Error("expired");
  if (claims.iat > now + 60) throw new Error("not valid yet");
  return claims;
}

function toUser(claims: any): User {
  const email = String(claims.email || "").toLowerCase();
  if (!email.endsWith(`@${DOMAIN}`)) throw new Outsider("not a company account");
  return { email, name: claims.name || email.split("@")[0] };
}

let hubKey: { key: crypto.KeyObject; at: number } | null = null;

/** Ops Hub's public key, read from Ops Hub. It can check a pass but not make one. */
async function opsHubKey(fresh: boolean): Promise<Key> {
  if (fresh || !hubKey || Date.now() - hubKey.at > 10 * 60 * 1000) {
    const response = await fetch(`${OPS_HUB_URL}/api/public-key`, { cache: "no-store" });
    if (!response.ok) throw new Error(`Ops Hub gave no key (${response.status})`);
    const { publicKey } = await response.json();
    hubKey = { key: crypto.createPublicKey({ key: Buffer.from(publicKey, "base64"), format: "der", type: "spki" }), at: Date.now() };
  }
  return { key: hubKey.key, alg: "EdDSA", hash: null };
}

export async function userFromPass(pass: string, host: string | null): Promise<User> {
  const claims = await openToken(pass, () => opsHubKey(false)).catch((e) => {
    if (e.message !== "wrong signature") throw e;
    return openToken(pass, () => opsHubKey(true)); // Ops Hub may have a new key
  });
  if (claims.iss !== "ops-hub" || new URL(claims.aud).host !== host) throw new Error("a pass for another place");
  return toUser(claims);
}

export async function userFromGoogle(credential: string): Promise<User> {
  const claims = await openToken(credential, async ({ kid }) => {
    const { keys } = await (await fetch("https://www.googleapis.com/oauth2/v3/certs", { cache: "no-store" })).json();
    const jwk = keys.find((k: any) => k.kid === kid);
    if (!jwk) throw new Error("unknown Google key");
    return { key: crypto.createPublicKey({ key: jwk, format: "jwk" }), alg: "RS256", hash: "RSA-SHA256" };
  });
  if (!["https://accounts.google.com", "accounts.google.com"].includes(claims.iss) || claims.aud !== GOOGLE_CLIENT_ID)
    throw new Error("a sign-in for another site");
  if (!claims.email_verified || claims.hd !== DOMAIN) throw new Outsider("not a company account");
  return toUser(claims);
}

/** Uses SESSION_SECRET if set, else a separate key derived from the service account's, so nothing new needs setting up. */
function sign(body: string): Buffer {
  const secret = process.env.SESSION_SECRET || process.env.GOOGLE_PRIVATE_KEY;
  if (!secret) throw new Error("Set SESSION_SECRET or GOOGLE_PRIVATE_KEY");
  const key = Buffer.from(crypto.hkdfSync("sha256", secret, "", "teacher-insights session v1", 32));
  return crypto.createHmac("sha256", key).update(body).digest();
}

export function createSession(user: User) {
  const until = Date.now() + SESSION_MS;
  const body = encode({ email: user.email, name: user.name, until });
  return { token: `${body}.${sign(body).toString("base64url")}`, user, until };
}

export function readSession(request: Request): User | null {
  if (isLocalDev) return { email: "local", name: "Local developer" };
  const [body, signature] = (request.headers.get("authorization") ?? "").replace(/^Bearer /, "").split(".");
  if (!body || !signature) return null;
  const given = Buffer.from(signature, "base64url");
  const right = sign(body);
  if (given.length !== right.length || !crypto.timingSafeEqual(given, right)) return null;
  const { email, name, until } = decode(body);
  return until > Date.now() ? { email, name } : null;
}

/** First line of every data route: an answer to send back if nobody is signed in, else null. */
export function denyUnlessSignedIn(request: Request): NextResponse | null {
  return readSession(request) ? null : NextResponse.json({ error: "Please sign in." }, { status: 401 });
}
