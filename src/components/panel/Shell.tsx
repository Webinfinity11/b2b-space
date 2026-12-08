"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { ka } from "@/i18n/ka";
import { Icon, type IconName } from "@/components/ui/Icon";
import { BrandMarkSvg } from "@/components/ui/BrandMark";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

export type NavItem = { href: string; label: string; badge?: number; icon?: IconName };
/** `compact` groups are secondary sections: same menu, smaller rows. */
export type NavGroup = { title?: string; items: NavItem[]; compact?: boolean };

/**
 * Workspace shell (members and admin): navy menu on the left, white top bar, content on a soft canvas.
 * On narrow screens the menu becomes a drawer.
 */
export function Shell({ variant, groups, top, children, homeHref, label }: { variant: "panel" | "admin"; groups: NavGroup[]; top: ReactNode; children: ReactNode; homeHref: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  // eslint-disable-next-line react-hooks/set-state-in-effect -- close drawer on navigation
  useEffect(() => setOpen(false), [pathname]);
  // While the drawer is open the page behind it must not scroll.
  useEffect(() => {
    if (!open) return;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  // Only the most specific matching item is active (e.g. /company/team, not also /company).
  const matches = (href: string) => pathname === href || (href !== homeHref && pathname.startsWith(`${href}/`));
  const best = groups.flatMap((g) => g.items.map((i) => i.href)).filter(matches).sort((a, b) => b.length - a.length)[0];

  const menu = (
    <div className="flex h-full flex-col bg-side text-white">
      <Link href={homeHref} aria-label={ka.brand} className="flex h-[68px] shrink-0 items-center gap-3 px-5">
        <BrandMarkSvg className="h-[36px] w-[28px] [&_path]:fill-white [&_path:nth-child(even)]:opacity-60" />
        <span className="leading-none">
          <span className="block text-[22px] font-extrabold tracking-[-0.3px]">SGBA</span>
          <span className="mt-1 block text-[11px] font-semibold text-white/85">{label ?? "Business Network"}</span>
        </span>
      </Link>
      <nav aria-label={ka.nav.menu} className="min-h-0 flex-1 overflow-y-auto px-2.5 pb-3 pt-2 [scrollbar-width:thin]">
        {groups.map((g, gi) => (
          <div key={gi} className={gi > 0 ? "mt-3 border-t border-white/10 pt-3" : ""}>
            {g.title && <div className="px-3 pb-1 text-[11px] font-bold text-white/50">{g.title}</div>}
            {g.items.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={item.href === best ? "page" : undefined}
                className={`flex items-center gap-3 rounded-[8px] px-3 ${g.compact ? "min-h-9 py-1.5 text-[13px]" : "min-h-12 py-2 text-[14px] font-semibold"} ${item.href === best ? "bg-side-active text-white" : "text-white/80 hover:bg-white/10 hover:text-white"}`}
              >
                {item.icon && <Icon name={item.icon} size={g.compact ? 17 : 21} />}
                <span className="min-w-0 flex-1 leading-snug">{item.label}</span>
                {item.badge ? <span className="rounded-full bg-white px-1.5 text-[11px] font-bold tabular-nums text-[#10284a]">{item.badge}</span> : null}
              </Link>
            ))}
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 justify-end border-t border-white/10 p-3">
        <ThemeToggle className="size-9! border-white/20! bg-transparent! text-white!" />
      </div>
    </div>
  );

  return (
    <div className={`member ${variant === "admin" ? "admin" : ""} min-h-dvh bg-canvas`}>
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-[224px] lg:block">{menu}</aside>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label={ka.nav.close} className="absolute inset-0 bg-[rgb(11_18_37/0.45)]" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[270px] max-w-[85vw] shadow-2xl">
            {menu}
            <button type="button" onClick={() => setOpen(false)} aria-label={ka.nav.close} className="absolute right-3 top-3.5 grid size-10 place-items-center rounded-[10px] bg-white/10 text-lg text-white">
              ✕
            </button>
          </aside>
        </div>
      )}
      <div className="lg:pl-[224px]">
        <header className="sticky top-0 z-30 border-b border-line bg-surface">
          <div className="flex h-[60px] items-center gap-2 px-3 sm:gap-4 sm:px-5">
            <button type="button" onClick={() => setOpen(true)} aria-label={ka.nav.menu} className="grid size-10 shrink-0 place-items-center rounded-[10px] text-ink hover:bg-chip lg:hidden">
              <Icon name="menu" size={22} />
            </button>
            {top}
          </div>
        </header>
        <main className="mx-auto max-w-[1500px] px-3 pb-10 pt-4 sm:px-5">{children}</main>
      </div>
    </div>
  );
}
