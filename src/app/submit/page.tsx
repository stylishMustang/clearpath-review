"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { FlaskConical } from "lucide-react";
import { toast } from "sonner";
import { CopyEditor, type CopyValue } from "@/components/CopyEditor";
import { PageHeader } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type Channel, type Product } from "@/lib/types";

const EXAMPLE: CopyValue = {
  headline: "Lowest rates, guaranteed approval!",
  body: "Get up to $50,000 with payments as low as $199/month. Won't hurt your credit. Act now!",
  disclosures: "",
  landingUrl: "https://www.clearpath.example/personal-loans",
  libraryIds: [],
};

const FIELD_SELECT = "h-10! w-full rounded-xl bg-fill font-normal";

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
        <Button type="button" variant="secondary" onClick={() => { setCopy(EXAMPLE); if (!title) setTitle("Example: personal loan promo"); }}>
          <FlaskConical /> Load a risky example
        </Button>
      </PageHeader>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!ready) return;
          const id = submit({ title, product, channel, affiliate: channel === "affiliate" ? affiliate : undefined, launchDate, ...copy });
          toast.success(`Submitted ${id} for review`);
          router.push(`/review/${id}`);
        }}
      >
        <Card className="mb-4">
          <CardContent className="grid gap-4 md:grid-cols-4">
            <div className="space-y-1.5 md:col-span-2">
              <Label htmlFor="title">Asset name</Label>
              <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. February balance-transfer email" required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="product">Product</Label>
              <Select value={product} onValueChange={(v) => setProduct(v as Product)}>
                <SelectTrigger id="product" className={FIELD_SELECT}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(PRODUCT_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="channel">Channel</Label>
              <Select value={channel} onValueChange={(v) => setChannel(v as Channel)}>
                <SelectTrigger id="channel" className={FIELD_SELECT}><SelectValue /></SelectTrigger>
                <SelectContent>
                  {Object.entries(CHANNEL_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            {channel === "affiliate" && (
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="affiliate">Affiliate partner</Label>
                <Input id="affiliate" value={affiliate} onChange={(e) => setAffiliate(e.target.value)} placeholder="Partner name" />
              </div>
            )}
            <div className="space-y-1.5">
              <Label htmlFor="launch">Target launch date</Label>
              <Input id="launch" type="date" value={launchDate} onChange={(e) => setLaunchDate(e.target.value)} />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent>
            <CopyEditor value={copy} onChange={setCopy} product={product} channel={channel} />
          </CardContent>
        </Card>

        <div className="mt-5 flex flex-wrap items-center justify-end gap-3">
          <span className="text-[13px] text-muted-foreground">You can submit with open flags; the reviewer sees them too.</span>
          <Button size="lg" disabled={!ready}>Submit for review</Button>
        </div>
      </form>
    </div>
  );
}
