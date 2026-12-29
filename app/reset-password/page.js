import ResetForm from "@/components/account/ResetForm";

export const metadata = { title: "Naya password", description: "Apne Tilangaji account ke liye naya password rakhiye.", robots: { index: false, follow: false } };

export default function ResetPasswordPage() {
  return <ResetForm />;
}
