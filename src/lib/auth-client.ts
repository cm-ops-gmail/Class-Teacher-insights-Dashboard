/** The browser's side of the session. See auth-server.ts for how people sign in. */
export interface Session {
  token: string;
  user: { email: string; name: string };
  until: number;
}

const KEY = "dashboard_login";
export const SIGNED_OUT = "dashboard-signed-out";

let current: Session | null = null;

export const isInsideFrame = () => window.parent !== window;

/** Inside Ops Hub nothing is kept: it is asked each time, so the login always matches the person there. */
export function setSession(session: Session) {
  current = session;
  if (isInsideFrame()) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(session));
  } catch {
    // Storage is blocked: they sign in again next time.
  }
}

export function restoreSession(): Session | null {
  if (isInsideFrame()) return null;
  try {
    const kept: Session | null = JSON.parse(localStorage.getItem(KEY) ?? "null");
    current = kept && kept.until > Date.now() ? kept : null;
  } catch {
    current = null;
  }
  return current;
}

export function signOut() {
  current = null;
  try {
    localStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
  window.dispatchEvent(new Event(SIGNED_OUT));
}

/** fetch() for this site's data routes, with the login attached. */
export async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  if (current) headers.set("Authorization", `Bearer ${current.token}`);
  const response = await fetch(url, { ...init, headers });
  if (response.status === 401) signOut();
  return response;
}
