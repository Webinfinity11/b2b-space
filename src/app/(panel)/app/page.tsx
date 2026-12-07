import Link from "next/link";
import { ka } from "@/i18n/ka";
import { getActiveMembership, requireUser } from "@/lib/authz";
import { otherPartyLabel, partyAvatar, partySelect } from "@/lib/chat";
import { db } from "@/lib/db";
import { getPopularCategories, searchOffers } from "@/lib/public";
import { companyIndustryIds } from "@/lib/sectors";
import { activeContextConversations } from "@/lib/scope";
import { Icon, type IconName } from "@/components/ui/Icon";
import { OfferGrid } from "@/components/panel/OfferGrid";
import { RelativeTime } from "@/components/panel/RelativeTime";
import { StagePill } from "@/components/panel/StagePill";

const categoryIcon = (slug: string): IconName =>
  /satsvavi|logist/.test(slug) ? "box" : /avto/.test(slug) ? "car" : /sastumro/.test(slug) ? "building" : /pinans|bank/.test(slug) ? "bank" : /dazghveva/.test(slug) ? "shield" : /hr/.test(slug) ? "users" : "tag";

export default async function DashboardPage() {
  const user = await requireUser("/app");
  const m = await getActiveMembership(user.id);
  const convScope = activeContextConversations(user.id, m);
  // Offers for my sector (targeted at my industry or at all sectors).
  const industries = m ? await companyIndustryIds(m.companyId) : [];
  const own = { userId: user.id, companyId: m?.companyId };
  const open = { AND: [convScope, { stage: { not: "CONTRACT" as const } }] };

  const [perks, allOffers, companyCount, activeDeals, deals, recent, categories, banner] = await Promise.all([
    searchOffers({ loggedIn: true, type: "OFFER", page: 1, pageSize: 6, forIndustries: industries.length ? industries : undefined, excludeOwn: own }),
    searchOffers({ loggedIn: true, type: "OFFER", page: 1, pageSize: 1 }),
    db.company.count({ where: { verificationStatus: "VERIFIED" } }),
    db.conversation.count({ where: open }),
    db.conversation.findMany({ where: open, orderBy: { lastMessageAt: "desc" }, take: 3, include: { participants: { select: partySelect } } }),
    db.conversation.findMany({
      where: { AND: [convScope, { messages: { some: { kind: { in: ["TEXT", "FILE"] } } } }] },
      orderBy: { lastMessageAt: "desc" },
      take: 4,
      include: { participants: { select: partySelect }, messages: { where: { kind: { in: ["TEXT", "FILE"] } }, orderBy: { createdAt: "desc" }, take: 1, select: { body: true, fileName: true, createdAt: true, senderId: true } } },
    }),
    getPopularCategories(5, "OFFER"),
    db.offerBadge.findFirst({ where: { isActive: true, name: { contains: "ქალები" } } }),
  ]);

  const otherOf = (c: { participants: (typeof deals)[number]["participants"] }) =>
    otherPartyLabel(c.participants, (c.participants.find((p) => p.userId === user.id) ?? c.participants.find((p) => p.companyId && p.companyId === m?.companyId))?.side ?? null);

  // Logo of the company on the other side (initials when it has none or stays anonymous).
  const logoOf = (c: { participants: (typeof deals)[number]["participants"] }, size: string) => {
    const mine = c.participants.find((p) => p.userId === user.id) ?? c.participants.find((p) => p.companyId && p.companyId === m?.companyId);
    const other = c.participants.find((p) => p.side !== mine?.side);
    const a = other ? partyAvatar(other, mine?.side ?? null, user.id) : { src: null, initials: "?", name: "" };
    return (
      <span className={`relative grid shrink-0 place-items-center overflow-hidden rounded-[10px] border border-line bg-white ${size}`}>
        {a.src ? (
          // eslint-disable-next-line @next/next/no-img-element -- company logo
          <img src={a.src} alt="" className="absolute left-1 top-1 h-[calc(100%-8px)] w-[calc(100%-8px)] object-contain" />
        ) : (
          <span className="text-xs font-bold text-[#10284a]">{a.initials}</span>
        )}
      </span>
    );
  };

  const s = ka.sgba;
  const stats: { icon: IconName; value: number; label: string; href: string }[] = [
    { icon: "building", value: companyCount, label: s.statCompanies, href: "/companies" },
    { icon: "tag", value: allOffers.total, label: s.statOffers, href: "/offers?scope=all" },
    { icon: "handshake", value: activeDeals, label: s.statDeals, href: "/app/conversations" },
  ];
  const chip = "inline-flex h-10 shrink-0 items-center gap-2 whitespace-nowrap rounded-[9px] border px-4 text-[13px] font-semibold";
  const panel = "rounded-[12px] border border-line bg-surface px-3.5 py-3";
  const panelHead = (title: string, href: string) => (
    <Link href={href} className="flex items-center justify-between gap-2 border-b border-line pb-3 text-[15px] font-extrabold text-ink hover:text-accent">
      {title} <Icon name="chevron" size={16} className="-rotate-90" />
    </Link>
  );

  return (
    <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_290px]">
      <h1 className="sr-only">{ka.sgba.greeting(user.firstName)}</h1>
      <div className="min-w-0 space-y-3">
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_336px]">
          <section className="relative isolate flex min-h-[176px] items-center overflow-hidden rounded-[12px] bg-[#10284a]">
            {/* eslint-disable-next-line @next/next/no-img-element -- static banner photo (Tbilisi, CC0) */}
            <img src="/images/tbilisi.webp" alt="" className="absolute inset-0 -z-20 size-full object-cover object-[60%_50%]" />
            <div aria-hidden="true" className="absolute inset-0 -z-10 bg-gradient-to-r from-[rgb(7_22_46/0.96)] via-[rgb(9_28_58/0.88)] to-[rgb(11_32_64/0.62)] max-sm:to-[rgb(11_32_64/0.84)]" />
            <div className="max-w-[460px] p-5 sm:max-w-[78%]">
              <h2 className="text-[19px] font-extrabold leading-[1.4] text-white sm:text-[21px]">{s.welcomeTitle}</h2>
              <p className="mt-2 text-[12.5px] leading-relaxed text-white/90">{s.welcomeText}</p>
            </div>
          </section>
          <div className="grid grid-cols-3 gap-2.5">
            {stats.map((x) => (
              <Link key={x.label} href={x.href} className="flex flex-col items-center justify-center gap-1 rounded-[12px] border border-line bg-surface px-1 py-3 text-center hover:border-accent/50">
                <Icon name={x.icon} size={26} className="text-accent" />
                <strong className="text-[22px] font-extrabold leading-tight tabular-nums text-ink">{x.value}</strong>
                <span className="text-[11px] leading-snug text-secondary">{x.label}</span>
              </Link>
            ))}
          </div>
        </div>

        <nav className="flex gap-2.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          <Link href="/offers?scope=all" className={`${chip} border-accent bg-accent text-white`}>{s.allOffers}</Link>
          {categories.map((c) => (
            <Link key={c.id} href={`/offers?category=${c.slug}&scope=all`} className={`${chip} border-line bg-surface text-ink hover:border-accent/50`}>
              <Icon name={categoryIcon(c.slug)} size={17} /> {c.name}
            </Link>
          ))}
        </nav>

        {/* Women's business programme; leads to its offers once the admin has a badge for it. */}
        <section className="flex flex-wrap items-center gap-x-5 gap-y-3 rounded-[12px] border border-[#ddd6f0] bg-[#f4f2fb] px-4 py-3.5">
          <span role="img" aria-label="Women Create Business" className="flex shrink-0 items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element -- vector programme mark */}
            <img src="/images/women-create-business.svg" alt="" className="h-9 w-auto" />
            <span aria-hidden="true" className="text-[19px] font-extrabold leading-[1.15] tracking-[-0.3px]">
              <span className="block text-[#7b46b5]">Women Create</span>
              <span className="block text-[#2b2466]">Business</span>
            </span>
          </span>
          <p className="min-w-[200px] flex-1 border-[#ddd6f0] text-[13px] leading-relaxed text-[#10233e] sm:border-l sm:pl-5">{banner?.description || s.womenText}</p>
          <Link href={banner ? `/offers?badge=${banner.id}` : "/app/campaigns"} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] border border-[#143560] bg-white px-4 text-[13px] font-bold text-[#10233e] hover:bg-[#143560] hover:text-white">
            {s.learnMore} <Icon name="arrow" size={16} />
          </Link>
        </section>

        <section>
          <div className="mb-3 mt-1 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-[19px] font-extrabold text-ink">{s.recommended}</h2>
            <Link href="/company/offers/new?type=REQUEST" className="inline-flex items-center gap-1.5 text-[13px] font-bold text-accent hover:underline">
              <Icon name="plus" size={15} /> {s.createRequest}
            </Link>
          </div>
          {perks.items.length === 0 ? (
            <p className="rounded-[12px] border border-dashed border-line-strong bg-surface px-4 py-10 text-center text-sm text-muted">{s.noOffers}</p>
          ) : (
            <OfferGrid offers={perks.items} respondAs={m?.companyId ?? "personal"} ownSlug={m?.company.slug} cols={3} />
          )}
        </section>
      </div>

      <aside className="grid min-w-0 grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-1">
        <section className={panel}>
          {panelHead(s.activeDealsTitle, "/app/conversations")}
          {deals.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{s.noDeals}</p>
          ) : (
            <ul className="divide-y divide-line">
              {deals.map((c) => (
                <li key={c.id}>
                  <Link href={`/app/conversations/${c.id}`} className="flex items-start gap-2.5 py-3 hover:bg-canvas">
                    {logoOf(c, "size-12")}
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-bold text-ink">{otherOf(c)}</span>
                      <span className="line-clamp-2 text-[11.5px] leading-snug text-secondary">{c.subject}</span>
                      <span className="mt-1 flex"><StagePill stage={c.stage} /></span>
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
        <section className={panel}>
          {panelHead(s.latestMessages, "/app/conversations")}
          {recent.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">{s.noMessages}</p>
          ) : (
            <ul className="divide-y divide-line">
              {recent.map((c) => {
                const last = c.messages[0];
                return (
                  <li key={c.id}>
                    <Link href={`/app/conversations/${c.id}`} className="flex items-center gap-2.5 py-2.5 hover:bg-canvas">
                      {logoOf(c, "size-11")}
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="truncate text-[12.5px] font-bold text-ink">{otherOf(c)}</span>
                          {last && <RelativeTime date={last.createdAt.toISOString()} className="shrink-0 text-[10.5px] text-muted" />}
                        </span>
                        <span className="block truncate text-[11.5px] text-secondary">{last?.body || last?.fileName}</span>
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </aside>
    </div>
  );
}
