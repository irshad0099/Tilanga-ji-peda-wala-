import { getSettings } from "@/lib/db/settings.server";
import ForgotForm from "@/components/account/ForgotForm";

export const metadata = { title: "Password bhool gaye", description: "Apne Tilangaji account ka password naya banaiye.", robots: { index: false, follow: false } };

export default async function ForgotPasswordPage() {
  const { whatsapp } = await getSettings();
  return <ForgotForm whatsappNumber={whatsapp.number} />;
}
