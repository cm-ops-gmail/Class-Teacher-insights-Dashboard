"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader } from "lucide-react";
import Logo from "@/components/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isInsideFrame, restoreSession, setSession, SIGNED_OUT } from "@/lib/auth-client";
import { backFromGoogle, goToGoogle } from "@/lib/google-redirect";

type State = "checking" | "google" | "in";

const explain = (e: unknown) =>
  (e as Error).message === "outsider"
    ? "Only @10minuteschool.com accounts can sign in."
    : "Sign-in did not work. Please try again.";

/** Shows the dashboard only to people who are signed in. */
export default function AuthGate({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<State>("checking");
  const [error, setError] = useState("");

  const enter = useCallback(async (proof: { pass: string } | { credential: string }) => {
    const response = await fetch("/api/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(proof),
    });
    if (!response.ok) throw new Error(response.status === 403 ? "outsider" : "refused");
    setSession(await response.json());
    setError("");
    setState("in");
  }, []);

  useEffect(() => {
    let done = false;
    const askGoogle = () => { if (!done) { done = true; setState("google"); } };
    const onSignedOut = () => setState("google");
    window.addEventListener(SIGNED_OUT, onSignedOut);

    const onMessage = (e: MessageEvent) => {
      if (done || e.source !== window.parent || e.data?.type !== "ops-hub:pass") return;
      done = true;
      enter({ pass: e.data.pass }).catch(() => setState("google"));
    };
    let timer: ReturnType<typeof setTimeout> | undefined;

    if (process.env.NODE_ENV === "development" || restoreSession()) {
      done = true;
      setState("in");
    } else if (isInsideFrame()) {
      // Ask Ops Hub who this is. If the page around us is something else, nobody answers.
      window.addEventListener("message", onMessage);
      window.parent.postMessage({ type: "ops-hub:hello" }, "*");
      timer = setTimeout(askGoogle, 5000);
    } else {
      try {
        const credential = backFromGoogle();
        if (credential) enter({ credential }).catch((e) => { setError(explain(e)); askGoogle(); });
        else askGoogle();
      } catch (e) {
        setError(explain(e));
        askGoogle();
      }
    }
    return () => {
      done = true;
      clearTimeout(timer);
      window.removeEventListener("message", onMessage);
      window.removeEventListener(SIGNED_OUT, onSignedOut);
    };
  }, [enter]);

  if (state === "in") return <>{children}</>;
  if (state === "checking") {
    return (
      <div className="flex h-screen items-center justify-center" role="status" aria-label="Signing in">
        <Loader className="h-8 w-8 animate-spin" />
      </div>
    );
  }
  return (
    <div className="flex min-h-screen items-center justify-center bg-background p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center">
          <div className="mb-4 flex justify-center"><Logo /></div>
          <CardTitle className="text-2xl">Login</CardTitle>
          <CardDescription>Use your @10minuteschool.com Google account.</CardDescription>
        </CardHeader>
        <CardContent>
          <GoogleButton
            onError={setError}
            onCredential={(credential) => {
              setError("");
              enter({ credential }).catch((e) => setError(explain(e)));
            }}
          />
          {error && <p role="alert" className="mt-4 text-center text-sm text-red-400">{error}</p>}
        </CardContent>
      </Card>
    </div>
  );
}

function GoogleButton({ onCredential, onError }: { onCredential: (credential: string) => void; onError: (text: string) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [clientId, setClientId] = useState("");
  const handlers = useRef({ onCredential, onError });
  handlers.current = { onCredential, onError };

  useEffect(() => {
    let gone = false;
    (async () => {
      const { clientId } = await (await fetch("/api/login")).json();
      if (gone) return;
      setClientId(clientId);
      if (!(window as any).google?.accounts?.id) {
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src = "https://accounts.google.com/gsi/client";
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      }
      if (gone || !box.current) return;
      const { id } = (window as any).google.accounts;
      id.initialize({
        client_id: clientId,
        hd: "10minuteschool.com",
        use_fedcm_for_button: false, // Chrome's own dialog can fail without a word; use Google's window
        callback: (r: { credential: string }) => handlers.current.onCredential(r.credential),
      });
      id.renderButton(box.current, { theme: "outline", size: "large", width: 280 });
    })().catch(() => { if (!gone) handlers.current.onError("Could not load Google sign-in. Refresh to try again."); });
    return () => { gone = true; };
  }, []);

  return (
    <>
      <div ref={box} className="flex min-h-11 justify-center" />
      {clientId && !isInsideFrame() && (
        <button type="button" onClick={() => goToGoogle(clientId)} className="mt-4 w-full text-center text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground">
          Button not working? Sign in on this page instead
        </button>
      )}
    </>
  );
}
