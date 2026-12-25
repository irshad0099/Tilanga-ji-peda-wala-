import Image from "next/image";

// The shop's logo (Tilanga Ji, Classic Khoya Peda), background removed.
// `size` is the height in px; width follows the logo's proportions.
const RATIO = 900 / 607;

export default function LogoBadge({ size = 44, priority = false, className = "" }) {
  return (
    <Image
      src="/images/brand/logo-tilangaji-v2.png"
      alt="Tilanga Ji Classic Khoya Peda"
      width={Math.round(size * RATIO)}
      height={size}
      priority={priority}
      className={`shrink-0 drop-shadow-[0_3px_6px_rgba(47,74,29,0.25)] ${className}`}
    />
  );
}
