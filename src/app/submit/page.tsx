"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { CopyEditor, type CopyValue } from "@/components/CopyEditor";
import { PageHeader } from "@/components/ui";
import { useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type Channel, type Product } from "@/lib/types";

const EXAMPLE: CopyValue = {
  headline: "Lowest rates, guaranteed approval!",
  body: "Get up to $50,000 with payments as low as $199/month. Won't hurt your credit. Act now!",
  disclosures: "",
  landingUrl: "https://www.clearpath.example/personal-loans",
  libraryIds: [],
};

export default function Submit() {
  const { submit, now } = useStore();
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [product, setProduct] = useState<Product>("personal_loan");
  const [channel, setChannel] = useState<Channel>("email");
  const [affiliate, setAffiliate] = useState("");
  const [launchDate, setLaunchDate] = useState(() => new Date(now + 7 * 86400000).toISOString().slice(0, 10));
  const [copy, setCopy] = useState<CopyValue>({ headline: "", body: "", disclosures: "", landingUrl: "", libraryIds: [] });

  const ready = title.trim() && copy.body.trim();

  return (
    <div>
      <PageHeader title="New submission" sub="One form replaces the email thread and the tracker row. The pre-screen runs as you type.">
        <button type="button" className="btn" onClick={() => { setCopy(EXAMPLE); if (!title) setTitle("Example: personal loan promo"); }}>
          Load a risky example
        </button>
      </PageHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          const id = submit({ title, product, channel, affiliate: channel === "affiliate" ? affiliate : undefined, launchDate, ...copy });
          router.push(`/review/${id}`);
        }}
      >
        <div className="card mb-4 grid gap-4 p-4 md:grid-cols-4">
          <div className="md:col-span-2">
            <label className="label" htmlFor="title">Asset name</label>
            <input id="title" className="input" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. February balance-transfer email" required />
          </div>
          <div>
            <label className="label" htmlFor="product">Product</label>
            <select id="product" className="input" value={product} onChange={(e) => setProduct(e.target.value as Product)}>
              {Object.entries(PRODUCT_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="channel">Channel</label>
            <select id="channel" className="input" value={channel} onChange={(e) => setChannel(e.target.value as Channel)}>
              {Object.entries(CHANNEL_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </div>
          {channel === "affiliate" && (
            <div className="md:col-span-2">
              <label className="label" htmlFor="affiliate">Affiliate partner</label>
              <input id="affiliate" className="input" value={affiliate} onChange={(e) => setAffiliate(e.target.value)} placeholder="Partner name" />
            </div>
          )}
          <div>
            <label className="label" htmlFor="launch">Target launch date</label>
            <input id="launch" type="date" className="input" value={launchDate} onChange={(e) => setLaunchDate(e.target.value)} />
          </div>
        </div>

        <div className="card p-4">
          <CopyEditor value={copy} onChange={setCopy} product={product} channel={channel} />
        </div>

        <div className="mt-4 flex items-center justify-end gap-3">
          <span className="text-xs text-slate-500">You can submit with open flags; the reviewer sees them too.</span>
          <button className="btn btn-primary" disabled={!ready}>Submit for review</button>
        </div>
      </form>
    </div>
  );
}
