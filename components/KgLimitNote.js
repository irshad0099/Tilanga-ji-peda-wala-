import Link from "next/link";
import { isOverKgLimit, maxOrderKg } from "@/lib/pricing";

// Shown in the cart, cart drawer and checkout when the cart is heavier than
// one online order may be (retail.maxOrderKg). Bigger orders go to WhatsApp.
export default function KgLimitNote({ kg, retail, onNavigate }) {
  if (!isOverKgLimit(kg, retail)) return null;
  return (
    <p role="alert" className="rounded-md border-2 border-mustard/50 bg-mustard/10 px-4 py-3 text-sm font-semibold text-ink">
      Ek online order mein {maxOrderKg(retail)} kg tak hi mangaa sakte hain. Aapke cart mein {kg} kg hai, thoda kam kariye.{" "}
      <Link href="/tyohar/bulk-order" onClick={onNavigate} className="font-bold text-leaf underline underline-offset-4">
        Isse bada order WhatsApp par kariye
      </Link>
    </p>
  );
}
