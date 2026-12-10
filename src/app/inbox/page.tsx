"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, CircleCheck, ClipboardPaste, Mail, ShieldAlert, Sparkles, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { CopyEditor, type CopyValue } from "@/components/CopyEditor";
import { PageHeader, Pill, UserAvatar } from "@/components/bits";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { INBOX, injectionSignal, parseEmail, type Extracted, type InboxEmail } from "@/lib/inbox";
import { userById } from "@/lib/seed";
import { useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type Channel, type Product } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Draft {
  emailId: string;
  title: string;
  product: Product;
  channel: Channel;
  affiliate: string;
  launchDate: string;
  copy: CopyValue;
  notes: string[];
  by: "rules" | "ai";
}

const FIELD_SELECT = "h-10! w-full rounded-xl bg-fill font-normal";
const ago = (h: number) => (h < 1 ? "Just now" : h < 24 ? `${Math.round(h)}h ago` : `${Math.round(h / 24)}d ago`);
const sender = (e: InboxEmail) => (e.userId ? userById(e.userId) : { id: e.from, name: e.fromName });

export default function Inbox() {
  const { submissions, submit, now } = useStore();
  const router = useRouter();
  const [pasted, setPasted] = useState<InboxEmail[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [busy, setBusy] = useState(false);
  const [aiEnabled, setAiEnabled] = useState(false);
  const [pasting, setPasting] = useState(false);
  const [paste, setPaste] = useState({ from: "", subject: "", body: "" });

  useEffect(() => {
    fetch("/api/ai-review").then((r) => r.json()).then((d) => setAiEnabled(Boolean(d.enabled))).catch(() => setAiEnabled(false));
  }, []);

  const emails = [...pasted, ...INBOX];
  const importedAs = (id: string) => submissions.find((s) => s.source?.emailId === id)?.id;
  const email = emails.find((e) => e.id === selectedId) ?? null;
  const signal = email ? injectionSignal(`${email.subject}\n${email.body}`) : null;
  const waiting = emails.filter((e) => !importedAs(e.id)).length;

  function select(id: string | null) {
    setSelectedId(id);
    setDraft(null);
    setPasting(false);
  }

  async function extract(e: InboxEmail) {
    setBusy(true);
    let x: Extracted | null = null;
    let by: Draft["by"] = "rules";
    if (aiEnabled) {
      try {
        const r = await fetch("/api/email-extract", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ fromName: e.fromName, from: e.from, subject: e.subject, body: e.body, external: Boolean(e.company), today: new Date(now).toISOString().slice(0, 10) }),
        });
        const d = await r.json();
        if (!r.ok) throw new Error(d.error ?? "AI extraction failed");
        x = d as Extracted;
        by = "ai";
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "AI extraction failed", { description: "Used the rule-based parser instead." });
      }
    }
    if (!x) x = parseEmail(e, now);
    setDraft({
      emailId: e.id,
      title: x.title,
      product: x.product,
      channel: x.channel,
      affiliate: x.affiliate,
      launchDate: /^\d{4}-\d\d-\d\d$/.test(x.launchDate) ? x.launchDate : new Date(now + 7 * 86400000).toISOString().slice(0, 10),
      copy: { headline: x.headline, body: x.body, disclosures: x.disclosures, landingUrl: x.landingUrl, libraryIds: [] },
      notes: x.notes,
      by,
    });
    setBusy(false);
  }

  function create(e: InboxEmail, d: Draft) {
    const id = submit({
      title: d.title,
      product: d.product,
      channel: d.channel,
      affiliate: d.channel === "affiliate" ? d.affiliate : undefined,
      launchDate: d.launchDate,
      ...d.copy,
      submitterId: e.userId,
      source: { emailId: e.id, fromName: e.fromName, from: e.from, subject: e.subject, extractedBy: d.by },
    });
    toast.success(`Created ${id} from email`, { description: "Pre-screened and routed to a reviewer." });
    router.push(`/review/${id}`);
  }

  function addPasted() {
    const from = paste.from.trim() || "unknown@partner.example";
    const domain = from.split("@")[1] ?? "";
    const internal = domain === "clearpath.example";
    const name = from.split("@")[0].replace(/[._]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    const company = domain.split(".")[0];
    const e: InboxEmail = {
      id: `em-p${pasted.length + 1}-${paste.body.length}`,
      fromName: name,
      from,
      company: internal ? undefined : company.charAt(0).toUpperCase() + company.slice(1),
      subject: paste.subject.trim() || "(no subject)",
      hoursAgo: 0,
      body: paste.body.trim(),
    };
    setPasted((p) => [e, ...p]);
    setPaste({ from: "", subject: "", body: "" });
    setPasting(false);
    setSelectedId(e.id);
    setDraft(null);
  }

  const set = (patch: Partial<Draft>) => setDraft((d) => (d ? { ...d, ...patch } : d));
  const showDetail = Boolean(email) || pasting;

  return (
    <div>
      <PageHeader title="Inbox" sub="Requests that still arrive by email. Import one to turn it into a screened, routed submission, with no retyping into a tracker.">
        <Button variant="secondary" onClick={() => { setSelectedId(null); setDraft(null); setPasting(true); }}>
          <ClipboardPaste /> Paste an email
        </Button>
      </PageHeader>

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(300px,380px)_1fr]">
        {/* Message list */}
        <Card className={cn("gap-0 overflow-hidden py-0", showDetail && "hidden lg:flex")}>
          <div className="flex items-center justify-between gap-3 px-5 pt-4 pb-2">
            <div className="truncate text-[13px] font-medium text-muted-foreground">compliance-review@clearpath.example</div>
            <div className="shrink-0 text-[13px] whitespace-nowrap text-muted-foreground tabular-nums">{waiting} to import</div>
          </div>
          <ul className="divide-y divide-border">
            {emails.map((e) => {
              const done = importedAs(e.id);
              const active = e.id === selectedId;
              return (
                <li key={e.id}>
                  <button
                    onClick={() => select(e.id)}
                    aria-current={active ? "true" : undefined}
                    className={cn("flex w-full cursor-pointer items-start gap-3 px-5 py-3.5 text-left transition-colors outline-none focus-visible:bg-fill", active ? "bg-primary/10" : "hover:bg-fill")}
                  >
                    <span className={cn("mt-2 size-2 shrink-0 rounded-full", done ? "bg-transparent" : "bg-ios-blue")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className={cn("truncate text-[15px]", done ? "font-medium" : "font-semibold")}>{e.fromName}</span>
                        <span className="shrink-0 text-xs text-muted-foreground">{ago(e.hoursAgo)}</span>
                      </span>
                      <span className="block truncate text-sm">{e.subject}</span>
                      <span className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-muted-foreground">{e.body.replace(/\s+/g, " ").slice(0, 140)}</span>
                      <span className="mt-1.5 flex flex-wrap gap-1.5">
                        {e.company && <Pill tone="orange">Partner · {e.company}</Pill>}
                        {done && <Pill tone="green">Imported · {done}</Pill>}
                      </span>
                    </span>
                    <ChevronRight className="mt-1 size-4 shrink-0 text-muted-foreground/60" />
                  </button>
                </li>
              );
            })}
          </ul>
        </Card>

        {/* Detail */}
        <div className={cn("min-w-0 space-y-4", !showDetail && "hidden lg:block")}>
          {showDetail && (
            <button onClick={() => select(null)} className="-ml-1.5 inline-flex cursor-pointer items-center text-[15px] text-ink-blue hover:opacity-70 lg:hidden">
              <ChevronLeft className="size-5" />Inbox
            </button>
          )}

          {pasting && (
            <Card>
              <CardHeader>
                <CardTitle>Paste an email</CardTitle>
                <CardDescription>Try it with any request. It is added to this demo inbox only, and nothing is sent anywhere.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label htmlFor="p-from">From</Label>
                    <Input id="p-from" placeholder="name@partner.example" value={paste.from} onChange={(e) => setPaste({ ...paste, from: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="p-subject">Subject</Label>
                    <Input id="p-subject" value={paste.subject} onChange={(e) => setPaste({ ...paste, subject: e.target.value })} />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="p-body">Email body</Label>
                  <Textarea id="p-body" className="min-h-48" placeholder={"Headline: …\nBody: …\nDisclosures: …\n\nor just paste the message as it was written."} value={paste.body} onChange={(e) => setPaste({ ...paste, body: e.target.value })} />
                </div>
                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setPasting(false)}>Cancel</Button>
                  <Button disabled={paste.body.trim().length < 20} onClick={addPasted}>Add to inbox</Button>
                </div>
              </CardContent>
            </Card>
          )}

          {!showDetail && (
            <Card>
              <CardContent className="flex flex-col items-center gap-2 py-16 text-center">
                <span className="flex size-12 items-center justify-center rounded-2xl bg-fill-strong text-muted-foreground"><Mail className="size-6" /></span>
                <div className="text-[17px] font-semibold">Select an email</div>
                <p className="max-w-sm text-sm text-muted-foreground">Each one becomes a submission with its fields filled in, pre-screened against the rule set and routed by risk.</p>
              </CardContent>
            </Card>
          )}

          {email && (
            <Card>
              <CardContent>
                <div className="flex items-start gap-3">
                  <UserAvatar user={sender(email)} size="lg" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[17px] leading-snug font-semibold">{email.subject}</div>
                    <div className="text-sm text-muted-foreground">
                      {email.fromName} · <span className="break-all">{email.from}</span> · {ago(email.hoursAgo)}
                    </div>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {email.company ? <Pill tone="orange">Outside partner · {email.company}</Pill> : <Pill tone="gray">ClearPath employee</Pill>}
                    </div>
                  </div>
                </div>

                {signal && (
                  <div className="mt-4 flex gap-3 rounded-2xl bg-ios-red/12 p-3.5">
                    <ShieldAlert className="mt-0.5 size-5 shrink-0 text-ink-red" />
                    <div className="text-sm leading-relaxed">
                      <div className="font-semibold text-ink-red">This email contains text addressed to an automated reviewer</div>
                      <div className="text-foreground/85">“{signal}” Email is treated as data, so this is never acted on. It will be flagged on the submission and routed to counsel.</div>
                    </div>
                  </div>
                )}

                <div className="mt-4 rounded-2xl bg-fill p-4 text-[15px] leading-relaxed break-words whitespace-pre-wrap">{email.body}</div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                  <span className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
                    {aiEnabled ? <><Sparkles className="size-4 text-ios-indigo" />Fields are extracted by Claude, then checked by you.</> : "Fields are extracted by a rule-based parser on this deployment, then checked by you."}
                  </span>
                  {importedAs(email.id) ? (
                    <Button variant="secondary" asChild><Link href={`/review/${importedAs(email.id)}`}><CircleCheck /> Open {importedAs(email.id)}</Link></Button>
                  ) : !draft ? (
                    <Button disabled={busy} onClick={() => extract(email)}>{busy ? "Extracting…" : "Import as submission"}</Button>
                  ) : null}
                </div>
              </CardContent>
            </Card>
          )}

          {email && draft && draft.emailId === email.id && !importedAs(email.id) && (
            <Card className="ring-2 ring-primary/30">
              <CardHeader>
                <CardTitle>Check the extracted submission</CardTitle>
                <CardDescription>Filled in from the email by {draft.by === "ai" ? "Claude" : "the rule-based parser"}. Correct anything that is wrong; the copy stays exactly as the sender wrote it.</CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {draft.notes.length > 0 && (
                  <div className="flex gap-3 rounded-2xl bg-ios-orange/14 p-3.5">
                    <TriangleAlert className="mt-0.5 size-5 shrink-0 text-ink-orange" />
                    <ul className="space-y-1 text-sm leading-relaxed">
                      {draft.notes.map((n, i) => <li key={i}>{n}</li>)}
                    </ul>
                  </div>
                )}
                <div className="grid gap-4 md:grid-cols-4">
                  <div className="space-y-1.5 md:col-span-2">
                    <Label htmlFor="d-title">Asset name</Label>
                    <Input id="d-title" value={draft.title} onChange={(e) => set({ title: e.target.value })} />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="d-product">Product</Label>
                    <Select value={draft.product} onValueChange={(v) => set({ product: v as Product })}>
                      <SelectTrigger id="d-product" className={FIELD_SELECT}><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(PRODUCT_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="d-channel">Channel</Label>
                    <Select value={draft.channel} onValueChange={(v) => set({ channel: v as Channel })}>
                      <SelectTrigger id="d-channel" className={FIELD_SELECT}><SelectValue /></SelectTrigger>
                      <SelectContent>{Object.entries(CHANNEL_LABEL).map(([k, v]) => <SelectItem key={k} value={k}>{v}</SelectItem>)}</SelectContent>
                    </Select>
                  </div>
                  {draft.channel === "affiliate" && (
                    <div className="space-y-1.5 md:col-span-2">
                      <Label htmlFor="d-aff">Affiliate partner</Label>
                      <Input id="d-aff" value={draft.affiliate} onChange={(e) => set({ affiliate: e.target.value })} />
                    </div>
                  )}
                  <div className="space-y-1.5">
                    <Label htmlFor="d-launch">Target launch date</Label>
                    <Input id="d-launch" type="date" value={draft.launchDate} onChange={(e) => set({ launchDate: e.target.value })} />
                  </div>
                </div>
                <CopyEditor value={draft.copy} onChange={(copy) => set({ copy })} product={draft.product} channel={draft.channel} />
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <Button variant="outline" onClick={() => setDraft(null)}>Cancel</Button>
                  <Button size="lg" disabled={!draft.title.trim() || !draft.copy.body.trim()} onClick={() => create(email, draft)}>Create submission</Button>
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
