"use server";

import { revalidatePath } from "next/cache";
import { Prisma } from "@/generated/prisma/client";
import { sendInvoiceAction } from "@/actions/deals";
import { ka } from "@/i18n/ka";
import { audit } from "@/lib/audit";
import { ForbiddenError, assertUser, getActiveMembership } from "@/lib/authz";
import { db } from "@/lib/db";
import { fail, type FormState } from "@/lib/forms";
import { isFuelSeller } from "@/lib/fuel";
import { notify } from "@/lib/notify";
import { hasPermission } from "@/lib/permissions";
import { rateLimit } from "@/lib/rate-limit";

const number = (v: FormDataEntryValue | null) => String(v ?? "").trim().replace(/\s/g, "").replace(",", ".");

async function managers(companyId: string) {
  const members = await db.companyMember.findMany({ where: { companyId, status: "ACTIVE" }, select: { userId: true, role: true, permissions: true } });
  return members.filter((m) => hasPermission(m, "invoices.manage")).map((m) => m.userId);
}

const AMOUNT = /^\d{1,6}(\.\d{1,2})?$/;

function refresh() {
  revalidatePath("/fuel");
  revalidatePath("/company/fuel");
  revalidatePath("/", "layout"); // menu badge
}

const orderLink = (requestId: string) => `/company/fuel?order=${requestId}`;

/** A handled order needs no attention any more, so its "new order" notification counts as read. */
async function markOrderSeen(requestId: string) {
  await db.notification.updateMany({ where: { link: orderLink(requestId), readAt: null }, data: { readAt: new Date() } });
}

/** Buyer: choose the fuel and the litres. */
export async function createFuelRequestAction(_: FormState, formData: FormData): Promise<FormState> {
  const user = await assertUser();
  const m = await getActiveMembership(user.id);
  if (!m || m.company.verificationStatus !== "VERIFIED" || !(hasPermission(m, "purchasing") || hasPermission(m, "responses.manage"))) return fail(ka.fuel.noPermission, formData);
  if (!rateLimit(`fuel:${user.id}`, 20, 60 * 60_000)) return fail(ka.auth.tooManyAttempts, formData);
  const product = await db.fuelProduct.findFirst({
    where: { id: String(formData.get("fuelId")), isVisible: true },
    include: { company: { select: { id: true, slug: true, verificationStatus: true } } },
  });
  const seller = product?.company;
  if (!product || !seller || !isFuelSeller(seller.slug) || seller.verificationStatus !== "VERIFIED" || seller.id === m.companyId) return fail(ka.errors.forbidden);

  const liters = number(formData.get("liters"));
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(liters) || Number(liters) <= 0) return fail(ka.validation.formErrors, formData, { liters: ka.validation.positive });
  const comment = String(formData.get("comment") ?? "").trim().slice(0, 500);

  const individual = await db.fuelClientDiscount.findUnique({ where: { sellerCompanyId_buyerCompanyId: { sellerCompanyId: seller.id, buyerCompanyId: m.companyId } } });
  const fuel = product.name;
  const request = await db.fuelRequest.create({
    data: { sellerCompanyId: seller.id, buyerCompanyId: m.companyId, buyerUserId: user.id, fuel, liters, comment: comment || null, discount: individual?.discount ?? product.discount },
  });
  // The order opens the negotiation right away, so both sides can talk before the invoice.
  const owner = await db.companyMember.findFirst({ where: { companyId: seller.id, status: "ACTIVE", role: "OWNER" }, select: { userId: true } });
  if (owner) {
    const conversationId = await fuelConversation(request, seller.id, owner.userId);
    await db.message.create({ data: { conversationId, senderId: user.id, kind: "TEXT", body: ka.fuel.orderMessage(fuel, liters, comment) } });
    await db.conversation.update({ where: { id: conversationId }, data: { lastMessageAt: new Date() } });
  }
  await notify(await managers(seller.id), { type: "NEW_RESPONSE", title: ka.fuel.newRequest(m.company.tradeName || m.company.legalName, fuel, liters), link: orderLink(request.id) });
  await audit({ actorId: user.id, action: "fuel.requested", entityType: "FuelRequest", entityId: request.id, metadata: { fuel, liters } });
  refresh();
  return { ok: true, message: ka.fuel.sent };
}

// ─────────────────────────────── Seller: fuels & discounts ───────────────────────────────

async function assertSeller() {
  const user = await assertUser();
  const m = await getActiveMembership(user.id);
  if (!m || !isFuelSeller(m.company.slug) || !hasPermission(m, "invoices.manage")) throw new ForbiddenError();
  return { user, m };
}

