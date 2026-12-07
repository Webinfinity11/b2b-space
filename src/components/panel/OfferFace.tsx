/* eslint-disable @next/next/no-img-element -- covers and logos are uploads served from /files */
import type { ReactNode } from "react";
import { ka } from "@/i18n/ka";
import { Icon } from "@/components/ui/Icon";
import { offerPriceLabel } from "@/lib/offer-format";
import type { PublicOffer } from "@/lib/public";

export const publisherName = (o: PublicOffer) => (o.publisher.kind === "anonymous" ? ka.offer.anonymous : o.publisher.name);

/** Special condition: the perk, or the price when no perk was set. */
export const perkOf = (o: PublicOffer) => o.perk || offerPriceLabel(o);

const initials = (name: string) => name.replace(/[^\p{L}\p{N}]/gu, "").slice(0, 2).toUpperCase();

// Fixed month names: Intl output for ka-GE differs between Node and browsers (hydration errors).
const MONTHS = ["იან", "თებ", "მარ", "აპრ", "მაი", "ივნ", "ივლ", "აგვ", "სექ", "ოქტ", "ნოე", "დეკ"];
const shortDate = (d: Date) => {
  const t = new Date(new Date(d).getTime() + 4 * 3600_000); // Tbilisi
  return `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}, ${t.getUTCFullYear()}`;
};

/** Photo card: cover with the company on it, then category, title, text, special condition and the action. */
export function OfferFace({ offer: o, badge }: { offer: PublicOffer; badge?: ReactNode }) {
  const name = publisherName(o);
  const logo = o.publisher.kind === "company" ? o.publisher.logoUrl : null;
  const verified = o.publisher.kind === "company" && o.publisher.verified;
  return (
    <>
      <div className="relative aspect-[2/1] w-full shrink-0 overflow-hidden bg-surface-2 sm:aspect-[12/5]">
        <img src={o.cover} alt="" loading="lazy" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-x-0 bottom-0 h-3/5 bg-gradient-to-t from-[rgb(8_20_40/0.8)] to-transparent" />
        {badge && <div className="absolute right-3 top-3 flex max-w-[70%]">{badge}</div>}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2.5">
          <span className="relative grid h-14 w-24 shrink-0 place-items-center overflow-hidden rounded-[10px] bg-white">
            {logo ? <img src={logo} alt="" className="absolute left-2 top-2 h-[calc(100%-16px)] w-[calc(100%-16px)] object-contain" /> : <span className="text-sm font-extrabold text-[#10284a]">{initials(name)}</span>}
          </span>
          <span className="min-w-0 text-white">
            <span className="block truncate text-sm font-bold">{name}</span>
            {verified && (
              <span className="mt-0.5 flex items-center gap-1 text-xs text-white/85">
                <Icon name="shield" size={13} /> {ka.sgba.verified}
              </span>
            )}
          </span>
        </div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="truncate text-xs text-muted">{[o.category?.name ?? (o.type === "REQUEST" ? ka.offer.typeRequest : ka.offer.typeOffer), o.city].filter(Boolean).join(" · ")}</div>
        <h3 className="mt-1.5 line-clamp-2 text-[15.5px] font-bold leading-[1.45] text-ink">{o.title}</h3>
        <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-relaxed text-secondary">{o.description}</p>
        <div className="mt-auto pt-3">
          <div className="border-t border-line pt-3">
            <div className="flex flex-wrap items-end justify-between gap-x-3 gap-y-2">
              <span className="min-w-0">
                <span className="block text-[11px] text-muted">{ka.sgba.specialCondition}</span>
                <span className="mt-0.5 line-clamp-2 text-[17px] font-extrabold leading-[1.35] text-success">{perkOf(o)}</span>
              </span>
              <span aria-hidden="true" className="inline-flex h-10 shrink-0 grow items-center justify-center gap-1.5 rounded-[8px] bg-accent sm:max-w-full sm:[flex-basis:auto] px-3.5 text-xs font-bold text-white transition-colors group-hover:bg-accent-hover">
                {ka.sgba.viewOffer} <Icon name="arrow" size={14} />
              </span>
            </div>
            {o.validUntil && (
              <div className="mt-2 flex items-center gap-1.5 text-[11px] text-muted">
                <Icon name="calendar" size={12} /> {ka.sgba.validUntil(shortDate(o.validUntil))}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}

export const offerCardClass =
  "group relative flex h-full min-w-0 flex-col overflow-hidden rounded-[14px] border border-line bg-surface text-left transition hover:border-accent/50 hover:shadow-[0_14px_30px_-20px_rgb(11_18_37/0.45)]";
