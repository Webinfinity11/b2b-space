import type { Metadata } from "next";
import { ka } from "@/i18n/ka";
import { requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { Shell, type NavGroup } from "@/components/panel/Shell";
import { Topbar } from "@/components/panel/Topbar";

export const metadata: Metadata = {
  title: { default: ka.admin.title, template: `%s - ${ka.admin.title}` },
  robots: { index: false, follow: false },
};

/**
 * Platform admin panel — a separate application area with its own layout,
 * navigation and guard (requireAdmin → 404 for everyone else).
 */
export default async function AdminLayout({ children }: LayoutProps<"/admin">) {
  const admin = await requireAdmin();
  const [pending, pendingUsers, newCampaigns, openReports] = await Promise.all([
    db.company.count({ where: { verificationStatus: "IN_REVIEW", createdBy: { status: { not: "PENDING" } } } }),
    db.user.count({ where: { status: "PENDING" } }),
    db.campaignRequest.count({ where: { status: "NEW" } }),
    db.report.count({ where: { status: "OPEN" } }),
  ]);
  const groups: NavGroup[] = [
    {
      compact: true,
      items: [
        { href: "/admin", label: ka.admin.overview, icon: "home" },
        { href: "/admin/offers", label: ka.admin.offers, icon: "tag" },
        { href: "/admin/registrations", label: ka.sgba.approvalsTitle, badge: pendingUsers, icon: "inbox" },
      ],
    },
    {
      compact: true,
      title: ka.admin.companies,
      items: [
        { href: "/admin/companies", label: ka.admin.companies, badge: pending, icon: "building" },
        { href: "/admin/users", label: ka.admin.users, icon: "users" },
        { href: "/admin/categories", label: ka.admin.categories, icon: "folder" },
        { href: "/admin/badges", label: ka.sgba.badgesTitle, icon: "star" },
      ],
    },
    {
      compact: true,
      title: "მოდერაცია",
      items: [
        { href: "/admin/conversations", label: ka.admin.conversations, icon: "chat" },
        { href: "/admin/campaigns", label: ka.sgba.campAdminTitle, badge: newCampaigns, icon: "trend" },
        { href: "/admin/reports", label: ka.reports.adminTitle, badge: openReports, icon: "shield" },
      ],
    },
    {
      compact: true,
      title: ka.admin.financeGroup,
      items: [
        { href: "/admin/invoices", label: ka.admin.invoices, icon: "invoice" },
        { href: "/admin/commissions", label: ka.sgba.commissionsAdmin, icon: "check" },
        { href: "/admin/finance", label: ka.admin.finance, icon: "chart" },
        { href: "/admin/analytics", label: ka.analyticsFilter.adminTitle, icon: "trend" },
      ],
    },
    {
      compact: true,
      title: ka.admin.systemGroup,
      items: [
        { href: "/admin/settings", label: ka.settings.title, icon: "settings" },
        { href: "/admin/profile", label: ka.panel.profile, icon: "user" },
        { href: "/admin/audit-log", label: ka.admin.auditLog, icon: "list" },
      ],
    },
  ];
  return (
    <Shell
      variant="admin"
      homeHref="/admin"
      label={ka.admin.panelBadge}
      groups={groups}
      top={
        <Topbar admin switchTo={{ href: "/app", label: "პლატფორმის ნახვა", short: "პლატფორმა" }} fullName={`${admin.firstName} ${admin.lastName}`} title={`${admin.firstName} ${admin.lastName}`} sub={ka.enums.platformRole.ADMIN} unread={0} />
      }
    >
      {children}
    </Shell>
  );
}