/** Adds a fuel, or updates it when an id is sent. */
export async function saveFuelAction(_: FormState, formData: FormData): Promise<FormState> {
  const { user, m } = await assertSeller();
  const id = String(formData.get("fuelId") ?? "");
  const name = String(formData.get("name") ?? "").trim().slice(0, 60);
  const price = number(formData.get("price"));
  const discount = number(formData.get("discount")) || "0";
  const errors: Record<string, string> = {};
  if (!name) errors.name = ka.validation.required;
  if (price && (!AMOUNT.test(price) || Number(price) <= 0)) errors.price = ka.fuel.badNumber;
  if (!AMOUNT.test(discount)) errors.discount = ka.fuel.badNumber;
  else if (price && !errors.price && Number(discount) >= Number(price)) errors.price = ka.fuel.priceInvalid;
  if (Object.keys(errors).length) return fail(ka.validation.formErrors, formData, errors);
  const data = {
    name,
    price: price || null,
    discount,
    octane: String(formData.get("octane") ?? "").trim().slice(0, 10) || null,
    note: String(formData.get("note") ?? "").trim().slice(0, 200) || null,
  };
  if (id) {
    const r = await db.fuelProduct.updateMany({ where: { id, companyId: m.companyId }, data });
    if (!r.count) throw new ForbiddenError();
  } else {
    const last = await db.fuelProduct.aggregate({ where: { companyId: m.companyId }, _max: { sortOrder: true } });
    await db.fuelProduct.create({ data: { ...data, companyId: m.companyId, sortOrder: (last._max.sortOrder ?? 0) + 1 } });
  }
  await audit({ actorId: user.id, action: "fuel.product_saved", entityType: "FuelProduct", entityId: id || null, metadata: { name, price, discount } });
  refresh();
  return { ok: true, message: ka.fuel.saved };
}

export async function toggleFuelAction(formData: FormData) {
  const { m } = await assertSeller();
  const id = String(formData.get("fuelId"));
  await db.fuelProduct.updateMany({ where: { id, companyId: m.companyId }, data: { isVisible: formData.get("visible") === "1" } });
  refresh();
}

export async function deleteFuelAction(formData: FormData) {
  const { user, m } = await assertSeller();
  const id = String(formData.get("fuelId"));
  await db.fuelProduct.deleteMany({ where: { id, companyId: m.companyId } });
  await audit({ actorId: user.id, action: "fuel.product_deleted", entityType: "FuelProduct", entityId: id });
  refresh();
}

export async function saveClientDiscountAction(_: FormState, formData: FormData): Promise<FormState> {
  const { user, m } = await assertSeller();
  const buyerCompanyId = String(formData.get("buyerCompanyId") ?? "");
  const discount = number(formData.get("discount"));
  const errors: Record<string, string> = {};
  const buyer = buyerCompanyId ? await db.company.findFirst({ where: { id: buyerCompanyId, verificationStatus: "VERIFIED" }, select: { id: true } }) : null;
  if (!buyer || buyer.id === m.companyId) errors.buyerCompanyId = ka.validation.required;
  if (!AMOUNT.test(discount)) errors.discount = ka.fuel.badNumber;
  if (Object.keys(errors).length) return fail(ka.validation.formErrors, formData, errors);
  const key = { sellerCompanyId: m.companyId, buyerCompanyId };
  await db.fuelClientDiscount.upsert({ where: { sellerCompanyId_buyerCompanyId: key }, update: { discount }, create: { ...key, discount } });
  await audit({ actorId: user.id, action: "fuel.client_discount_saved", entityType: "Company", entityId: buyerCompanyId, metadata: { discount } });
  refresh();
  return { ok: true, message: ka.fuel.saved };
}

export async function deleteClientDiscountAction(formData: FormData) {
  const { m } = await assertSeller();
  await db.fuelClientDiscount.deleteMany({ where: { sellerCompanyId: m.companyId, buyerCompanyId: String(formData.get("buyerCompanyId")) } });
  refresh();
}

// ─────────────────────────────── Seller: orders ───────────────────────────────

async function sellerRequest(id: string) {
  const { user, m } = await assertSeller();
  const request = await db.fuelRequest.findFirst({ where: { id, sellerCompanyId: m.companyId } });
  if (!request) throw new ForbiddenError();
  return { user, m, request };
}

