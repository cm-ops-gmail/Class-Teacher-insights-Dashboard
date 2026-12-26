import { redirect } from "next/navigation";

// The Central Dashboard now lives at the base URL; keep old links working.
export default function CentralDashboardRedirect() {
  redirect("/");
}
