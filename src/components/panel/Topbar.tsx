import Link from "next/link";
import { ka } from "@/i18n/ka";
import { Icon } from "@/components/ui/Icon";
import { HeaderSearch } from "@/components/ui/HeaderSearch";
import { ProfileMenu } from "./ProfileMenu";

/** Top bar: search on the left · notifications, messages and the company/account control on the right. */
export function Topbar({
  fullName,
  sub,
  title,
  unread,
  admin = false,
  companies,
  activeCompanyId = null,
  companyLinks = [],
  avatarUrl = null,
  switchTo,
}: {
  fullName: string;
  sub: string;
  /** Shown on the account control (company name). */
  title: string;
  unread: number;
  admin?: boolean;
  companies?: { id: string; name: string }[];
  activeCompanyId?: string | null;
  companyLinks?: { href: string; label: string }[];
  avatarUrl?: string | null;
  /** Platform admins only: jump between the admin panel and the member side. */
  switchTo?: { href: string; label: string; short: string };
}) {
  const initials = fullName.split(" ").map((p) => p.slice(0, 1)).join("").slice(0, 2).toUpperCase();
  const iconLink = "relative grid size-10 shrink-0 place-items-center rounded-full text-ink hover:bg-chip";
  return (
    <>
      <div className="min-w-0 max-w-[660px] flex-1">
        {admin ? (
          <form action="/admin/companies" method="get" role="search">
            <label className="flex h-11 items-center gap-3 rounded-[10px] border border-line bg-surface-2 px-4 text-muted focus-within:border-accent/50 focus-within:bg-surface">
              <Icon name="search" size={18} />
              <input name="q" type="search" placeholder={ka.top.adminSearch} aria-label={ka.top.adminSearch} className="h-full w-full min-w-0 bg-transparent text-sm text-ink placeholder:text-muted focus:outline-none" />
            </label>
          </form>
        ) : (
          <HeaderSearch placeholder={ka.sgba.searchPlaceholder} />
        )}
      </div>
      <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
        {switchTo && (
          <Link href={switchTo.href} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[9px] border border-accent px-2.5 text-[12px] font-bold text-accent sm:px-3 sm:text-[13px] hover:bg-accent hover:text-white">
            <Icon name="arrow" size={15} className="max-sm:hidden" /> <span className="max-sm:hidden">{switchTo.label}</span>
            <span className="sm:hidden">{switchTo.short}</span>
          </Link>
        )}
        {!admin && (
          <>
            <Link href="/app/notifications" aria-label={ka.panel.notifications} className={`${iconLink} max-sm:hidden`}>
              <Icon name="bell" size={21} />
              {unread > 0 && <span className="absolute right-2 top-2 size-2 rounded-full bg-[#2f6fd6] ring-2 ring-surface" />}
            </Link>
            <Link href="/app/conversations" aria-label={ka.sgba.nav.deals} className={`${iconLink} max-sm:hidden`}>
              <Icon name="mail" size={21} />
            </Link>
            <span aria-hidden="true" className="mx-1 hidden h-7 w-px bg-line sm:block" />
          </>
        )}
        <ProfileMenu initials={initials} fullName={fullName} sub={sub} title={title} profileHref={admin ? "/admin/profile" : "/app/profile"} avatarUrl={avatarUrl} companies={companies} activeCompanyId={activeCompanyId} links={companyLinks} />
      </div>
    </>
  );
}
