"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { invoiceFuelRequestAction, rejectFuelRequestAction } from "@/actions/fuel";
import { ka } from "@/i18n/ka";
import type { FormState } from "@/lib/forms";
import { Button, ButtonLink } from "@/components/ui/Button";
import { ActionForm, Field, SubmitButton } from "@/components/ui/Form";
import { controlClass } from "@/components/ui/styles";
import { fuelOrderColumns } from "./fuel-columns";

type Props = {
  requestId: string;
  company: string;
  date: string;
  fuel: string;
  liters: number;
  comment: string | null;
  defaultPrice: string;
  defaultDiscount: string;
  chatHref: string;
};

/**
 * One order = one line with the ready-calculated total and a send button.
 * The price and discount open underneath only when the seller wants to change them.
 */
export function FuelOrderRow({ requestId, company, date, fuel, liters, comment, defaultPrice, defaultDiscount, chatHref }: Props) {
  const [price, setPrice] = useState(defaultPrice);
  const [off, setOff] = useState(defaultDiscount);
  const unit = Number(price.replace(",", ".")) || 0;
  const perLiter = Number(off.replace(",", ".")) || 0;
  const ready = unit > perLiter;
  // Without a price there is nothing to send yet, so the fields start open.
  const [open, setOpen] = useState(!defaultPrice);
  const money = (n: number) => (ready ? `${n.toFixed(2)} ₾` : "0.00 ₾");
  const input = `${controlClass} h-9`;
  const router = useRouter();
  // The row leaves the list once invoiced, so the confirmation is shown by the page.
  async function send(state: FormState, formData: FormData) {
    const result = await invoiceFuelRequestAction(state, formData);
    if (result.ok) router.replace(`/company/fuel?sent=${requestId}`);
    return result;
  }

  return (
    <ActionForm action={send} className="px-4 py-3">
      <input type="hidden" name="requestId" value={requestId} />
      <div className={fuelOrderColumns}>
        <div className="min-w-0">
          <div className="truncate text-sm font-bold text-ink">{company}</div>
          <div className="truncate text-xs text-muted" title={comment ?? undefined}>
            {date}
            {comment ? ` · ${comment}` : ""}
          </div>
        </div>
        <div className="text-sm text-ink max-md:order-3">
          {fuel} <span className="text-muted">· {liters} {ka.fuel.unit}</span>
        </div>
        <div className="text-right text-base font-extrabold tabular-nums text-ink">{money(liters * (unit - perLiter))}</div>
        <div className="flex items-center justify-end gap-2 max-md:order-4 max-md:col-span-2 max-md:grid max-md:grid-cols-2">
          <ButtonLink href={chatHref} size="sm" variant="secondary">{ka.fuel.chat}</ButtonLink>
          <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? ka.fuel.close : ka.fuel.more}
          </Button>
          {ready ? (
            <SubmitButton size="sm" className="max-md:col-span-2">{ka.fuel.invoice}</SubmitButton>
          ) : (
            <Button type="button" size="sm" className="max-md:col-span-2" onClick={() => setOpen(true)}>{ka.fuel.setPrice}</Button>
          )}
        </div>
      </div>

      {/* Stays in the form while closed, so the one-click send posts the same values. */}
      <div className={open ? "mt-3 rounded-[10px] bg-canvas p-3" : "hidden"}>
        {comment && <p className="mb-3 text-sm text-secondary">{comment}</p>}
        <div className="flex flex-wrap items-end gap-3">
          <Field label={ka.fuel.price} name="unitPrice" className="w-full sm:w-52">
            <input name="unitPrice" inputMode="decimal" placeholder="3.85" value={price} onChange={(e) => setPrice(e.target.value)} className={input} />
          </Field>
          <Field label={ka.fuel.discountPerLiter} name="discount" className="w-full sm:w-52">
            <input name="discount" inputMode="decimal" value={off} onChange={(e) => setOff(e.target.value)} className={input} />
          </Field>
          <p className="pb-2 text-sm tabular-nums text-secondary">
            {ka.fuel.sum} {money(liters * unit)} − {ka.fuel.discount} {money(liters * perLiter)}
          </p>
          <div className="ml-auto flex items-center gap-4 pb-1">
            <button type="submit" formAction={rejectFuelRequestAction} className="text-sm text-muted hover:text-danger">{ka.fuel.reject}</button>
          </div>
        </div>
      </div>
    </ActionForm>
  );
}
