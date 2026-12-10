import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { deleteClientDiscountAction, saveClientDiscountAction, saveFuelAction } from "@/actions/fuel";
import { ka } from "@/i18n/ka";
import { requireCompany } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDateTime, formatMoney, formatNumber } from "@/lib/format";
import { FUEL_DISCOUNT, isFuelSeller } from "@/lib/fuel";
import { companyName } from "@/lib/public";
import { Button } from "@/components/ui/Button";
import { Card, CardBody, CardHeader, EmptyState } from "@/components/ui/Card";
import { ActionForm, Field, Input, Select, SubmitButton, Toast } from "@/components/ui/Form";
import { FuelOrderRow } from "@/components/panel/FuelOrderRow";
import { FuelRow } from "@/components/panel/FuelRow";
import { fuelOrderColumns } from "@/components/panel/fuel-columns";

export const metadata: Metadata = { title: ka.fuel.sellerTitle };

const buyerSelect = { select: { legalName: true, tradeName: true } } as const;

export default async function FuelSellerPage({ searchParams }: PageProps<"/company/fuel">) {
  const { membership } = await requireCompany("invoices.manage");
  if (!isFuelSeller(membership.company.slug)) notFound();
  const companyId = membership.companyId;
  const { tab: raw, sent } = await searchParams;
  const tab = raw === "fuels" || raw === "clients" ? raw : "orders";

  const [open, done, fuels, clients, invoiced] = await Promise.all([
    db.fuelRequest.findMany({ where: { sellerCompanyId: companyId, status: "NEW" }, include: { buyerCompany: buyerSelect }, orderBy: { createdAt: "asc" } }),
    db.fuelRequest.findMany({ where: { sellerCompanyId: companyId, status: { not: "NEW" } }, include: { buyerCompany: buyerSelect }, orderBy: { createdAt: "desc" }, take: 100 }),
    db.fuelProduct.findMany({ where: { companyId }, orderBy: { sortOrder: "asc" } }),
    db.fuelClientDiscount.findMany({ where: { sellerCompanyId: companyId }, include: { buyerCompany: buyerSelect } }),
    db.fuelRequest.findMany({ where: { sellerCompanyId: companyId, status: "INVOICED" }, select: { liters: true, unitPrice: true, discount: true } }),
  ]);
  // "Write" goes straight to the fuel chat with that company.
  const chats = await db.conversation.findMany({
    where: { offerId: null, subject: ka.fuel.chatSubject, participants: { some: { companyId } } },
    select: { id: true, participants: { select: { companyId: true } } },
  });
  const chatWith = (buyerId: string) => {
    const chat = chats.find((c) => c.participants.some((p) => p.companyId === buyerId));
    return chat ? `/app/conversations/${chat.id}` : "/app/conversations";
  };
  const liters = invoiced.reduce((s, r) => s + Number(r.liters), 0);
  const total = invoiced.reduce((s, r) => s + Number(r.liters) * (Number(r.unitPrice ?? 0) - Number(r.discount ?? 0)), 0);

  const tabs = [
    { key: "orders", label: `${ka.fuel.tabOrders}${open.length ? ` (${open.length})` : ""}` },
    { key: "fuels", label: ka.fuel.tabFuels },
    { key: "clients", label: ka.fuel.tabClients },
  ];

  return (
    <div className="space-y-4">
      {typeof sent === "string" && <Toast key={sent} text={ka.fuel.invoiceSent} />}
      <div>
        <h1 className="text-2xl font-semibold">{ka.fuel.sellerTitle}</h1>
        <p className="mt-1 text-sm text-muted">{ka.fuel.sellerText}</p>
      </div>

      <Card className="grid grid-cols-3 divide-x divide-line">
        {[
          { label: ka.fuel.statNew, value: String(open.length) },
          { label: ka.fuel.statLiters, value: formatNumber(liters) },
          { label: ka.fuel.statSum, value: formatMoney(total.toFixed(2), "GEL") },
        ].map((x) => (
          <div key={x.label} className="px-4 py-2.5">
            <div className="text-lg font-extrabold tabular-nums text-ink">{x.value}</div>
            <div className="text-xs text-muted">{x.label}</div>
          </div>
        ))}
      </Card>

      <nav className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map((t) => (
          <Link key={t.key} href={`/company/fuel?tab=${t.key}`} className={`inline-flex h-10 shrink-0 items-center whitespace-nowrap rounded-[9px] border px-4 text-[13px] font-semibold ${tab === t.key ? "border-accent bg-accent text-white" : "border-line bg-surface text-ink hover:border-accent/50"}`}>
            {t.label}
          </Link>
        ))}
      </nav>

      {tab === "orders" && (
        <>
          {open.length === 0 ? (
            <EmptyState text={ka.fuel.empty} />
          ) : (
            <Card className="divide-y divide-line">
              <div className={`${fuelOrderColumns} px-4 py-2 text-xs font-semibold text-muted max-xl:hidden`}>
                <span>{ka.fuel.client}</span>
                <span>{ka.fuel.fuelAndLiters}</span>
                <span className="text-right">{ka.fuel.payable}</span>
                <span />
              </div>
              {open.map((r) => {
                const product = fuels.find((f) => f.name === r.fuel);
                return (
                  <FuelOrderRow
                    key={r.id}
                    requestId={r.id}
                    chatHref={chatWith(r.buyerCompanyId)}
                    company={companyName(r.buyerCompany)}
                    date={formatDateTime(r.createdAt)}
                    fuel={r.fuel}
                    liters={Number(r.liters)}
                    comment={r.comment}
                    defaultPrice={product?.price?.toFixed(2) ?? ""}
                    defaultDiscount={(r.discount ?? product?.discount)?.toFixed(2) ?? FUEL_DISCOUNT}
                  />
                );
              })}
            </Card>
          )}
          {done.length > 0 && (
            <Card>
              <CardHeader title={ka.fuel.history} />
              <CardBody className="divide-y divide-line">
                {done.map((r) => (
                  <div key={r.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
                    <span><strong>{companyName(r.buyerCompany)}</strong> · {r.fuel} · {formatNumber(r.liters)} {ka.fuel.unit}</span>
                    {r.status === "REJECTED" ? (
                      <span className="text-muted">{ka.fuel.rejected}</span>
                    ) : r.invoiceId ? (
                      <Link href={`/app/invoices/${r.invoiceId}`} className="font-semibold text-accent-strong hover:underline">{ka.fuel.openInvoice}</Link>
                    ) : null}
                  </div>
                ))}
              </CardBody>
            </Card>
          )}
        </>
      )}

      {tab === "fuels" && (
        <>
          <p className="text-sm text-muted">{ka.fuel.fuelsHint}</p>
          <Card className="divide-y divide-line">
            <div className="grid grid-cols-[minmax(0,1fr)_100px_100px_320px] gap-x-4 px-4 py-2 text-xs font-semibold text-muted max-lg:hidden">
              <span>{ka.fuel.name}</span>
              <span>{ka.fuel.standardPrice}</span>
              <span>{ka.fuel.discountShort}</span>
              <span />
            </div>
            {fuels.map((f) => (
              <FuelRow
                key={f.id}
                fuel={{ id: f.id, name: f.name, octane: f.octane ?? "", note: f.note ?? "", price: f.price?.toFixed(2) ?? "", discount: f.discount.toFixed(2), isVisible: f.isVisible }}
              />
            ))}
          </Card>
          <Card>
            <details>
              <summary className="cursor-pointer list-none px-4 py-3 text-sm font-bold text-accent">+ {ka.fuel.addFuel}</summary>
              <CardBody className="max-w-xl border-t border-line">
                <NewFuelForm />
              </CardBody>
            </details>
          </Card>
        </>
      )}

      {tab === "clients" && <Clients companyId={companyId} clients={clients.map((c) => ({ id: c.buyerCompanyId, name: companyName(c.buyerCompany), discount: c.discount.toFixed(2) }))} />}
    </div>
  );
}

