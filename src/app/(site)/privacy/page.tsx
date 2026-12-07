import type { Metadata } from "next";
import { ka } from "@/i18n/ka";
import { getPublicSettings } from "@/lib/settings";
import Link from "next/link";
import { BrandMarkSvg } from "@/components/ui/BrandMark";
import { Wordmark } from "@/components/ui/Wordmark";

export const metadata: Metadata = { title: ka.legal.privacyTitle };

/** Text is managed by the platform admin (/admin/settings). */
export default async function Page() {
  const text = (await getPublicSettings()).privacyText;
  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <Link href="/" className="mb-6 inline-flex items-center gap-2.5">
        <BrandMarkSvg className="h-[34px] w-[26px]" />
        <Wordmark />
      </Link>
      <h1 className="text-[28px] font-semibold tracking-tight">{ka.legal.privacyTitle}</h1>
      <div className={`mt-6 whitespace-pre-line rounded-card border border-line bg-card p-6 text-sm leading-relaxed shadow-card ${text ? "text-ink" : "text-muted"}`}>{text || ka.legal.pending}</div>
    </div>
  );
}
