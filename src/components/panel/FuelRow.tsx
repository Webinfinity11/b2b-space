"use client";

import { useState } from "react";
import { deleteFuelAction, saveFuelAction, toggleFuelAction } from "@/actions/fuel";
import { ka } from "@/i18n/ka";
import { Button, buttonClass } from "@/components/ui/Button";
import { ActionForm, SubmitButton, useFormState } from "@/components/ui/Form";
import { controlClass } from "@/components/ui/styles";

export type FuelRowData = { id: string; name: string; octane: string; note: string; price: string; discount: string; isVisible: boolean };

/** Shared with the list header. Below lg there is no room for one line, so it wraps into three. */
const columns = "grid grid-cols-2 items-center gap-x-4 gap-y-2 lg:grid-cols-[minmax(0,1fr)_100px_100px_320px]";

/** One fuel = one line: price and discount are editable in place, the rest opens on demand. */
export function FuelRow({ fuel }: { fuel: FuelRowData }) {
  const [open, setOpen] = useState(false);
  const [v, setV] = useState(fuel);
  const field = (key: "name" | "octane" | "note" | "price" | "discount", label: string, extra = "") => (
    <input
      name={key}
      aria-label={label}
      placeholder={label}
      inputMode={key === "price" || key === "discount" ? "decimal" : undefined}
      value={v[key]}
      onChange={(e) => setV({ ...v, [key]: e.target.value })}
      className={`${controlClass} h-9 ${extra}`}
    />
  );

  return (
    <ActionForm action={saveFuelAction} className="px-4 py-3" toast>
      <input type="hidden" name="fuelId" value={fuel.id} />
      <input type="hidden" name="visible" value={fuel.isVisible ? "0" : "1"} />
      <div className={columns}>
        <div className="flex min-w-0 items-center gap-2 max-lg:col-span-2">
          <span aria-hidden="true" className={`size-2 shrink-0 rounded-full ${fuel.isVisible ? "bg-success" : "bg-line-strong"}`} />
          <span className={`truncate text-sm font-bold ${fuel.isVisible ? "text-ink" : "text-muted"}`}>{fuel.name}</span>
          {fuel.octane && <span className="text-xs text-muted">{fuel.octane}</span>}
          {!fuel.isVisible && <span className="rounded-full bg-chip px-2 py-0.5 text-[11px] font-semibold text-muted">{ka.fuel.hidden}</span>}
        </div>
        <label className="min-w-0">
          <span className="mb-1 block text-xs text-muted lg:hidden">{ka.fuel.standardPrice}</span>
          {field("price", ka.fuel.standardPrice, "w-full")}
        </label>
        <label className="min-w-0">
          <span className="mb-1 block text-xs text-muted lg:hidden">{ka.fuel.discountShort}</span>
          {field("discount", ka.fuel.discountPerLiter, "w-full")}
        </label>
        <div className="flex flex-wrap items-center justify-end gap-2 whitespace-nowrap max-lg:col-span-2">
          <Button type="button" size="sm" variant="secondary" onClick={() => setOpen(!open)} aria-expanded={open}>
            {open ? ka.fuel.close : ka.fuel.more}
          </Button>
          <button type="submit" formAction={toggleFuelAction} className={buttonClass("secondary", "sm", "min-w-[100px]")}>
            {fuel.isVisible ? ka.fuel.hide : ka.fuel.show}
          </button>
          <SubmitButton size="sm">{ka.fuel.save}</SubmitButton>
        </div>
      </div>
      <div className={open ? "mt-3 grid gap-2 rounded-[10px] bg-canvas p-3 sm:grid-cols-[minmax(0,1fr)_90px_minmax(0,1.5fr)_auto]" : "hidden"}>
        {field("name", ka.fuel.name)}
        {field("octane", ka.fuel.octaneLabel)}
        {field("note", ka.fuel.note)}
        <button type="submit" formAction={deleteFuelAction} className="px-2 text-sm text-muted hover:text-danger">{ka.fuel.remove}</button>
      </div>
      <Errors />
    </ActionForm>
  );
}

function Errors() {
  const errors = Object.values(useFormState().errors ?? {});
  return errors.length ? <p className="mt-2 text-xs text-danger">{errors.join(" ")}</p> : null;
}