function NewFuelForm() {
  return (
    <ActionForm action={saveFuelAction} className="space-y-3" resetOnSuccess toast>
      <div className="grid grid-cols-[minmax(0,1fr)_90px] gap-3">
        <Field label={ka.fuel.name} name="name"><Input name="name" maxLength={60} /></Field>
        <Field label={ka.fuel.octaneLabel} name="octane"><Input name="octane" maxLength={10} /></Field>
      </div>
      <div className="grid grid-cols-2 items-end gap-3">
        <Field label={ka.fuel.standardPrice} name="price"><Input name="price" inputMode="decimal" placeholder="3.85" /></Field>
        <Field label={ka.fuel.discountPerLiter} name="discount"><Input name="discount" inputMode="decimal" defaultValue={FUEL_DISCOUNT} /></Field>
      </div>
      <Field label={ka.fuel.note} name="note"><Input name="note" maxLength={200} /></Field>
      <SubmitButton>{ka.fuel.add}</SubmitButton>
    </ActionForm>
  );
}

async function Clients({ companyId, clients }: { companyId: string; clients: { id: string; name: string; discount: string }[] }) {
  const companies = await db.company.findMany({ where: { verificationStatus: "VERIFIED", id: { not: companyId } }, select: { id: true, legalName: true, tradeName: true }, orderBy: { legalName: "asc" } });
  return (
    <div className="grid items-start gap-3 lg:grid-cols-[360px_minmax(0,1fr)]">
      <Card>
        <CardBody>
          <ActionForm action={saveClientDiscountAction} className="space-y-3" resetOnSuccess toast>
            <p className="text-sm text-muted">{ka.fuel.clientsHint}</p>
            <Field label={ka.fuel.client} name="buyerCompanyId">
              <Select name="buyerCompanyId" placeholder={ka.fuel.chooseClient} options={companies.map((c) => ({ value: c.id, label: companyName(c) }))} />
            </Field>
            <Field label={ka.fuel.discountPerLiter} name="discount"><Input name="discount" inputMode="decimal" placeholder="0.30" /></Field>
            <SubmitButton className="w-full">{ka.fuel.save}</SubmitButton>
          </ActionForm>
        </CardBody>
      </Card>
      {clients.length === 0 ? (
        <EmptyState text={ka.fuel.noClients} />
      ) : (
        <Card>
          <CardBody className="divide-y divide-line">
            {clients.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                <strong>{c.name}</strong>
                <span className="ml-auto tabular-nums">{c.discount} {ka.fuel.perLiter}</span>
                <form action={deleteClientDiscountAction}>
                  <input type="hidden" name="buyerCompanyId" value={c.id} />
                  <Button type="submit" size="sm" variant="ghost">{ka.fuel.remove}</Button>
                </form>
              </div>
            ))}
          </CardBody>
        </Card>
      )}
    </div>
  );
}
