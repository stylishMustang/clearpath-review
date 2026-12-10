"use client";

/**
 * Review page for one item, laid out like a pull request. A short header
 * carries the title, status and the Review button. Three tabs follow: Review
 * (the copy with its findings beside it), Discussion (comments and the reply
 * to the sender) and History (original email and audit trail). A sidebar
 * keeps the facts in view: reviewers, SLA, launch, product, sender, precedent.
 * Marketers see the same page with an edit-and-resubmit option when changes
 * were requested.
 */

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AtSign, BadgeCheck, Bell, ChevronDown, ChevronLeft, CircleCheck, ListPlus, Mail, Send, Sparkles, UserRoundPen } from "lucide-react";
import { toast } from "sonner";
import { CopyEditor, type CopyValue } from "@/components/CopyEditor";
import { disclosureStates, FlagCard, fmtDate, Marked, Pill, SectionLabel, SlaChip, StatusBadge, TierBadge, UserAvatar } from "@/components/bits";
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle } from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardAction, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { wordDiff } from "@/lib/rules";
import { DropdownMenu, DropdownMenuCheckboxItem, DropdownMenuContent, DropdownMenuLabel, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { USERS, userById } from "@/lib/seed";
import { dueAt, isOpen, latest, precedent, reviewersOf, tierOf, urgency, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type AIResult } from "@/lib/types";

function Diff({ a, b }: { a: string; b: string }) {
  return (
    <>
      {wordDiff(a, b).map((p, i) =>
        p.type === "same" ? (
          <span key={i}>{p.text}</span>
        ) : p.type === "add" ? (
          <ins key={i} className="rounded-[5px] bg-chip-green text-ink-green no-underline">{p.text}</ins>
        ) : (
          <del key={i} className="rounded-[5px] bg-chip-red text-ink-red">{p.text}</del>
        ),
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <SectionLabel>{label}</SectionLabel>
      <div className="rounded-2xl bg-fill p-3.5 text-[15px] leading-relaxed whitespace-pre-wrap">{children}</div>
    </div>
  );
}

export default function Review() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const { submissions, user, now, audit, library } = store;
  const s = submissions.find((x) => x.id === id);

  const [vn, setVn] = useState<number | null>(null);
  const [showDiff, setShowDiff] = useState(true);
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState("");
  const [edit, setEdit] = useState<CopyValue | null>(null);
  const [tab, setTab] = useState<"review" | "discussion" | "history">("review");

  useEffect(() => {
    fetch("/api/ai-review").then((r) => r.json()).then((d) => setAiEnabled(Boolean(d.enabled))).catch(() => setAiEnabled(false));
  }, []);

  if (!s) {
    return <Card><CardContent className="py-8 text-center text-sm text-muted-foreground">No submission {id}. <Link className="text-plum underline" href="/queue">Back to queue</Link></CardContent></Card>;
  }

  const cur = latest(s);
  const v = s.versions.find((x) => x.n === vn) ?? cur;
  const prev = s.versions.find((x) => x.n === v.n - 1);
  const diffOn = showDiff && !!prev;
  const tier = tierOf(s);
  const canReview = user.role !== "marketer";
  const isOwner = user.id === s.submitterId || user.role === "marketer";
  const match = precedent(s, submissions);
  const history = audit.filter((e) => e.submissionId === s.id);
  const prevIds = prev ? new Set(prev.flags.map((f) => f.ruleId)) : null;
  const resolved = prev ? prev.flags.filter((f) => !v.flags.some((x) => x.ruleId === f.ruleId)) : [];
  const checklist = disclosureStates(library, s.product, s.channel, v.disclosures, v.flags).filter((c) => c.state !== "optional");
  // Approval record: who, which version, and how long the approval stands.
  const approval = s.status === "approved" && s.decidedAt ? audit.find((e) => e.submissionId === s.id && e.action === "Approved") : undefined;
  const approver = userById(approval?.actorId ?? s.assigneeId);
  const decidedMs = s.decidedAt ? new Date(s.decidedAt).getTime() : 0;
  const libExpiry = library.filter((l) => cur.disclosures.includes(l.text)).map((l) => new Date(l.expires).getTime());
  const validUntil = new Date(Math.min(decidedMs + 365 * 86400000, ...libExpiry));

  async function runAI() {
    setAiBusy(true);
    setAiErr("");
    try {
      const r = await fetch("/api/ai-review", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ product: PRODUCT_LABEL[s!.product], channel: CHANNEL_LABEL[s!.channel], affiliate: s!.affiliate, headline: cur.headline, body: cur.body, disclosures: cur.disclosures, flags: cur.flags }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error ?? "AI review failed");
      store.attachAI(s!.id, d as AIResult);
    } catch (e) {
      setAiErr(e instanceof Error ? e.message : "AI review failed");
    } finally {
      setAiBusy(false);
    }
  }

  const flagText = cur.flags.map((f, i) => `${i + 1}. ${f.title}: ${f.guidance}`).join("\n");
  const reviewers = reviewersOf(s);
  const canDecide = canReview && (isOpen(s) || s.status === "changes_requested");

  const submittedBy = s.source && s.submitterId === "system" ? s.source.fromName : userById(s.submitterId)?.name;
  const urg = urgency(s, now);
  const tabs = [
    { id: "review", label: "Review", count: v.flags.length },
    { id: "discussion", label: "Discussion", count: s.comments.length },
    { id: "history", label: "History", count: history.length },
  ] as const;

  /** Jump from a finding to the phrase it is pinned to. */
  function showPin(n: number) {
    setShowDiff(false);
    setTimeout(() => {
      const el = document.querySelector<HTMLElement>(`[data-pin="${n}"]`);
      if (!el) return;
      el.scrollIntoView({ behavior: "smooth", block: "center" });
      el.classList.add("ring-2", "ring-tone-blue");
      setTimeout(() => el.classList.remove("ring-2", "ring-tone-blue"), 1600);
    }, 50);
  }

  return (
    <div>
      <div className="mb-3">
        <Link href="/queue" className="-ml-1.5 inline-flex items-center text-[15px] font-medium text-plum hover:opacity-70"><ChevronLeft className="size-5" />Review queue</Link>
      </div>

      {/* Header: what it is, where it stands, and the one action */}
      <div className="mb-5 flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
        <div className="min-w-0">
          <div className="eyebrow mb-1.5">{s.id} · {PRODUCT_LABEL[s.product]} · {CHANNEL_LABEL[s.channel]}</div>
          <h1 className="text-[26px] leading-tight font-medium">{s.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={s.status} />
            <TierBadge tier={tier} />
            <span className="ml-1 text-[13px] text-muted-foreground">from {submittedBy}</span>
          </div>
        </div>
        {canDecide && (
          <ReviewButton
            version={cur.n}
            highFlags={cur.flags.filter((f) => f.severity === "high").length}
            onSubmit={(decision, note) => {
              store.decide([s.id], decision, note || undefined);
              const sent = s.source ? `Reply sent to ${s.source.fromName}.` : undefined;
              if (decision === "approved") toast.success(`Approved ${s.id} v${cur.n}`, { description: sent });
              else if (decision === "rejected") toast.error(`Rejected ${s.id}`, { description: sent });
              else toast("Changes requested", { description: sent ?? "Sent back to marketing with your note." });
            }}
          />
        )}
      </div>

      {s.status === "approved" && s.decidedAt && (
        <details className="group mb-5 rounded-xl border border-ink-green/40 bg-chip-green/40 px-4 py-3">
          <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-4 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-medium text-ink-green"><BadgeCheck className="size-5" />Approved for use</span>
            <span>Code <span className="font-mono font-medium">{s.id}-V{cur.n}</span></span>
            <span>by <span className="font-medium">{approver?.name ?? "Unknown"}</span> on {fmtDate(s.decidedAt)}</span>
            <span>Re-review due <span className="font-medium">{validUntil.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span></span>
            <span className="ml-auto flex items-center gap-1 text-[13px] text-muted-foreground">Disclosure wording<ChevronDown className="size-4 transition-transform group-open:rotate-180" /></span>
          </summary>
          <div className="mt-3">
            <SectionLabel>Disclosure wording in force at approval</SectionLabel>
            <div className="rounded-xl bg-card p-3 text-[13px] leading-relaxed">{cur.disclosures || "None"}</div>
          </div>
        </details>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_250px]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Sections" className="mb-4 flex gap-1 border-b border-border">
            {tabs.map((t) => (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={tab === t.id}
                onClick={() => setTab(t.id)}
                className={`-mb-px flex cursor-pointer items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors ${tab === t.id ? "border-plum text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}
              >
                {t.label}
                <span className="rounded-full bg-fill-strong px-1.5 text-xs tabular-nums text-muted-foreground">{t.count}</span>
              </button>
            ))}
          </div>

          {tab === "review" && (
            <div className="grid items-start gap-4 xl:grid-cols-5">
              <div className="space-y-4 xl:col-span-3">
                <Card>
                  <CardContent>
                    <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <Tabs value={String(v.n)} onValueChange={(n) => setVn(Number(n))}>
                          <TabsList aria-label="Version">
                            {s.versions.map((x) => <TabsTrigger key={x.n} value={String(x.n)}>v{x.n}</TabsTrigger>)}
                          </TabsList>
                        </Tabs>
                        <span className="text-[13px] text-muted-foreground">Submitted {fmtDate(v.submittedAt)}</span>
                      </div>
                      {prev && (
                        <div className="flex items-center gap-2">
                          <Label htmlFor="diff">Show changes since v{prev.n}</Label>
                          <Switch id="diff" checked={showDiff} onCheckedChange={setShowDiff} />
                        </div>
                      )}
                    </div>
                    <div className="space-y-4">
                      {(v.headline || prev?.headline) && <Field label="Headline / subject">{diffOn ? <Diff a={prev!.headline} b={v.headline} /> : <Marked text={v.headline} flags={v.flags} />}</Field>}
                      <Field label="Body copy">{diffOn ? <Diff a={prev!.body} b={v.body} /> : <Marked text={v.body} flags={v.flags} />}</Field>
                      <Field label="Disclosures">{diffOn ? <Diff a={prev!.disclosures} b={v.disclosures} /> : v.disclosures ? <Marked text={v.disclosures} flags={v.flags} /> : <span className="text-muted-foreground">None provided</span>}</Field>
                      {checklist.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[13px] text-muted-foreground">Disclosure check:</span>
                          {checklist.map(({ item, state }) => (
                            <Pill key={item.id} className="h-auto shrink text-left whitespace-normal" tone={state === "present" ? "green" : "red"}>{state === "present" ? "Present" : "Missing"} · {item.label}</Pill>
                          ))}
                        </div>
                      )}
                      {s.libraryIds.length > 0 && (
                        <div className="flex flex-wrap items-center gap-1.5 text-[13px] text-muted-foreground">
                          Uses pre-approved library text: {s.libraryIds.map((l) => <span key={l} className="rounded-full bg-sand px-2 py-0.5 font-mono text-xs text-plum">{l}</span>)}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                {/* Marketer: revise & resubmit */}
                {s.status === "changes_requested" && isOwner && (
                  <Card className="border-tone-orange">
                    <CardHeader>
                      <CardTitle>Revise and resubmit</CardTitle>
                      <CardDescription>The reviewer will see only what changed, so re-review is fast.</CardDescription>
                    </CardHeader>
                    <CardContent>
                      {edit ? (
                        <>
                          <CopyEditor value={edit} onChange={setEdit} product={s.product} channel={s.channel} />
                          <div className="mt-4 flex justify-end gap-2">
                            <Button variant="outline" onClick={() => setEdit(null)}>Cancel</Button>
                            <Button onClick={() => { store.resubmit(s.id, edit); setEdit(null); setVn(null); toast.success(`Resubmitted as v${cur.n + 1}`); }}>Resubmit v{cur.n + 1}</Button>
                          </div>
                        </>
                      ) : (
                        <Button onClick={() => setEdit({ headline: cur.headline, body: cur.body, disclosures: cur.disclosures, landingUrl: cur.landingUrl, libraryIds: s.libraryIds })}>
                          Edit copy
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                )}
              </div>

              {/* Findings sit beside the copy they refer to */}
              <div className="space-y-4 xl:col-span-2">
                <Card>
                  <CardHeader>
                    <CardTitle>Findings · v{v.n}</CardTitle>
                    <CardAction className="text-[13px] text-muted-foreground">{v.flags.length} from rules</CardAction>
                    {resolved.length > 0 && (
                      <CardDescription className="text-ink-green">{resolved.length} issue{resolved.length > 1 ? "s" : ""} from v{prev!.n} resolved: {resolved.map((f) => f.title).join("; ")}</CardDescription>
                    )}
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {v.flags.map((f, i) => (
                      <div key={f.ruleId}>
                        {prevIds && !prevIds.has(f.ruleId) && <div className="mb-1 px-1 text-[11px] font-medium tracking-wide text-ink-red uppercase">New in this version</div>}
                        {f.match ? (
                          <button type="button" className="block w-full cursor-pointer rounded-2xl text-left transition-shadow hover:shadow-[0_0_0_2px_var(--color-fill-strong)]" title="Show in the copy" onClick={() => showPin(i + 1)}>
                            <FlagCard flag={f} n={i + 1} />
                          </button>
                        ) : (
                          <FlagCard flag={f} n={i + 1} />
                        )}
                      </div>
                    ))}
                    {!v.flags.length && <div className="flex items-center gap-2 rounded-2xl bg-chip-green p-3.5 text-sm font-medium text-ink-green"><CircleCheck className="size-5" />No rule-based issues found.</div>}
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-1.5"><Sparkles className="size-4 text-tone-wine" />AI second review</CardTitle>
                    <CardAction><Button variant="secondary" size="sm" disabled={!aiEnabled || aiBusy} onClick={runAI}>{aiBusy ? "Reviewing…" : cur.ai ? "Re-run" : "Run"}</Button></CardAction>
                    {aiEnabled === false && <CardDescription>Off on this deployment. Set <code className="font-mono text-xs">ANTHROPIC_API_KEY</code> to let Claude read for net impression and implied claims the rules can’t pattern-match. The rules pre-screen works without it.</CardDescription>}
                  </CardHeader>
                  {(aiErr || cur.ai) && (
                    <CardContent>
                      {aiErr && <p className="text-[13px] text-ink-red">{aiErr}</p>}
                      {cur.ai && (
                        <div className="space-y-2">
                          <p className="text-sm leading-relaxed">{cur.ai.summary}</p>
                          {cur.ai.issues.map((i, k) => (
                            <FlagCard key={k} flag={{ severity: i.severity, title: i.issue, regulation: i.regulation, guidance: i.suggestion }} />
                          ))}
                          {cur.ai.suggestedRewrite && (
                            <div>
                              <SectionLabel className="mt-3">Suggested compliant rewrite</SectionLabel>
                              <div className="rounded-2xl bg-fill p-3.5 text-sm leading-relaxed whitespace-pre-wrap">{cur.ai.suggestedRewrite}</div>
                            </div>
                          )}
                          <p className="text-[11px] text-muted-foreground">Advisory only. Generated by {cur.ai.model} on {fmtDate(cur.ai.at)}; the reviewer decides.</p>
                        </div>
                      )}
                    </CardContent>
                  )}
                </Card>
              </div>
            </div>
          )}

          {tab === "discussion" && (
            <div className="space-y-4">
              <Card>
                <CardContent>
                  <div className="space-y-3">
                    {s.comments.map((c) => {
                      const mine = c.authorId === user.id;
                      return (
                        <div key={c.id} className={mine ? "flex flex-row-reverse gap-2" : "flex gap-2"}>
                          <UserAvatar user={userById(c.authorId)} size="sm" className="mt-5" />
                          <div className={mine ? "flex max-w-[85%] flex-col items-end" : "flex max-w-[85%] flex-col items-start"}>
                            <div className="mb-1 px-1 text-[11px] text-muted-foreground">{userById(c.authorId)?.name} · {fmtDate(c.at)} · v{c.version}</div>
                            <div className={mine ? "rounded-2xl bg-plum px-3.5 py-2 text-[15px] leading-snug whitespace-pre-wrap text-bone" : "rounded-2xl bg-fill-strong px-3.5 py-2 text-[15px] leading-snug whitespace-pre-wrap"}><Mentions text={c.text} /></div>
                          </div>
                        </div>
                      );
                    })}
                    {!s.comments.length && <div className="text-sm text-muted-foreground">No comments yet.</div>}
                  </div>
                  {!!s.notices?.length && (
                    <ul className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
                      {s.notices.map((n) => (
                        <li key={n.at + n.toId + n.kind} className="flex items-center gap-1.5">
                          <Bell className="size-3 shrink-0" />
                          <span>{userById(n.toId)?.name} was emailed ({n.kind === "mention" ? "tagged in a comment" : n.kind === "comment" ? "new comment" : n.kind === "removed" ? "removed as reviewer" : "added as reviewer"}) · {fmtDate(n.at)} · simulated</span>
                        </li>
                      ))}
                    </ul>
                  )}
                  <CommentBox onSend={(t) => store.comment(s.id, t)} flagText={canReview && cur.flags.length ? flagText : ""} flagCount={cur.flags.length} />
                </CardContent>
              </Card>

              {!!s.replies?.length && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-1.5"><Send className="size-4" />Reply to sender</CardTitle>
                    <CardDescription>Sent automatically with each decision. Sending is simulated in this demo.</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {[...s.replies].reverse().map((r) => (
                      <div key={r.at + r.decision} className="rounded-2xl border border-border p-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-muted-foreground">
                          <Pill tone={r.decision === "approved" ? "green" : r.decision === "rejected" ? "red" : "orange"}>{r.decision === "approved" ? "Approved" : r.decision === "rejected" ? "Rejected" : "Changes requested"}</Pill>
                          <span>To {r.toName} ({r.to}) · {fmtDate(r.at)}</span>
                        </div>
                        <div className="mt-2 text-sm font-medium">{r.subject}</div>
                        <div className="mt-1.5 max-h-72 overflow-y-auto rounded-xl bg-fill p-3 text-[13px] leading-relaxed whitespace-pre-wrap">{r.body}</div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              )}
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-4">
              {s.source?.body && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-1.5"><Mail className="size-4" />Original email</CardTitle>
                    <CardDescription>{s.source.fromName} · {s.source.from}{s.source.receivedAt && <> · {fmtDate(s.source.receivedAt)}</>}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-sm font-medium">{s.source.subject}</div>
                    <div className="max-h-72 overflow-y-auto rounded-2xl bg-fill p-3 text-[13px] leading-relaxed whitespace-pre-wrap">{s.source.body}</div>
                    {!!s.source.notes?.length && (
                      <ul className="list-disc space-y-1 pl-5 text-[13px] text-ink-orange">{s.source.notes.map((n) => <li key={n}>{n}</li>)}</ul>
                    )}
                  </CardContent>
                </Card>
              )}
              <Card>
                <CardHeader><CardTitle>Audit trail</CardTitle></CardHeader>
                <CardContent>
                  <ol className="relative space-y-3.5 text-sm before:absolute before:top-2 before:bottom-2 before:left-[4.5px] before:w-px before:bg-border">
                    {history.map((e) => (
                      <li key={e.id} className="relative pl-6">
                        <span className="absolute top-[7px] left-0 size-2.5 rounded-full bg-plum ring-4 ring-card" />
                        <div><span className="font-medium">{e.action}</span> <span className="text-muted-foreground">· {userById(e.actorId)?.name} · {fmtDate(e.at)}</span></div>
                        <div className="text-[13px] text-foreground/75">{e.detail}</div>
                      </li>
                    ))}
                  </ol>
                </CardContent>
              </Card>
            </div>
          )}
        </div>

        {/* Facts about the item, always visible */}
        <aside aria-label="Item details" className="divide-y divide-border rounded-xl border border-border bg-card text-sm">
          <Fact label={reviewers.length > 1 ? `Reviewers (${reviewers.length})` : "Reviewer"} action={canReview && isOpen(s) && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="size-7" aria-label="Edit reviewers"><UserRoundPen /></Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-72">
                <DropdownMenuLabel className="text-xs font-medium text-muted-foreground">Reviewers on this item</DropdownMenuLabel>
                {USERS.filter((u) => u.role !== "marketer").map((u) => {
                  const on = reviewers.includes(u.id);
                  return (
                    <DropdownMenuCheckboxItem
                      key={u.id}
                      checked={on}
                      disabled={on && reviewers.length === 1}
                      onSelect={(e) => e.preventDefault()}
                      onCheckedChange={() => {
                        store.toggleReviewer(s.id, u.id);
                        toast.success(on ? `${u.name} removed from ${s.id}` : `${u.name} added to ${s.id}`, { description: on || u.id === user.id ? undefined : `${u.name} was notified by email.` });
                      }}
                    >
                      <span className="flex-1">{u.id === user.id ? `${u.name} (me)` : u.name}</span>
                      <span className="text-xs text-muted-foreground">{u.title.replace("Compliance ", "").replace("Head of Marketing Compliance", "Lead")}</span>
                    </DropdownMenuCheckboxItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          )}>
            <ul className="space-y-1.5">
              {reviewers.map((rid) => (
                <li key={rid} className="flex items-center gap-2"><UserAvatar user={userById(rid)} size="sm" /><span className="font-medium">{userById(rid)?.name}</span></li>
              ))}
              {!reviewers.length && <li className="text-muted-foreground">Unassigned</li>}
            </ul>
          </Fact>
          {isOpen(s) && <Fact label="Review SLA"><SlaChip due={dueAt(s)} now={now} /></Fact>}
          <Fact label="Launch">
            <div className="font-medium">{s.launchDate || "Not stated"}</div>
            {urg.label !== "No date" && !s.decidedAt && <div className="text-[13px] text-muted-foreground">{urg.label}{urg.days !== null && urg.days >= 0 ? ` · in ${urg.days} day${urg.days === 1 ? "" : "s"}` : ""}</div>}
          </Fact>
          <Fact label="Product and channel">
            <div className="font-medium">{PRODUCT_LABEL[s.product]}</div>
            <div className="text-[13px] text-muted-foreground">{CHANNEL_LABEL[s.channel]}{s.affiliate && <> · {s.affiliate}</>}</div>
          </Fact>
          <Fact label="Submitted by">
            <div className="font-medium">{submittedBy}</div>
            {s.source && <div className="text-[13px] break-words text-muted-foreground">By email: {s.source.from}</div>}
            {s.source?.body && <button type="button" className="mt-1 cursor-pointer text-[13px] font-medium text-ink-blue hover:underline" onClick={() => setTab("history")}>View original email</button>}
          </Fact>
          {match && (
            <Fact label="Precedent">
              <div>{Math.round(match.score * 100)}% overlap with <Link href={`/review/${match.id}`} className="font-mono font-medium text-ink-blue underline">{match.id}</Link>, approved earlier.</div>
            </Fact>
          )}
        </aside>
      </div>
    </div>
  );
}

/** One labelled row in the details sidebar. */
function Fact({ label, action, children }: { label: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="px-4 py-3">
      <div className="mb-1.5 flex h-5 items-center justify-between">
        <span className="text-xs font-medium text-muted-foreground">{label}</span>
        {action}
      </div>
      {children}
    </div>
  );
}

/** Comment text with @Name tags highlighted. */
function Mentions({ text }: { text: string }) {
  const names = USERS.map((u) => `@${u.name}`);
  const parts = text.split(new RegExp(`(${names.join("|")})`, "g"));
  return <>{parts.map((p, i) => (names.includes(p) ? <span key={i} className="rounded bg-chip-blue px-1 font-medium text-ink-blue">{p}</span> : p))}</>;
}

const DECISIONS = [
  { id: "approved", label: "Approve", hint: "Approve this version for use. The sender is told and an approval record is created." },
  { id: "changes_requested", label: "Request changes", hint: "Send it back with feedback that must be addressed before approval." },
  { id: "rejected", label: "Reject", hint: "This asset cannot run. Closes the item." },
] as const;
type Decision = (typeof DECISIONS)[number]["id"];

/** "Review" button at the top of the page: pick an outcome, add a summary, submit. */
function ReviewButton({ version, highFlags, onSubmit }: { version: number; highFlags: number; onSubmit: (d: Decision, note: string) => void }) {
  const [open, setOpen] = useState(false);
  const [decision, setDecision] = useState<Decision>("approved");
  const [note, setNote] = useState("");
  const needsNote = decision !== "approved" && !note.trim();
  return (
    <>
      <Button onClick={() => setOpen(true)}><CircleCheck />Review v{version}<ChevronDown /></Button>
      <AlertDialog open={open} onOpenChange={setOpen}>
        <AlertDialogContent className="sm:max-w-lg">
          <AlertDialogHeader className="text-left sm:text-left">
            <AlertDialogTitle>Finish your review</AlertDialogTitle>
            <AlertDialogDescription>Applies to version {version}. Line-by-line feedback belongs in the discussion.</AlertDialogDescription>
          </AlertDialogHeader>
          <Textarea className="min-h-24" aria-label="Review summary" placeholder="Leave a summary (required to request changes or reject)" value={note} onChange={(e) => setNote(e.target.value)} />
          <div role="radiogroup" aria-label="Review outcome" className="space-y-1.5">
            {DECISIONS.map((d) => (
              <button
                key={d.id}
                type="button"
                role="radio"
                aria-checked={decision === d.id}
                onClick={() => setDecision(d.id)}
                className={`flex w-full cursor-pointer items-start gap-3 rounded-xl border p-3 text-left transition-colors ${decision === d.id ? "border-plum bg-fill" : "border-border hover:bg-fill"}`}
              >
                <span className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full border-[1.5px] ${decision === d.id ? "border-plum" : "border-input"}`}>
                  {decision === d.id && <span className="size-2 rounded-full bg-plum" />}
                </span>
                <span>
                  <span className="block text-sm font-medium">{d.label}</span>
                  <span className="block text-[13px] text-muted-foreground">{d.hint}</span>
                </span>
              </button>
            ))}
          </div>
          {decision === "approved" && highFlags > 0 && (
            <p className="rounded-xl bg-chip-orange p-3 text-[13px] text-ink-orange">This version still has {highFlags} high-severity flag{highFlags > 1 ? "s" : ""}. Approving records your override in the audit trail.</p>
          )}
          <AlertDialogFooter>
            <AlertDialogCancel variant="outline">Cancel</AlertDialogCancel>
            <Button
              disabled={needsNote}
              variant={decision === "rejected" ? "destructive" : "default"}
              onClick={() => { onSubmit(decision, note.trim()); setOpen(false); setNote(""); setDecision("approved"); }}
            >
              Submit review
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}

/** Comment field. Typing @ opens a list of people; tagged people are notified by email. */
function CommentBox({ onSend, flagText, flagCount }: { onSend: (t: string) => void; flagText: string; flagCount: number }) {
  const [t, setT] = useState("");
  const m = t.match(/@([\w ]*)$/);
  const options = m ? USERS.filter((u) => u.name.toLowerCase().startsWith(m[1].toLowerCase())).slice(0, 6) : [];
  const pick = (name: string) => setT(t.replace(/@([\w ]*)$/, `@${name} `));
  const tagged = USERS.filter((u) => t.includes(`@${u.name}`));
  const send = () => { if (t.trim()) { onSend(t.trim()); setT(""); } };
  return (
    <form className="relative mt-4" onSubmit={(e) => { e.preventDefault(); send(); }}>
      {options.length > 0 && (
        <ul className="absolute bottom-full left-0 z-10 mb-1 w-72 overflow-hidden rounded-xl border border-border bg-popover py-1 shadow-[0_12px_32px_-8px_rgb(10_20_55/0.22)]" role="listbox" aria-label="People to tag">
          {options.map((u, i) => (
            <li key={u.id}>
              <button type="button" role="option" aria-selected={i === 0} onClick={() => pick(u.name)} className={`flex w-full cursor-pointer items-center gap-2 px-3 py-1.5 text-left text-sm hover:bg-fill ${i === 0 ? "bg-fill" : ""}`}>
                <UserAvatar user={u} size="sm" />
                <span className="min-w-0 flex-1 truncate">{u.name}</span>
                <span className="truncate text-xs text-muted-foreground">{u.title}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Textarea
        className="min-h-20"
        placeholder="Add a comment. Type @ to tag someone"
        aria-label="Add a comment"
        value={t}
        onChange={(e) => setT(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && options.length) { e.preventDefault(); pick(options[0].name); }
          else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); }
        }}
      />
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <Button type="button" variant="outline" size="sm" onClick={() => setT(`${t}${t && !/\s$/.test(t) ? " " : ""}@`)}><AtSign />Tag someone</Button>
        {flagText && (
          <Button type="button" variant="outline" size="sm" onClick={() => setT(`${t}${t ? "\n" : ""}${flagText}`)}>
            <ListPlus />Insert the {flagCount} flag{flagCount > 1 ? "s" : ""} as feedback
          </Button>
        )}
        <Button size="sm" className="ml-auto" disabled={!t.trim()}><Send />Comment</Button>
      </div>
      {tagged.length > 0 && <p className="mt-1.5 text-xs text-muted-foreground">{tagged.map((u) => u.name).join(", ")} will be notified by email.</p>}
    </form>
  );
}
