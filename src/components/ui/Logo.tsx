import Link from "next/link";
import { ka } from "@/i18n/ka";
import { BrandLogo } from "./BrandLogo";

/** Platform logo linking to the home page. */
export function Logo({ href = "/", className = "" }: { href?: string; className?: string }) {
  return (
    <Link href={href} className={`inline-flex ${className}`} aria-label={ka.brand}>
      <BrandLogo />
    </Link>
  );
}
