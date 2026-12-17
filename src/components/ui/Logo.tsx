import Link from "next/link";
import { ka } from "@/i18n/ka";
import { BrandLogo } from "./BrandLogo";

/** Platform logo linking to the home page. */
export function Logo({ href = "/", className = "", width }: { href?: string; className?: string; width?: string }) {
  return (
    <Link href={href} className={`inline-flex ${className}`} aria-label={ka.brand}>
      <BrandLogo className={width} />
    </Link>
  );
}
