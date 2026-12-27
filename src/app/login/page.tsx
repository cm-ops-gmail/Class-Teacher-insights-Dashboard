import { redirect } from "next/navigation";

// Signing in now happens on every page (components/auth-gate.tsx); keep old links working.
export default function LoginRedirect() {
  redirect("/");
}
