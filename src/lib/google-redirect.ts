/**
 * Google sign-in in the same tab, for browsers where Google's button cannot open its window.
 * Google sends the person back to "/" with the sign-in after the # (which is never sent to a server).
 * That address must be listed under "Authorized redirect URIs" of the Google client.
 */
const KEY = "dashboard_google_redirect";
const random = () => crypto.randomUUID().replace(/-/g, "");

export function goToGoogle(clientId: string) {
  const state = random();
  const nonce = random();
  sessionStorage.setItem(KEY, JSON.stringify({ state, nonce }));
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: `${location.origin}/`,
    response_type: "id_token",
    scope: "openid email profile",
    hd: "10minuteschool.com",
    prompt: "select_account",
    state,
    nonce,
  });
  location.assign(`https://accounts.google.com/o/oauth2/v2/auth?${query}`);
}

/** Back from Google? Returns the sign-in to check, or null if this is an ordinary visit. Throws if it is not ours. */
export function backFromGoogle(): string | null {
  const hash = new URLSearchParams(location.hash.slice(1));
  if (!hash.has("state") || !(hash.has("id_token") || hash.has("error"))) return null;
  history.replaceState(null, "", location.pathname + location.search);
  const asked = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  sessionStorage.removeItem(KEY);
  const credential = hash.get("id_token");
  if (!credential || !asked || hash.get("state") !== asked.state) throw new Error("refused");
  const claims = JSON.parse(atob(credential.split(".")[1].replace(/-/g, "+").replace(/_/g, "/")));
  if (claims.nonce !== asked.nonce) throw new Error("refused");
  return credential;
}
