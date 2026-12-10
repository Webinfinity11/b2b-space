import type { Metadata } from "next";
import { ka } from "@/i18n/ka";
import { getActiveMembership, getMemberships, requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";
import { isFuelSeller } from "@/lib/fuel";
import { companyName } from "@/lib/public";
import { Shell, type NavGroup } from "@/components/panel/Shell";
import { Topbar } from "@/components/panel/Topbar";

export const metadata: Metadata = { title: { default: ka.panel.title, template: `%s - ${ka.brand}` } };

/**
 * Participant panel (users & companies). Completely separate from /admin:
 * own layout, navigation and guards. Every page/action re-checks access on the server.
 */
export default async function PanelLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const [memberships, active, unread] = await Promise.all([
    getMemberships(user.id),
    getActiveMembership(user.id),
    db.notification.count({ where: { userId: user.id, readAt: null } }),
  ]);

  const n = ka.sgba.nav;
  const fuelSeller = Boolean(active && isFuelSeller(active.company.slug));
  const fuelOrders = fuelSeller ? await db.fuelRequest.count({ where: { sellerCompanyId: active!.companyId, status: "NEW" } }) : 0;
  const canFinance = !active || hasPermission(active, "finance.view") || hasPermission(active, "invoices.view");
  const owner = active?.role === "OWNER";
  const groups: NavGroup[] = [
    {
      items: [
        { href: "/app", label: n.home, icon: "home" },
        { href: "/offers", label: n.offers, icon: "tag" },
        { href: "/companies", label: n.businesses, icon: "building" },
        { href: "/app/conversations", label: n.deals, icon: "handshake" },
        { href: "/app/campaigns", label: n.campaigns, icon: "megaphone" },
        ...(!fuelSeller ? [{ href: "/fuel", label: ka.fuel.navBuyer, icon: "car" as const }] : hasPermission(active!, "invoices.manage") ? [{ href: "/company/fuel", label: ka.fuel.navSeller, badge: fuelOrders, icon: "car" as const }] : []),
      ],
    },
    {
      compact: true,
      items: [
        ...(active ? [{ href: "/company/offers", label: n.myOffers, icon: "star" as const }, { href: "/company/requests", label: n.myRequests, icon: "search" as const }] : []),
        { href: "/app/invoices", label: n.documents, icon: "file" },
        ...(canFinance ? [{ href: "/app/finance", label: n.finance, icon: "coins" as const }] : []),
        { href: "/app/analytics", label: n.analytics, icon: "chart" },
        { href: "/app/notifications", label: n.messages, badge: unread, icon: "bell" },
        ...(active ? [{ href: "/company/team", label: n.employees, icon: "users" as const }] : []),
        ...(active && hasPermission(active, "company.edit") ? [{ href: "/company/profile", label: n.companyProfile, icon: "building" as const }] : []),
        { href: owner ? "/company/settings" : "/app/profile", label: owner ? n.settings : ka.panel.profile, icon: "settings" },
      ],
    },
  ];

  const companies = memberships.map((mm) => ({ id: mm.companyId, name: companyName(mm.company) }));
  const companyLinks = [
    ...(active ? [{ href: `/companies/${active.company.slug}`, label: n.companyProfile }] : []),
    ...(active && hasPermission(active, "company.edit") ? [{ href: "/company/profile", label: ka.sgba.editProfile }] : []),
    ...(active ? [{ href: "/company/team", label: n.employees }] : []),
    ...(owner ? [{ href: "/company/settings", label: n.settings }] : []),
  ];

  return (
    <Shell
      variant="panel"
      homeHref="/app"
      groups={groups}
      top={
        <Topbar
          switchTo={user.platformRole === "ADMIN" ? { href: "/admin", label: ka.admin.panelBadge, short: "ადმინი" } : undefined}
          avatarUrl={user.avatarUrl}
          fullName={`${user.firstName} ${user.lastName}`}
          title={active ? companyName(active.company) : `${user.firstName} ${user.lastName}`}
          sub={active ? `${companyName(active.company)} · ${ka.enums.memberRole[active.role]}` : ka.panel.personalMode}
          unread={unread}
          companies={companies}
          activeCompanyId={active?.companyId ?? null}
          companyLinks={companyLinks}
        />
      }
    >
      {children}
    </Shell>
  );
}
