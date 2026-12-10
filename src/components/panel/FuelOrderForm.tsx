"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFuelRequestAction } from "@/actions/fuel";
import { ka } from "@/i18n/ka";
import type { FuelOption } from "@/lib/fuel";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Card, CardBody } from "@/components/ui/Card";
import { ActionForm, Field, SubmitButton, useFormState } from "@/components/ui/Form";
import { controlClass } from "@/components/ui/styles";

const gel = (n: number) => `${n.toFixed(2)} ₾`;

/** Buyer picks a fuel card, types the litres and sees the estimate before ordering. */
export function FuelOrderForm({ fuels, chatHref }: { fuels: FuelOption[]; chatHref: string | null }) {
  // A new key gives a clean form for the next order.
  const [round, setRound] = useState(0);
  return <Order key={round} fuels={fuels} chatHref={chatHref} onAgain={() => setRound(round + 1)} />;
}

function Order({ fuels, chatHref, onAgain }: { fuels: FuelOption[]; chatHref: string | null; onAgain: () => void }) {
  const [id, setId] = useState(fuels[0]?.id);
  const [liters, setLiters] = useState("100");
  const [comment, setComment] = useState("");
  const fuel = fuels.find((f) => f.id === id) ?? fuels[0];
  const n = Number(liters.replace(",", ".")) || 0;
  const saving = n * fuel.discount;

  return (
    <ActionForm action={createFuelRequestAction} showSuccess={false}>
      <UntilSent
        sent={
          <Sent
            details={`${fuel.name} · ${n} ${ka.fuel.unit}`}
            total={fuel.price === null ? null : gel(n * fuel.price - saving)}
            chatHref={chatHref}
            onAgain={onAgain}
          />
        }
      >
        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-bold text-ink">{ka.fuel.chooseFuel}</legend>
            <div className="grid grid-cols-2 gap-3 xl:grid-cols-3">
              {fuels.map((f) => (
                <label key={f.id} className="cursor-pointer">
                  <input type="radio" name="fuelId" value={f.id} checked={f.id === fuel.id} onChange={() => setId(f.id)} className="peer sr-only" />
                  <span className="flex h-full flex-col gap-1 rounded-[12px] border-2 border-line bg-surface p-3.5 hover:border-accent/50 peer-checked:border-accent peer-checked:bg-blue-soft peer-focus-visible:ring-2 peer-focus-visible:ring-accent/40">
                    <span className="text-base font-extrabold text-ink">{f.name}</span>
                    {f.octane && <span className="text-xs text-muted">{ka.fuel.octane(f.octane)}</span>}
                    {f.note && <span className="text-xs text-muted">{f.note}</span>}
                    <span className="mt-auto block pt-2">
                      {f.price === null ? (
                        <span className="block text-sm font-semibold text-secondary">{ka.fuel.priceOnRequest}</span>
                      ) : (
                        <span className="flex flex-wrap items-baseline gap-x-2">
                          <strong className="text-xl font-extrabold tabular-nums text-ink">{(f.price - f.discount).toFixed(2)}</strong>
                          {f.discount > 0 && <s className="text-sm tabular-nums text-muted">{f.price.toFixed(2)}</s>}
                          <span className="text-xs text-muted">{ka.fuel.perLiter}</span>
                        </span>
                      )}
                      {f.discount > 0 && <span className="mt-1 inline-block rounded-full bg-success/10 px-2 py-0.5 text-[11px] font-bold text-success">{ka.fuel.off(f.discount.toFixed(2))}</span>}
                    </span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <Card className="lg:sticky lg:top-20">
            <CardBody className="space-y-3">
              <Field label={ka.fuel.howMuch} name="liters">
                <input id="liters" name="liters" inputMode="decimal" value={liters} onChange={(e) => setLiters(e.target.value)} className={`${controlClass} h-11 text-base`} />
              </Field>
              <div className="flex gap-2">
                {[50, 100, 500, 1000].map((q) => (
                  <button key={q} type="button" onClick={() => setLiters(String(q))} className={`h-8 flex-1 rounded-full border text-xs font-semibold ${n === q ? "border-accent bg-accent text-white" : "border-line text-ink hover:border-accent/50"}`}>
                    {q} {ka.fuel.unit}
                  </button>
                ))}
              </div>
              <Field label={ka.fuel.comment} name="comment" optional>
                <textarea id="comment" name="comment" rows={2} maxLength={500} value={comment} onChange={(e) => setComment(e.target.value)} placeholder={ka.fuel.commentPlaceholder} className={`${controlClass} py-2`} />
              </Field>
              <dl className="space-y-1 rounded-[10px] bg-canvas px-3 py-2 text-sm">
                {fuel.price !== null && (
                  <div className="flex justify-between gap-3"><dt className="text-muted">{ka.fuel.sum}</dt><dd className="tabular-nums">{gel(n * fuel.price)}</dd></div>
                )}
                <div className="flex justify-between gap-3 text-success"><dt>{ka.fuel.yourDiscount}</dt><dd className="font-semibold tabular-nums">{gel(saving)}</dd></div>
                {fuel.price !== null && (
                  <div className="flex justify-between gap-3 border-t border-line pt-1 text-base font-bold"><dt>{ka.fuel.estimate}</dt><dd className="tabular-nums">{gel(n * fuel.price - saving)}</dd></div>
                )}
              </dl>
              <SubmitButton className="w-full" size="lg">{ka.fuel.submit}</SubmitButton>
            </CardBody>
          </Card>
        </div>
      </UntilSent>
    </ActionForm>
  );
}

/** Swaps the form for the confirmation once the order is accepted. */
function UntilSent({ sent, children }: { sent: ReactNode; children: ReactNode }) {
  return useFormState().ok ? sent : children;
}

function Sent({ details, total, chatHref, onAgain }: { details: string; total: string | null; chatHref: string | null; onAgain: () => void }) {
  const ref = useRef<HTMLDivElement>(null);
  // The send button sits low on the page, so bring the confirmation into view.
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div ref={ref} role="status">
      <Card>
        <CardBody className="flex flex-col items-center gap-3 py-8 text-center">
          <span aria-hidden="true" className="flex size-14 items-center justify-center rounded-full bg-success/10 text-3xl font-bold text-success">✓</span>
          <h2 className="text-xl font-bold text-ink">{ka.fuel.sentTitle}</h2>
          <p className="text-sm text-muted">{ka.fuel.sentText}</p>
          <div className="mt-1 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-[10px] bg-canvas px-5 py-3 text-sm">
            <strong className="text-ink">{details}</strong>
            {total && <span className="text-muted">{ka.fuel.estimate}: <strong className="tabular-nums text-ink">{total}</strong></span>}
          </div>
          <div className="mt-2 flex flex-wrap justify-center gap-2">
            {chatHref && (
              <ButtonLink href={chatHref} variant="secondary">{ka.fuel.writeSeller}</ButtonLink>
            )}
            <Button type="button" onClick={onAgain}>{ka.fuel.newOrder}</Button>
          </div>
        </CardBody>
      </Card>
    </div>
  );
}
