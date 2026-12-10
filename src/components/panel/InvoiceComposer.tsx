"use client";

import { useEffect, useRef, useState } from "react";
import { ka } from "@/i18n/ka";
import { sendInvoiceAction } from "@/actions/deals";
import { Button } from "@/components/ui/Button";
import { ActionForm, Field, SubmitButton, Textarea, useFormState } from "@/components/ui/Form";
import { controlClass } from "@/components/ui/styles";
import { Icon } from "@/components/ui/Icon";
import type { FormState } from "@/lib/forms";
import { formatAmount } from "@/lib/money";

type Row = { name: string; quantity: string; unitPrice: string; unit?: string; description?: string };
type Defaults = { name: string; currency: string; price: string; bankName?: string; iban?: string };
const i18n = ka.invoice;
const num = (s: string) => Number(String(s).replace(",", ".")) || 0;
const fmt = (n: number, cur: string) => formatAmount(n, cur);

/** Inline "create invoice" for the seller, right in the chat. Sends in one click and stays in the chat. */
export function InvoiceComposer({
  conversationId,
  currencies,
  defaults,
  label = i18n.composerButton,
  secondary = false,
}: {
  conversationId: string;
  currencies: string[];
  defaults: Defaults;
  label?: string;
  /** Second choice next to the fuel invoice: quieter button, and #invoice belongs to the fuel one. */
  secondary?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const anchor = secondary ? undefined : "invoice";
  // Once sent the form folds away; the invoice itself appears in the chat.
  async function send(state: FormState, formData: FormData) {
    const result = await sendInvoiceAction(state, formData);
    if (result.ok) {
      if (window.location.hash === "#invoice") history.replaceState(null, "", window.location.pathname);
      setOpen(false);
    }
    return result;
  }
  // Buttons elsewhere on the page link to #invoice to open this form.
  useEffect(() => {
    if (secondary) return;
    const check = () => {
      if (window.location.hash === "#invoice") {
        setOpen(true);
        requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "center" }));
      }
    };
    check();
    window.addEventListener("hashchange", check);
    return () => window.removeEventListener("hashchange", check);
  }, [secondary]);
  if (!open) {
    return (
      <div id={anchor} ref={ref}>
        <Button type="button" variant={secondary ? "secondary" : "primary"} size={secondary ? "sm" : "md"} onClick={() => setOpen(true)}>
          <Icon name="invoice" size={16} /> {label}
        </Button>
      </div>
    );
  }
  return (
    <div id={anchor} ref={ref} className="w-full rounded-lg border border-accent/60 bg-accent/5 p-3">
      <ActionForm action={send} className="space-y-3">
        <input type="hidden" name="conversationId" value={conversationId} />
        <input type="hidden" name="stay" value="1" />
        <Body currencies={currencies} defaults={defaults} onClose={() => setOpen(false)} />
      </ActionForm>
    </div>
  );
}

/** Prefill for an invoice correction (all fields of the original). */
export type InvoiceInitial = {
  rows: Row[];
  currency: string;
  taxRatePercent: string;
  deliveryCost: string;
  discountAmount: string;
  deliveryTerms?: string;
  dueDate: string;
  paymentTerms: string;
  notes: string;
  bankName: string;
  iban: string;
};

/** Full-page form that issues a corrected invoice replacing `correctsInvoiceId`. */
export function InvoiceCorrectionForm({ conversationId, correctsInvoiceId, currencies, initial }: { conversationId: string; correctsInvoiceId: string; currencies: string[]; initial: InvoiceInitial }) {
  return (
    <ActionForm action={sendInvoiceAction} className="space-y-3">
      <input type="hidden" name="conversationId" value={conversationId} />
      <input type="hidden" name="correctsInvoiceId" value={correctsInvoiceId} />
      <Field label={i18n.correctionReason} name="correctionReason">
        <Textarea name="correctionReason" rows={2} maxLength={1000} />
      </Field>
      <Body currencies={currencies} defaults={{ name: "", currency: initial.currency, price: "", bankName: initial.bankName, iban: initial.iban }} initial={initial} submitLabel={i18n.correctionSubmit} />
    </ActionForm>
  );
}

