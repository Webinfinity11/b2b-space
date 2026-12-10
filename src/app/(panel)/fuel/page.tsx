import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ka } from "@/i18n/ka";
import { getActiveMembership, requireUser } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatNumber } from "@/lib/format";
import { FUEL_SELLER_SLUGS, isFuelSeller } from "@/lib/fuel";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/Card";
import { FuelOrderForm } from "@/components/panel/FuelOrderForm";

export const metadata: Metadata = { title: ka.fuel.navBuyer };

export default async function FuelPage() {
  const user = await requireUser("/fuel");
  const m = await getActiveMembership(user.id);
  if (m && isFuelSeller(m.company.slug)) redirect("/company/fuel");
  const seller = await db.company.findFirst({
    where: { slug: { in: FUEL_SELLER_SLUGS }, verificationStatus: "VERIFIED" },
    select: { id: true, logoUrl: true, fuelProducts: { where: { isVisible: true }, orderBy: { sortOrder: "asc" } } },
  });
  if (!seller) notFound();
  const individual = m
    ? await db.fuelClientDiscount.findUnique({ where: { sellerCompanyId_buyerCompanyId: { sellerCompanyId: seller.id, buyerCompanyId: m.companyId } } })
    : null;
  const orders = m ? await db.fuelRequest.findMany({ where: { buyerCompanyId: m.companyId }, orderBy: { createdAt: "desc" }, take: 20 }) : [];
  const chat = m
    ? await db.conversation.findFirst({
        where: { offerId: null, subject: ka.fuel.chatSubject, AND: [{ participants: { some: { companyId: m.companyId } } }, { participants: { some: { companyId: seller.id } } }] },
        select: { id: true },
      })
    : null;
  const fuels = seller.fuelProducts.map((f) => ({
    id: f.id,
    name: f.name,
    octane: f.octane,
    note: f.note,
    price: f.price ? Number(f.price) : null,
    discount: Number(individual?.discount ?? f.discount),
  }));

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        {seller.logoUrl && (
          // eslint-disable-next-line @next/next/no-img-element -- company logo
          <img src={seller.logoUrl} alt="" className="size-14 rounded-[12px] border border-line bg-white object-contain p-1.5" />
        )}
        <div>
          <h1 className="text-xl font-semibold sm:text-2xl">{ka.fuel.buyerTitle}</h1>
          <p className="text-sm text-muted">{ka.fuel.buyerText}</p>
        </div>
      </div>

      {fuels.length && m ? <FuelOrderForm fuels={fuels} chatHref={chat ? `/app/conversations/${chat.id}` : null} /> : <EmptyState text={m ? ka.fuel.noFuels : ka.fuel.noPermission} />}

      <Card>
        <CardHeader title={ka.fuel.myOrders} />
        <CardBody>
          {orders.length === 0 ? (
            <p className="text-sm text-muted">{ka.fuel.noOrders}</p>
          ) : (
            <ul className="divide-y divide-line">
              {orders.map((r) => (
                <li key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                  <span>
                    <strong>{r.fuel}</strong> · {formatNumber(r.liters)} {ka.fuel.unit}
                    <span className="ml-2 text-xs text-muted">{formatDate(r.createdAt)}</span>
                  </span>
                  {r.status === "INVOICED" && r.invoiceId ? (
                    <Link href={`/app/invoices/${r.invoiceId}`} className="rounded-full bg-accent px-3.5 py-1.5 text-xs font-bold text-white hover:bg-accent-hover">{ka.fuel.openInvoice}</Link>
                  ) : (
                    <span className="rounded-full bg-chip px-3 py-1 text-xs font-semibold text-secondary">{r.status === "REJECTED" ? ka.fuel.rejected : ka.fuel.waiting}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
