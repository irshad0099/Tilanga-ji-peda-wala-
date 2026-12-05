import { redirect } from "next/navigation";
import { getCurrentCustomer } from "@/lib/session.server";
import { getSettings } from "@/lib/db/settings.server";
import LoginForm from "@/components/account/LoginForm";

// Only same-site paths are allowed as the "after login" destination.
function safeNext(raw) {
  const v = typeof raw === "string" ? raw : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/account";
}

export default async function LoginPage({ searchParams }) {
  const sp = await searchParams;
  const next = safeNext(sp?.next);
  if (await getCurrentCustomer()) redirect(next);
  const { whatsapp } = await getSettings();
  return <LoginForm next={next} initialMode={sp?.mode === "signup" ? "signup" : "login"} whatsappNumber={whatsapp.number} />;
}