function Body({ currencies, defaults, onClose, initial, submitLabel }: { currencies: string[]; defaults: Defaults; onClose?: () => void; initial?: InvoiceInitial; submitLabel?: string }) {
  const state = useFormState();
  const [rows, setRows] = useState<Row[]>(initial?.rows ?? [{ name: defaults.name, quantity: "1", unitPrice: defaults.price }]);
  const [currency, setCurrency] = useState(initial?.currency ?? defaults.currency);
  const [tax, setTax] = useState(initial?.taxRatePercent ?? "");
  const [delivery, setDelivery] = useState(initial?.deliveryCost ?? "");
  const [discount, setDiscount] = useState(initial?.discountAmount ?? "");
  // After a successful send, start from a clean row for the next invoice.
  const [lastOk, setLastOk] = useState(state);
  if (state !== lastOk) {
    setLastOk(state);
    if (state.ok) {
      setRows([{ name: "", quantity: "1", unitPrice: "" }]);
      setTax("");
      setDelivery("");
      setDiscount("");
    }
  }
  // Same math as the server (computeTotals): tax applies after discount, delivery is added on top.
  const round = (n: number) => Math.round(n * 100) / 100;
  const subtotal = rows.reduce((s, r) => s + round(num(r.quantity) * num(r.unitPrice)), 0);
  const taxBase = subtotal - num(discount);
  const total = round(taxBase + (tax ? round((taxBase * num(tax)) / 100) : 0) + num(delivery));
  const set = (i: number, k: keyof Row, v: string) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: v } : r)));
  const cell = `${controlClass} h-9`;
  const err = Object.entries(state.errors ?? {}).filter(([k]) => k.startsWith("items"));

  return (
    <>
      <div className="flex items-center justify-between">
        <span className="text-sm font-semibold">{initial ? i18n.correctionItems : i18n.composerTitle}</span>
        {onClose && <button
          type="button"
          onClick={() => {
            if (window.location.hash === "#invoice") history.replaceState(null, "", window.location.pathname);
            onClose();
          }}
          className="text-xs text-muted hover:text-ink"
        >{i18n.composerClose} ✕</button>}
      </div>
      {rows.map((r, i) => (
        <div key={i} className="flex items-start gap-2">
        <div className="grid min-w-0 flex-1 grid-cols-12 gap-2">
          <input name="itemName" value={r.name} onChange={(e) => set(i, "name", e.target.value)} placeholder={i18n.composerItemPlaceholder} aria-label={i18n.composerItem} className={`${cell} col-span-12 sm:col-span-6`} />
          <input name="itemQuantity" value={r.quantity} onChange={(e) => set(i, "quantity", e.target.value)} inputMode="decimal" placeholder={i18n.composerQty} aria-label={i18n.composerQty} className={`${cell} col-span-4 sm:col-span-2`} />
          <input name="itemUnitPrice" value={r.unitPrice} onChange={(e) => set(i, "unitPrice", e.target.value)} inputMode="decimal" placeholder={i18n.composerPrice} aria-label={i18n.composerPrice} className={`${cell} col-span-8 sm:col-span-4`} />
          <input type="hidden" name="itemUnit" value={r.unit ?? ""} />
          <input type="hidden" name="itemDescription" value={r.description ?? ""} />
        </div>
          {rows.length > 1 && (
            <button type="button" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))} aria-label={i18n.composerRemoveLine} title={i18n.composerRemoveLine} className="grid size-9 shrink-0 place-items-center rounded-lg border border-line bg-surface text-muted hover:border-danger hover:text-danger">
              ✕
            </button>
          )}
        </div>
      ))}
      {err.length > 0 && <p className="text-xs text-danger">{err[0][1]}</p>}
      <button type="button" onClick={() => setRows((rs) => [...rs, { name: "", quantity: "1", unitPrice: "" }])} className="text-xs font-medium text-accent-strong hover:underline">
        {i18n.composerAddLine}
      </button>

      <div className="grid gap-2 sm:grid-cols-2">
        <input name="bankName" defaultValue={defaults.bankName} maxLength={100} placeholder={ka.companyForm.bankName} aria-label={ka.companyForm.bankName} className={cell} />
        <input name="iban" defaultValue={defaults.iban} maxLength={60} placeholder={ka.companyForm.iban} aria-label={ka.companyForm.iban} className={cell} />
      </div>

      <label className="block text-xs text-muted">
        {i18n.composerDocument}
        <input name="document" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" className={`${cell} mt-1 w-full pt-1.5 text-xs`} />
        {state.errors?.document && <span className="mt-1 block text-danger">{state.errors.document}</span>}
      </label>

      <details className="rounded-lg bg-surface p-2 text-sm" open={Boolean(initial) || Boolean(tax || delivery || discount)}>
        <summary className="cursor-pointer text-xs text-muted">{i18n.composerMore}</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          <input name="taxRatePercent" inputMode="decimal" value={tax} onChange={(e) => setTax(e.target.value)} placeholder={ka.terms.taxRate} aria-label={ka.terms.taxRate} className={cell} />
          <input name="deliveryCost" inputMode="decimal" value={delivery} onChange={(e) => setDelivery(e.target.value)} placeholder={ka.terms.deliveryCost} aria-label={ka.terms.deliveryCost} className={cell} />
          <input name="discountAmount" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} placeholder={ka.terms.discount} aria-label={ka.terms.discount} className={cell} />
          <input name="deliveryTerms" defaultValue={initial?.deliveryTerms} placeholder={ka.terms.deliveryTerms} aria-label={ka.terms.deliveryTerms} className={cell} />
          <label className="text-xs text-muted sm:col-span-1">
            {i18n.dueDate}
            <input name="dueDate" type="date" defaultValue={initial?.dueDate} className={`${cell} mt-1`} />
          </label>
          <input name="paymentTerms" defaultValue={initial?.paymentTerms} placeholder={ka.terms.paymentTerms} aria-label={ka.terms.paymentTerms} className={`${cell} self-end`} />
          <input name="notes" defaultValue={initial?.notes} placeholder={ka.terms.notes} aria-label={ka.terms.notes} className={`${cell} sm:col-span-2`} />
        </div>
      </details>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <select name="currency" value={currency} onChange={(e) => setCurrency(e.target.value)} className={`${controlClass} h-9 w-auto`} aria-label={ka.terms.currency}>
            {currencies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
          <span className="text-sm font-semibold tabular-nums text-accent-strong">{fmt(total, currency)}</span>
        </div>
        <SubmitButton>{submitLabel ?? i18n.composerSend}</SubmitButton>
      </div>
    </>
  );
}
