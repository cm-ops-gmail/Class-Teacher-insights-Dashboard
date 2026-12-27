"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader } from "lucide-react";
import Logo from "@/components/logo";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { isInsideFrame, restoreSession, setSession, SIGNED_OUT } from "@/lib/auth-client";

type State = "checking" | "google" | "in";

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
    let done = false; // signed in, or signing in with a pass
    let tries = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const onSignedOut = () => setState("google");
    window.addEventListener(SIGNED_OUT, onSignedOut);

    // Ask Ops Hub who this is. If the page around us is something else, nobody answers.
    const askOpsHub = () => window.parent.postMessage({ type: "ops-hub:hello" }, "*");
    const onMessage = (e: MessageEvent) => {
      if (done || e.source !== window.parent || e.data?.type !== "ops-hub:pass") return;
      done = true;
      enter({ pass: e.data.pass }).catch((error) => {
        console.warn("Ops Hub login:", error);
        if (++tries < 3) {
          done = false;
          askOpsHub(); // once more, with a new pass
        } else setState("google");
      });
    };

    if (process.env.NODE_ENV === "development" || restoreSession()) {
      done = true;
      setState("in");
    } else if (isInsideFrame()) {
      window.addEventListener("message", onMessage);
      askOpsHub();
      // Slow or no answer: show Google's button, ask again, and still take the answer when it comes.
      timer = setTimeout(() => {
        setState((now) => (now === "checking" ? "google" : now));
        if (!done) askOpsHub();
      }, 5000);
    } else {
      setState("google");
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
              enter({ credential }).catch((e) => setError(e.message === "outsider"
                ? "Only @10minuteschool.com accounts can sign in."
                : "Sign-in did not work. Please try again."));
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
  const handlers = useRef({ onCredential, onError });
  handlers.current = { onCredential, onError };

  useEffect(() => {
    let gone = false;
    (async () => {
      const { clientId } = await (await fetch("/api/login")).json();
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
        // Chrome's own account box on click, so a blocked pop-up window can't stop it.
        // Inside another page Chrome does not allow that box, so Google's window is used there.
        use_fedcm_for_button: !isInsideFrame(),
        callback: (r: { credential: string }) => handlers.current.onCredential(r.credential),
      });
      id.renderButton(box.current, { theme: "outline", size: "large", width: 280 });
    })().catch(() => { if (!gone) handlers.current.onError("Could not load Google sign-in. Refresh to try again."); });
    return () => { gone = true; };
  }, []);

  return <div ref={box} className="flex min-h-11 justify-center" />;
}
