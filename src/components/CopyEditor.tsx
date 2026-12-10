"use client";

import { Check, CircleCheck, Plus } from "lucide-react";
import { FlagCard, TierBadge } from "@/components/bits";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { riskTier, screen, SLA_HOURS } from "@/lib/rules";
import { useStore } from "@/lib/store";
import type { Channel, Product } from "@/lib/types";
import { cn } from "@/lib/utils";

export interface CopyValue {
  headline: string;
  body: string;
  disclosures: string;
  landingUrl: string;
  libraryIds: string[];
}

/** Copy fields + approved-library picker on the left, live pre-screen on the right. */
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
  const items = library.filter((l) => l.products.includes(product) && (!l.channels || l.channels.includes(channel)));
  const set = (patch: Partial<CopyValue>) => onChange({ ...value, ...patch });
  const hasText = (value.headline + value.body).trim().length > 0;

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
          <Textarea id="disclosures" className="min-h-24" value={value.disclosures} onChange={(e) => set({ disclosures: e.target.value })} placeholder="Add pre-approved disclosures from the library below, or paste your own." />
          <div className="flex flex-wrap gap-1.5 pt-1">
            {items.map((l) => {
              const on = value.disclosures.includes(l.text);
              return (
                <button
                  key={l.id}
                  type="button"
                  title={l.text}
                  aria-pressed={on}
                  onClick={() =>
                    on
                      ? set({ disclosures: value.disclosures.replace(l.text, "").replace(/\s{2,}/g, " ").trim(), libraryIds: value.libraryIds.filter((x) => x !== l.id) })
                      : set({ disclosures: `${value.disclosures} ${l.text}`.trim(), libraryIds: [...value.libraryIds, l.id] })
                  }
                  className={cn(
                    "inline-flex cursor-pointer items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-medium transition-all outline-none focus-visible:ring-2 focus-visible:ring-ring active:scale-[0.97]",
                    on ? "bg-primary text-white" : "bg-primary/10 text-ink-blue hover:bg-primary/16",
                  )}
                >
                  {on ? <Check className="size-3.5" strokeWidth={3} /> : <Plus className="size-3.5" strokeWidth={2.5} />}
                  {l.label}
                </button>
              );
            })}
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="url">Landing page URL</Label>
          <Input id="url" value={value.landingUrl} onChange={(e) => set({ landingUrl: e.target.value })} placeholder="https://" />
        </div>
      </div>

      <div className="@3xl:col-span-2">
        <div className="sticky top-20 rounded-3xl bg-background p-4 lg:top-6">
          <div className="flex items-center justify-between">
            <h3 className="text-[17px] font-semibold tracking-tight">Live pre-screen</h3>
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
                <div className="mt-3 flex items-center gap-2 rounded-2xl bg-ios-green/14 p-3.5 text-sm font-medium text-ink-green">
                  <CircleCheck className="size-5" /> No issues found{tier === "Low" ? ". Eligible for fast-track approval." : "."}
                </div>
              )}
              <div className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto [&>div]:bg-card">
                {flags.map((f) => <FlagCard key={f.ruleId} flag={f} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
    </div>
  );
}
