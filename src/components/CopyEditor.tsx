"use client";

/**
 * The copy form used by New submission and by "Edit copy" on the review page.
 * Runs the pre-screen on every change and shows the findings beside the
 * fields, with one-click fixes and inserts from the approved library.
 */

import { Check, CircleCheck, Plus, Wand2 } from "lucide-react";
import { disclosureStates, FlagCard, Pill, TierBadge } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { applyFix, riskTier, screen, SLA_HOURS } from "@/lib/rules";
import { useStore } from "@/lib/store";
import type { Channel, Flag, LibraryItem, Product } from "@/lib/types";

export interface CopyValue {
  headline: string;
  body: string;
  disclosures: string;
  landingUrl: string;
  libraryIds: string[];
}

/** Copy fields and disclosure checklist on the left, live pre-screen with one-click fixes on the right. */
export function CopyEditor({
  value,
  onChange,
  product,
  channel,
}: {
  value: CopyValue;
  onChange: (v: CopyValue) => void;
  product: Product;
  channel: Channel;
}) {
  const { library } = useStore();
  const flags = screen({ ...value, product, channel });
  const tier = riskTier(flags, product, channel);
  const checklist = disclosureStates(library, product, channel, value.disclosures, flags);
  const set = (patch: Partial<CopyValue>) => onChange({ ...value, ...patch });
  const hasText = (value.headline + value.body).trim().length > 0;

  const insert = (l: LibraryItem) => set({ disclosures: `${value.disclosures} ${l.text}`.trim(), libraryIds: [...value.libraryIds, l.id] });
  const remove = (l: LibraryItem) =>
    set({ disclosures: value.disclosures.replace(l.text, "").replace(/\s{2,}/g, " ").trim(), libraryIds: value.libraryIds.filter((x) => x !== l.id) });
  const rewrite = (f: Flag) =>
    f.match && f.fix && set({ headline: applyFix(value.headline, f.match, f.fix.replace), body: applyFix(value.body, f.match, f.fix.replace) });
  /** Library entries that would resolve this flag and are valid for this product and channel. */
  const fixesFor = (f: Flag) => checklist.filter((c) => c.state !== "present" && f.libraryIds?.includes(c.item.id)).map((c) => c.item);

  return (
    <div className="@container">
    <div className="grid gap-6 @3xl:grid-cols-5">
      <div className="space-y-4 @3xl:col-span-3">
        <div className="space-y-1.5">
          <Label htmlFor="headline">Headline / subject line</Label>
          <Input id="headline" value={value.headline} onChange={(e) => set({ headline: e.target.value })} placeholder="e.g. One payment. One fixed rate." />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="body">Body copy / script</Label>
          <Textarea id="body" className="min-h-32" value={value.body} onChange={(e) => set({ body: e.target.value })} placeholder="Paste the customer-facing copy exactly as it will run." />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="disclosures">Disclosures / footer</Label>
          <Textarea id="disclosures" className="min-h-24" value={value.disclosures} onChange={(e) => set({ disclosures: e.target.value })} placeholder="Insert approved disclosures from the checklist below, or paste your own." />
        </div>
        {checklist.length > 0 && (
          <div>
            <div className="mb-1.5 text-sm font-medium">Approved disclosures for this product and channel</div>
            <ul className="divide-y divide-border rounded-2xl border border-border px-3.5">
              {checklist.map(({ item, state }) => (
                <li key={item.id} className="flex items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium" title={item.text}>{item.label}</span>
                    <span className="block font-mono text-[11px] text-muted-foreground">{item.id}</span>
                  </span>
                  <Pill tone={state === "present" ? "green" : state === "missing" ? "red" : "gray"}>
                    {state === "present" ? "Present" : state === "missing" ? "Missing" : "Optional"}
                  </Pill>
                  {state === "present" ? (
                    <Button type="button" variant="outline" size="xs" onClick={() => remove(item)}>Remove</Button>
                  ) : (
                    <Button type="button" variant={state === "missing" ? "default" : "secondary"} size="xs" onClick={() => insert(item)}><Plus />Insert</Button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="space-y-1.5">
          <Label htmlFor="url">Landing page URL</Label>
          <Input id="url" value={value.landingUrl} onChange={(e) => set({ landingUrl: e.target.value })} placeholder="https://" />
        </div>
      </div>

      <div className="@3xl:col-span-2">
        <div className="sticky top-20 rounded-2xl border border-border bg-background p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-lg font-medium">Live pre-screen</h3>
            {hasText && <TierBadge tier={tier} />}
          </div>
          {!hasText ? (
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Start typing. Copy is checked against {`ClearPath's`} rule set as you write, so you can fix issues before a reviewer sees them.</p>
          ) : (
            <>
              <p className="mt-1 text-[13px] text-muted-foreground">
                {flags.length === 0 ? "" : `${flags.length} issue${flags.length > 1 ? "s" : ""} to fix. `}
                Expected review SLA: {SLA_HOURS[tier]}h{tier === "High" ? " (routes to counsel)" : ""}.
              </p>
              {flags.length === 0 && (
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-chip-green p-3.5 text-sm font-medium text-ink-green">
                  <CircleCheck className="size-5 shrink-0" /> No issues found{tier === "Low" ? ". Eligible for fast-track approval." : "."}
                </div>
              )}
              <div className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto [&>div]:bg-card">
                {flags.map((f) => {
                  const libs = fixesFor(f);
                  return (
                    <FlagCard
                      key={f.ruleId}
                      flag={f}
                      actions={
                        (f.fix || libs.length > 0) && (
                          <>
                            {f.fix && <Button type="button" variant="secondary" size="xs" onClick={() => rewrite(f)}><Wand2 />{f.fix.label}</Button>}
                            {libs.map((l) => (
                              <Button key={l.id} type="button" variant="secondary" size="xs" className="h-auto min-h-7 py-1 text-left whitespace-normal" onClick={() => insert(l)}>
                                <Check />Insert “{l.label}”
                              </Button>
                            ))}
                          </>
                        )
                      }
                    />
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
