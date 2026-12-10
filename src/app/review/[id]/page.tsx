"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { CopyEditor, type CopyValue } from "@/components/CopyEditor";
import { FlagCard, fmtDate, SlaChip, StatusBadge, TierBadge } from "@/components/ui";
import { wordDiff } from "@/lib/rules";
import { userById } from "@/lib/seed";
import { dueAt, fastTrack, isOpen, latest, precedent, tierOf, useStore } from "@/lib/store";
import { CHANNEL_LABEL, PRODUCT_LABEL, type AIResult } from "@/lib/types";

function Diff({ a, b }: { a: string; b: string }) {
  return (
    <>
      {wordDiff(a, b).map((p, i) =>
        p.type === "same" ? (
          <span key={i}>{p.text}</span>
        ) : p.type === "add" ? (
          <ins key={i} className="rounded bg-emerald-100 text-emerald-900 no-underline">{p.text}</ins>
        ) : (
          <del key={i} className="rounded bg-red-100 text-red-800">{p.text}</del>
        ),
      )}
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="label">{label}</div>
      <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed">{children}</div>
    </div>
  );
}

export default function Review() {
  const { id } = useParams<{ id: string }>();
  const store = useStore();
  const { submissions, user, now, audit } = store;
  const s = submissions.find((x) => x.id === id);

  const [vn, setVn] = useState<number | null>(null);
  const [showDiff, setShowDiff] = useState(true);
  const [note, setNote] = useState("");
  const [aiEnabled, setAiEnabled] = useState<boolean | null>(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiErr, setAiErr] = useState("");
  const [edit, setEdit] = useState<CopyValue | null>(null);

  useEffect(() => {
    fetch("/api/ai-review").then((r) => r.json()).then((d) => setAiEnabled(Boolean(d.enabled))).catch(() => setAiEnabled(false));
  }, []);

  if (!s) {
    return <div className="card p-8 text-center text-sm text-slate-600">No submission {id}. <Link className="text-teal-700 underline" href="/queue">Back to queue</Link></div>;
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

  const flagNote = () =>
    setNote((n) => (n ? n + "\n" : "") + cur.flags.map((f, i) => `${i + 1}. ${f.title}: ${f.guidance}`).join("\n"));

  return (
    <div>
      <div className="mb-4 text-sm"><Link href="/queue" className="text-teal-700 hover:underline">← Review queue</Link></div>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">{s.title}</h1>
            <StatusBadge status={s.status} />
            <TierBadge tier={tier} />
          </div>
          <div className="mt-1 text-sm text-slate-600">
            <span className="font-mono">{s.id}</span> · {PRODUCT_LABEL[s.product]} · {CHANNEL_LABEL[s.channel]}
            {s.affiliate && <> · partner: {s.affiliate}</>} · submitted by {userById(s.submitterId)?.name} · launch {s.launchDate}
          </div>
        </div>
        <div className="text-right text-sm">
          <div>Reviewer: <span className="font-medium">{userById(s.assigneeId)?.name ?? "Unassigned"}</span>
            {canReview && isOpen(s) && s.assigneeId !== user.id && (
              <button className="ml-2 text-xs font-medium text-teal-700 hover:underline" onClick={() => store.claim(s.id)}>Assign to me</button>
            )}
          </div>
          {isOpen(s) && <SlaChip due={dueAt(s)} now={now} />}
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-5">
        {/* Asset */}
        <div className="space-y-4 lg:col-span-3">
          <div className="card p-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1">
                {s.versions.map((x) => (
                  <button
                    key={x.n}
                    onClick={() => setVn(x.n)}
                    className={`rounded-md px-2.5 py-1 text-xs ${x.n === v.n ? "bg-slate-900 font-medium text-white" : "bg-slate-100 text-slate-700 hover:bg-slate-200"}`}
                  >
                    v{x.n}
                  </button>
                ))}
                <span className="ml-2 text-xs text-slate-500">submitted {fmtDate(v.submittedAt)}</span>
              </div>
              {prev && (
                <label className="flex items-center gap-1.5 text-xs text-slate-600">
                  <input type="checkbox" checked={showDiff} onChange={(e) => setShowDiff(e.target.checked)} />
                  Show changes since v{prev.n}
                </label>
              )}
            </div>
            <div className="space-y-3">
              {(v.headline || prev?.headline) && <Field label="Headline / subject">{diffOn ? <Diff a={prev!.headline} b={v.headline} /> : v.headline}</Field>}
              <Field label="Body copy">{diffOn ? <Diff a={prev!.body} b={v.body} /> : v.body}</Field>
              <Field label="Disclosures">{diffOn ? <Diff a={prev!.disclosures} b={v.disclosures} /> : v.disclosures || <span className="text-slate-400">None provided</span>}</Field>
              {s.libraryIds.length > 0 && (
                <div className="text-xs text-slate-600">
                  Uses pre-approved library text: {s.libraryIds.map((l) => <span key={l} className="mr-1 rounded bg-teal-50 px-1.5 py-0.5 font-mono text-teal-800">{l}</span>)}
                </div>
              )}
            </div>
          </div>

          {/* Marketer: revise & resubmit */}
          {s.status === "changes_requested" && isOwner && (
            <div className="card border-amber-300 p-4">
              <h2 className="text-sm font-semibold">Revise and resubmit</h2>
              <p className="mb-3 mt-0.5 text-xs text-slate-500">The reviewer will see only what changed, so re-review is fast.</p>
              {edit ? (
                <>
                  <CopyEditor value={edit} onChange={setEdit} product={s.product} channel={s.channel} />
                  <div className="mt-3 flex justify-end gap-2">
                    <button className="btn" onClick={() => setEdit(null)}>Cancel</button>
                    <button className="btn btn-primary" onClick={() => { store.resubmit(s.id, edit); setEdit(null); setVn(null); }}>Resubmit v{cur.n + 1}</button>
                  </div>
                </>
              ) : (
                <button className="btn btn-primary" onClick={() => setEdit({ headline: cur.headline, body: cur.body, disclosures: cur.disclosures, landingUrl: cur.landingUrl, libraryIds: s.libraryIds })}>
                  Edit copy
                </button>
              )}
            </div>
          )}

          {/* Discussion */}
          <div className="card p-4">
            <h2 className="mb-3 text-sm font-semibold">Discussion</h2>
            <div className="space-y-3">
              {s.comments.map((c) => (
                <div key={c.id} className="text-sm">
                  <div className="text-xs text-slate-500"><span className="font-medium text-slate-800">{userById(c.authorId)?.name}</span> · {fmtDate(c.at)} · on v{c.version}</div>
                  <div className="mt-0.5 whitespace-pre-wrap text-slate-800">{c.text}</div>
                </div>
              ))}
              {!s.comments.length && <div className="text-sm text-slate-500">No comments yet.</div>}
            </div>
            <CommentBox onSend={(t) => store.comment(s.id, t)} />
          </div>

          <div className="card p-4">
            <h2 className="mb-3 text-sm font-semibold">Audit trail</h2>
            <ol className="space-y-1.5 text-sm">
              {history.map((e) => (
                <li key={e.id} className="flex gap-3">
                  <span className="w-32 shrink-0 text-xs text-slate-500">{fmtDate(e.at)}</span>
                  <span><span className="font-medium">{e.action}</span> <span className="text-slate-600">· {userById(e.actorId)?.name} · {e.detail}</span></span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* Review side */}
        <div className="space-y-4 lg:col-span-2">
          {canReview && (isOpen(s) || s.status === "changes_requested") && (
            <div className="card p-4">
              <h2 className="text-sm font-semibold">Decision</h2>
              {fastTrack(s) && <p className="mt-1 text-xs font-medium text-teal-700">Fast-track: zero flags and low inherent risk.</p>}
              <textarea className="input mt-2 min-h-24" placeholder="Note to the marketer (required for changes or rejection)" value={note} onChange={(e) => setNote(e.target.value)} />
              {cur.flags.length > 0 && (
                <button className="mt-1 text-xs font-medium text-teal-700 hover:underline" onClick={flagNote}>Insert the {cur.flags.length} flag{cur.flags.length > 1 ? "s" : ""} as feedback</button>
              )}
              <div className="mt-3 flex flex-wrap gap-2">
                <button className="btn btn-primary" onClick={() => { store.decide([s.id], "approved", note || undefined); setNote(""); }}>Approve v{cur.n}</button>
                <button className="btn" disabled={!note.trim()} onClick={() => { store.decide([s.id], "changes_requested", note); setNote(""); }}>Request changes</button>
                <button className="btn btn-danger" disabled={!note.trim()} onClick={() => { store.decide([s.id], "rejected", note); setNote(""); }}>Reject</button>
              </div>
              {cur.flags.some((f) => f.severity === "high") && <p className="mt-2 text-xs text-slate-500">This version still has high-severity flags. Approving records your override in the audit trail.</p>}
            </div>
          )}

          {match && (
            <div className="card border-teal-200 bg-teal-50/50 p-4 text-sm">
              <div className="font-semibold text-teal-900">Similar to an approved asset</div>
              <p className="mt-1 text-slate-700">
                {Math.round(match.score * 100)}% copy overlap with{" "}
                <Link href={`/review/${match.id}`} className="font-mono font-medium text-teal-800 underline">{match.id}</Link>, approved earlier for the same product. Check the differences instead of reviewing from scratch.
              </p>
            </div>
          )}

          <div className="card p-4">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold">Pre-screen · v{v.n}</h2>
              <span className="text-xs text-slate-500">{v.flags.length} flag{v.flags.length === 1 ? "" : "s"}</span>
            </div>
            {resolved.length > 0 && (
              <p className="mt-1 text-xs text-emerald-700">{resolved.length} issue{resolved.length > 1 ? "s" : ""} from v{prev!.n} resolved: {resolved.map((f) => f.title).join("; ")}</p>
            )}
            <div className="mt-3 space-y-2">
              {v.flags.map((f) => (
                <div key={f.ruleId}>
                  {prevIds && !prevIds.has(f.ruleId) && <div className="mb-0.5 text-[11px] font-semibold uppercase text-red-700">New in this version</div>}
                  <FlagCard flag={f} />
                </div>
              ))}
              {!v.flags.length && <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">No rule-based issues found.</div>}
            </div>
          </div>

          <div className="card p-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-sm font-semibold">AI second review</h2>
              <button className="btn !py-1 !text-xs" disabled={!aiEnabled || aiBusy} onClick={runAI}>{aiBusy ? "Reviewing…" : cur.ai ? "Re-run" : "Run"}</button>
            </div>
            {aiEnabled === false && <p className="mt-2 text-xs text-slate-500">Off on this deployment. Set <code className="font-mono">ANTHROPIC_API_KEY</code> to let Claude read for net impression and implied claims the rules can’t pattern-match. The rules pre-screen works without it.</p>}
            {aiErr && <p className="mt-2 text-xs text-red-700">{aiErr}</p>}
            {cur.ai && (
              <div className="mt-3 space-y-2">
                <p className="text-sm text-slate-800">{cur.ai.summary}</p>
                {cur.ai.issues.map((i, k) => (
                  <FlagCard key={k} flag={{ severity: i.severity, title: i.issue, regulation: i.regulation, guidance: i.suggestion }} />
                ))}
                {cur.ai.suggestedRewrite && (
                  <div>
                    <div className="label mt-3">Suggested compliant rewrite</div>
                    <div className="whitespace-pre-wrap rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm">{cur.ai.suggestedRewrite}</div>
                  </div>
                )}
                <p className="text-[11px] text-slate-500">Advisory only. Generated by {cur.ai.model} on {fmtDate(cur.ai.at)}; the reviewer decides.</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function CommentBox({ onSend }: { onSend: (t: string) => void }) {
  const [t, setT] = useState("");
  return (
    <form className="mt-3 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (t.trim()) { onSend(t.trim()); setT(""); } }}>
      <input className="input" placeholder="Add a comment" value={t} onChange={(e) => setT(e.target.value)} />
      <button className="btn" disabled={!t.trim()}>Send</button>
    </form>
  );
}
