"use client";

import { useEffect, useState } from "react";
import { invoiceFromChatAction } from "@/actions/fuel";
import { ka } from "@/i18n/ka";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { ActionForm, Field, SubmitButton } from "@/components/ui/Form";
import { controlClass } from "@/components/ui/styles";

export type ChatFuel = { id: string; name: string; price: string; discount: string };
export type ChatOrder = { id: string; fuel: string; liters: number; price: string; discount: string };

/**
 * Fuel invoice inside the chat. With an `order` it is prefilled from it; without one the seller
 * picks the fuel and litres. The total (price minus the per-litre discount) is calculated live.
 */
export function FuelChatInvoice({ conversationId, fuels, order }: { conversationId: string; fuels: ChatFuel[]; order?: ChatOrder }) {
  const [fuelId, setFuelId] = useState(fuels[0]?.id ?? "");
  const [liters, setLiters] = useState(order ? String(order.liters) : "");
  const [price, setPrice] = useState(order ? order.price : (fuels[0]?.price ?? ""));
  const [off, setOff] = useState(order ? order.discount : (fuels[0]?.discount ?? ""));
  const num = (v: string) => Number(v.replace(",", ".")) || 0;
  const n = num(liters);
  const ready = n > 0 && num(price) > num(off);
  const money = (v: number) => (ready ? `${v.toFixed(2)} ₾` : "0.00 ₾");
  const input = `${controlClass} h-9`;

  return (
    <ActionForm action={invoiceFromChatAction} className="rounded-[12px] border-2 border-accent/40 p-3">
      <input type="hidden" name="conversationId" value={conversationId} />
      {order && <input type="hidden" name="requestId" value={order.id} />}
      {order && (
        <p className="mb-2 text-sm font-bold text-ink">
          {ka.fuel.orderLabel}: {order.fuel} · {order.liters} {ka.fuel.unit}
        </p>
      )}
      <div className={`grid grid-cols-2 items-end gap-2 ${order ? "" : "md:grid-cols-4"}`}>
        {!order && (
          <>
            <Field label={ka.fuel.fuelAndLiters} name="fuelId">
              <select
                name="fuelId"
                value={fuelId}
                onChange={(e) => {
                  const f = fuels.find((x) => x.id === e.target.value);
                  setFuelId(e.target.value);
                  setPrice(f?.price ?? "");
                  setOff(f?.discount ?? "");
                }}
                className={input}
              >
                {fuels.map((f) => (
                  <option key={f.id} value={f.id}>{f.name}</option>
                ))}
              </select>
            </Field>
            <Field label={ka.fuel.litersShort} name="liters">
              <input name="liters" inputMode="decimal" placeholder="100" value={liters} onChange={(e) => setLiters(e.target.value)} className={input} />
            </Field>
          </>
        )}
        <Field label={ka.fuel.standardPrice} name="unitPrice">
          <input name="unitPrice" inputMode="decimal" placeholder="3.85" value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
        </Field>
        <Field label={ka.fuel.discountShort} name="discount">
          <input name="discount" inputMode="decimal" value={off} onChange={(e) => setOff(e.target.value)} className={input} />
        </Field>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="text-sm tabular-nums text-secondary">
          <span className="whitespace-nowrap">{ka.fuel.sum} {money(n * num(price))}</span> · <span className="whitespace-nowrap">{ka.fuel.discount} {money(n * num(off))}</span>
          <strong className="ml-2 whitespace-nowrap text-base text-ink max-sm:ml-0 max-sm:block">{ka.fuel.payable}: {money(n * (num(price) - num(off)))}</strong>
        </div>
        <SubmitButton size="sm" className="max-sm:w-full">{ka.fuel.invoice}</SubmitButton>
      </div>
    </ActionForm>
  );
}

/**
 * A fuel invoice without an order: folded to a button until asked for. The page re-keys it after
 * every sent invoice, which folds it again.
 */
export function NewFuelInvoice({ conversationId, fuels, hasOrder }: { conversationId: string; fuels: ChatFuel[]; hasOrder: boolean }) {
  const [open, setOpen] = useState(false);
  // "#invoice" buttons open it, unless a ready invoice for an order is already on screen.
  useEffect(() => {
    if (hasOrder) return;
    const check = () => {
      if (window.location.hash !== "#invoice") return;
      setOpen(true);
      history.replaceState(null, "", window.location.pathname);
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [hasOrder]);

  if (!open) {
    return (
      <Button type="button" size="sm" variant={hasOrder ? "secondary" : "primary"} onClick={() => setOpen(true)}>
        <Icon name="invoice" size={16} /> {hasOrder ? ka.fuel.chatNewInvoice : ka.fuel.chatInvoice}
      </Button>
    );
  }
  return (
    <div className="w-full space-y-1">
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{ka.fuel.chatInvoice}</span>
        <button type="button" onClick={() => setOpen(false)} className="text-xs text-muted hover:text-ink">{ka.fuel.close} ✕</button>
      </div>
      <FuelChatInvoice conversationId={conversationId} fuels={fuels} />
    </div>
  );
}
