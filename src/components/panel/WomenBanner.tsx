import Link from "next/link";
import { ka } from "@/i18n/ka";
import { Icon } from "@/components/ui/Icon";

/** Women's business programme banner, shared by the member and admin home pages. */
export function WomenBanner({ description, href, linkLabel }: { description?: string | null; href: string; linkLabel?: string }) {
  return (
    <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[12px] border border-[#ddd6f0] bg-[#f4f2fb] px-4 py-3.5">
      <span role="img" aria-label="Women Create Business" className="flex shrink-0 items-center gap-3">
        {/* eslint-disable-next-line @next/next/no-img-element -- vector programme mark */}
        <img src="/images/women-create-business.svg" alt="" className="h-9 w-auto" />
        <span aria-hidden="true" className="text-[19px] font-extrabold leading-[1.15] tracking-[-0.3px]">
          <span className="block text-[#7b46b5]">Women Create</span>
          <span className="block text-[#2b2466]">Business</span>
        </span>
      </span>
      <p className="min-w-[200px] flex-1 border-[#ddd6f0] text-[13px] leading-relaxed text-[#10233e] sm:border-l sm:pl-5">{description || ka.sgba.womenText}</p>
      <Link href={href} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] border border-[#143560] bg-white px-4 text-[13px] font-bold text-[#10233e] hover:bg-[#143560] hover:text-white">
        {linkLabel ?? ka.sgba.learnMore} <Icon name="arrow" size={16} />
      </Link>
    </section>
  );
}