/** Seller: confirm the price per litre and the discount — the invoice is calculated and sent. */
export async function invoiceFuelRequestAction(_: FormState, formData: FormData): Promise<FormState> {
  const { user, m, request } = await sellerRequest(String(formData.get("requestId")));
  const price = number(formData.get("unitPrice"));
  const discount = number(formData.get("discount")) || "0";
  if (!AMOUNT.test(discount)) return fail(ka.validation.formErrors, formData, { discount: ka.fuel.badNumber });
  if (!AMOUNT.test(price) || new Prisma.Decimal(price).lte(discount)) {
    return fail(ka.validation.formErrors, formData, { unitPrice: ka.fuel.priceInvalid });
  }

  // Claim the request first, so a double click can't issue two invoices.
  const claimed = await db.fuelRequest.updateMany({ where: { id: request.id, status: "NEW" }, data: { status: "INVOICED", unitPrice: price, discount } });
  if (!claimed.count) return fail(ka.fuel.alreadyHandled);

  const liters = request.liters.toString();
  const invoice = new FormData();
  for (const [key, value] of Object.entries({
    currency: "GEL",
    discountAmount: request.liters.mul(discount).toFixed(2),
    taxRatePercent: "",
    deliveryTerms: "",
    deliveryCost: "",
    paymentTerms: "",
    notes: Number(discount) ? ka.fuel.invoiceNote(discount, liters) : "",
    itemName: ka.fuel.itemName(request.fuel),
    itemDescription: "",
    itemQuantity: liters,
    itemUnit: ka.fuel.unit,
    itemUnitPrice: price,
    stay: "1",
  }))
    invoice.set(key, value);

  const release = () => db.fuelRequest.update({ where: { id: request.id }, data: { status: "NEW", unitPrice: null, discount: request.discount } });
  let result: FormState;
  try {
    invoice.set("conversationId", await fuelConversation(request, m.companyId, user.id));
    result = await sendInvoiceAction({}, invoice);
  } catch (e) {
    await release();
    throw e;
  }
  if (!result.ok) {
    await release();
    return fail(result.message ?? ka.fuel.cannotInvoice, formData);
  }
  await markOrderSeen(request.id);
  const conversationId = String(invoice.get("conversationId"));
  const created = await db.invoice.findFirst({
    where: { dealTermsVersion: { dealTerms: { conversationId } } },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  await db.fuelRequest.update({ where: { id: request.id }, data: { invoiceId: created?.id ?? null } });
  refresh();
  return { ok: true, message: result.message };
}

/**
 * The fuel deal chat of one buyer and the fuel company. Kept separate from ordinary chats, so the
 * fuel company is always the seller there (an older chat may have it as the buyer).
 */
async function fuelConversation(request: { buyerCompanyId: string; buyerUserId: string }, sellerCompanyId: string, sellerUserId: string) {
  const existing = await db.conversation.findFirst({
    where: {
      offerId: null,
      subject: ka.fuel.chatSubject,
      AND: [{ participants: { some: { companyId: request.buyerCompanyId } } }, { participants: { some: { companyId: sellerCompanyId } } }],
    },
    select: { id: true },
  });
  if (existing) {
    await db.conversationParticipant.upsert({
      where: { conversationId_userId: { conversationId: existing.id, userId: sellerUserId } },
      update: {},
      create: { conversationId: existing.id, userId: sellerUserId, companyId: sellerCompanyId, side: "AUTHOR" },
    });
    return existing.id;
  }
  const created = await db.conversation.create({
    data: {
      subject: ka.fuel.chatSubject,
      sellerSide: "AUTHOR",
      participants: {
        create: [
          { userId: sellerUserId, companyId: sellerCompanyId, side: "AUTHOR", lastReadAt: new Date() },
          { userId: request.buyerUserId, companyId: request.buyerCompanyId, side: "RESPONDER" },
        ],
      },
      messages: { create: { kind: "SYSTEM", body: "conversation.direct" } },
    },
  });
  return created.id;
}

/**
 * Fuel invoice sent from the chat: for an existing order, or (after talking it over) for a fuel and
 * litres the seller picks right there.
 */
export async function invoiceFromChatAction(prev: FormState, formData: FormData): Promise<FormState> {
  if (formData.get("requestId")) return invoiceFuelRequestAction(prev, formData);
  const { m } = await assertSeller();
  const conversation = await db.conversation.findFirst({
    where: { id: String(formData.get("conversationId")), offerId: null, subject: ka.fuel.chatSubject, participants: { some: { companyId: m.companyId } } },
    select: { participants: { select: { userId: true, companyId: true }, orderBy: { createdAt: "asc" } } },
  });
  const buyer = conversation?.participants.find((p) => p.companyId && p.companyId !== m.companyId);
  const product = await db.fuelProduct.findFirst({ where: { id: String(formData.get("fuelId")), companyId: m.companyId } });
  if (!buyer?.companyId || !product) return fail(ka.fuel.cannotInvoice, formData);
  const liters = number(formData.get("liters"));
  if (!/^\d{1,7}(\.\d{1,3})?$/.test(liters) || Number(liters) <= 0) return fail(ka.validation.formErrors, formData, { liters: ka.validation.positive });

  const request = await db.fuelRequest.create({
    data: { sellerCompanyId: m.companyId, buyerCompanyId: buyer.companyId, buyerUserId: buyer.userId, fuel: product.name, liters },
  });
  formData.set("requestId", request.id);
  const result = await invoiceFuelRequestAction(prev, formData);
  // A rejected price must not leave an order the buyer never placed.
  if (!result.ok) await db.fuelRequest.deleteMany({ where: { id: request.id, status: "NEW" } });
  return result;
}

export async function rejectFuelRequestAction(formData: FormData) {
  const { user, request } = await sellerRequest(String(formData.get("requestId")));
  const r = await db.fuelRequest.updateMany({ where: { id: request.id, status: "NEW" }, data: { status: "REJECTED" } });
  if (!r.count) return;
  await markOrderSeen(request.id);
  await notify([request.buyerUserId], { type: "NEW_RESPONSE", title: ka.fuel.rejectedNotify(request.fuel) });
  await audit({ actorId: user.id, action: "fuel.rejected", entityType: "FuelRequest", entityId: request.id });
  refresh();
}
