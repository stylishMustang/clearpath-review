"use client";

import { FlagCard, TierBadge } from "@/components/ui";
import { riskTier, screen, SLA_HOURS } from "@/lib/rules";
import { useStore } from "@/lib/store";
import type { Channel, Product } from "@/lib/types";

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
    <div className="grid gap-4 lg:grid-cols-5">
      <div className="space-y-4 lg:col-span-3">
        <div>
          <label className="label" htmlFor="headline">Headline / subject line</label>
          <input id="headline" className="input" value={value.headline} onChange={(e) => set({ headline: e.target.value })} placeholder="e.g. One payment. One fixed rate." />
        </div>
        <div>
          <label className="label" htmlFor="body">Body copy / script</label>
          <textarea id="body" className="input min-h-32" value={value.body} onChange={(e) => set({ body: e.target.value })} placeholder="Paste the customer-facing copy exactly as it will run." />
        </div>
        <div>
          <label className="label" htmlFor="disclosures">Disclosures / footer</label>
          <textarea id="disclosures" className="input min-h-24" value={value.disclosures} onChange={(e) => set({ disclosures: e.target.value })} placeholder="Add pre-approved disclosures from the library below, or paste your own." />
          <div className="mt-2 flex flex-wrap gap-1.5">
            {items.map((l) => {
              const on = value.disclosures.includes(l.text);
              return (
                <button
                  key={l.id}
                  type="button"
                  title={l.text}
                  onClick={() =>
                    on
                      ? set({ disclosures: value.disclosures.replace(l.text, "").replace(/\s{2,}/g, " ").trim(), libraryIds: value.libraryIds.filter((x) => x !== l.id) })
                      : set({ disclosures: `${value.disclosures} ${l.text}`.trim(), libraryIds: [...value.libraryIds, l.id] })
                  }
                  className={`rounded-full border px-2.5 py-1 text-xs ${on ? "border-teal-600 bg-teal-50 font-medium text-teal-800" : "border-slate-300 bg-white text-slate-700 hover:bg-slate-50"}`}
                >
                  {on ? "✓ " : "+ "}{l.label}
                </button>
              );
            })}
          </div>
        </div>
        <div>
          <label className="label" htmlFor="url">Landing page URL</label>
          <input id="url" className="input" value={value.landingUrl} onChange={(e) => set({ landingUrl: e.target.value })} placeholder="https://" />
        </div>
      </div>

      <div className="lg:col-span-2">
        <div className="card sticky top-20 p-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Live pre-screen</h3>
            {hasText && <TierBadge tier={tier} />}
          </div>
          {!hasText ? (
            <p className="mt-2 text-sm text-slate-500">Start typing. Copy is checked against {`ClearPath's`} rule set as you write, so you can fix issues before a reviewer sees them.</p>
          ) : (
            <>
              <p className="mt-1 text-xs text-slate-500">
                {flags.length === 0
                  ? "No issues found. Eligible for fast-track approval."
                  : `${flags.length} issue${flags.length > 1 ? "s" : ""} to fix. `}
                Expected review SLA: {SLA_HOURS[tier]}h{tier === "High" ? " (routes to counsel)" : ""}.
              </p>
              <div className="mt-3 max-h-[60vh] space-y-2 overflow-y-auto">
                {flags.map((f) => <FlagCard key={f.ruleId} flag={f} />)}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
