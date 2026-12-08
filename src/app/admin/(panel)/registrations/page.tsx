import type { Metadata } from "next";
import { ka } from "@/i18n/ka";
import Link from "next/link";
import { reorderCompaniesAction, setUserStatusAction } from "@/actions/admin";
import { requireAdmin } from "@/lib/authz";
import { db } from "@/lib/db";
import { formatDate, formatDateTime } from "@/lib/format";
import { companyName, companyOrder } from "@/lib/public";
import { SortableList } from "@/components/ui/SortableList";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { controlClass } from "@/components/ui/styles";
import { Card, EmptyState, PageHeader } from "@/components/ui/Card";

export const metadata: Metadata = { title: ka.sgba.approvalsTitle };

/** Company registrations waiting for an administrator's decision. */
export default async function RegistrationsPage() {
  await requireAdmin();
  const users = await db.user.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "asc" },
    include: {
      createdCompanies: {
        select: {
          id: true, legalName: true, registrationNumber: true, city: true, legalAddress: true, businessRole: true, size: true, direction: true,
          categories: { select: { category: { select: { name: true } } } },
        },
      },
    },
  });

  const approved = await db.company.findMany({
    where: { verificationStatus: "VERIFIED" },
    orderBy: companyOrder,
    select: {
      id: true, legalName: true, tradeName: true, registrationNumber: true, verifiedAt: true,
      verificationDecisions: { where: { toStatus: "VERIFIED" }, orderBy: { createdAt: "desc" }, take: 1, select: { reviewer: { select: { firstName: true, lastName: true } } } },
    },
  });

  return (
    <>
      <PageHeader title={ka.sgba.approvalsTitle} text={ka.sgba.approvalsText} />
      {users.length === 0 ? (
        <EmptyState text={ka.sgba.approvalsEmpty} />
      ) : (
        <div className="grid gap-4 xl:grid-cols-2">
          {users.map((u) => {
            const c = u.createdCompanies[0];
            return (
              <Card key={u.id} className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-lg font-semibold text-ink">{c?.legalName ?? `${u.firstName} ${u.lastName}`}</div>
                    {c && <div className="text-sm text-muted">{ka.companyForm.registrationNumber}: {c.registrationNumber}</div>}
                  </div>
                  <Badge tone="warning">{ka.enums.userStatus.PENDING}</Badge>
                </div>
                {c && (
                  <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
                    <Item label={ka.sgba.industry} value={c.categories.map((x) => x.category.name).join(", ") || "-"} />
                    <Item label={ka.sgba.city} value={c.city ?? "-"} />
                    <Item label={ka.sgba.role} value={ka.sgba.roles[c.businessRole]} />
                    <Item label={ka.sgba.size} value={ka.sgba.sizeFull[c.size]} />
                    <Item label={ka.sgba.direction} value={c.direction || "-"} />
                    <Item label={ka.sgba.legalAddressOptional} value={c.legalAddress || "-"} />
                  </dl>
                )}
                <div className="mt-4 rounded-[10px] bg-canvas px-3 py-2.5 text-sm">
                  <div className="text-xs text-muted">{ka.sgba.applicant}</div>
                  <div className="font-medium">{u.firstName} {u.lastName}</div>
                  <div className="text-muted">{u.email}{u.phone ? ` · ${u.phone}` : ""}</div>
                  <div className="mt-1 text-xs text-muted">{ka.sgba.submitted}: {formatDateTime(u.createdAt)}</div>
                </div>
                <div className="mt-4 flex flex-wrap gap-2">
                  <form action={setUserStatusAction}>
                    <input type="hidden" name="userId" value={u.id} />
                    <input type="hidden" name="status" value="ACTIVE" />
                    <Button type="submit">{ka.sgba.approveCompany}</Button>
                  </form>
                  <details className="w-full">
                    <summary className="cursor-pointer text-sm font-medium text-danger">{ka.sgba.rejectCompany}</summary>
                    <form action={setUserStatusAction} className="mt-2 flex flex-wrap gap-2">
                      <input type="hidden" name="userId" value={u.id} />
                      <input type="hidden" name="status" value="REJECTED" />
                      <input name="reason" required minLength={3} placeholder={ka.admin.rejectReason} className={`${controlClass} h-10 min-w-64 flex-1`} />
                      <Button type="submit" variant="danger">{ka.sgba.rejectCompany}</Button>
                    </form>
                  </details>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <section className="mt-8">
        <h2 className="text-lg font-semibold text-ink">{ka.sgba.approvedTitle(approved.length)}</h2>
        <p className="mb-3 mt-1 text-sm text-muted">{ka.sgba.approvedOrderText}</p>
        {approved.length === 0 ? (
          <EmptyState text={ka.common.noData} />
        ) : (
          <Card className="overflow-hidden pb-2">
            <SortableList
              onReorder={reorderCompaniesAction}
              items={approved.map((c) => {
                const by = c.verificationDecisions[0]?.reviewer;
                return {
                  id: c.id,
                  content: (
                    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 py-3 pr-2">
                      <div className="min-w-0">
                        <Link href={`/admin/companies/${c.id}`} className="font-medium text-accent-strong hover:underline">{companyName(c)}</Link>
                        <div className="text-xs text-muted">{ka.companyForm.registrationNumber}: {c.registrationNumber}</div>
                      </div>
                      <div className="text-xs text-muted">
                        {c.verifiedAt ? `${ka.sgba.approvedOn}: ${formatDate(c.verifiedAt)}` : "-"}
                        {by ? ` · ${by.firstName} ${by.lastName}` : ""}
                      </div>
                    </div>
                  ),
                };
              })}
            />
          </Card>
        )}
      </section>
    </>
  );
}

function Item({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className="truncate">{value}</dd>
    </div>
  );
}
