import Link from "next/link";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mb-2 mt-7 text-base font-semibold">{children}</h2>;

export default function About() {
  return (
    <div className="mx-auto max-w-3xl text-[15px] leading-relaxed text-slate-800">
      <h1 className="text-2xl font-semibold tracking-tight">About this build</h1>
      <p className="mt-2 text-slate-600">A 24-hour take-home: increase the throughput of ClearPath Financial’s marketing compliance team, whose review process runs on Excel and email.</p>

      <H>The problem, as I read it</H>
      <p>Reviewers are the scarce resource. In an Excel + email process their time goes to work that isn’t judgement: chasing missing context, re-reading whole assets after small edits, re-typing the same feedback, re-approving disclosures they approved last month, and updating a tracker. Throughput goes up when the tool removes that work and sends each reviewer the right item at the right time.</p>

      <H>Five levers, and where to see each one</H>
      <ol className="list-decimal space-y-2 pl-5">
        <li><b>Catch issues before review.</b> A {`17-rule`} pre-screen runs as the marketer types and cites the regulation behind each flag. Try <Link className="text-teal-700 underline" href="/submit">New submission</Link> → “Load a risky example”.</li>
        <li><b>Stop re-reviewing approved language.</b> The <Link className="text-teal-700 underline" href="/library">approved library</Link> holds pre-cleared disclosures that marketers insert with one click.</li>
        <li><b>Spend review time by risk.</b> Each asset gets a risk tier and SLA. High risk routes to counsel; clean low-risk assets are fast-tracked and can be approved in bulk from the <Link className="text-teal-700 underline" href="/queue">queue</Link>.</li>
        <li><b>Make re-review a diff.</b> Resubmissions show only what changed and which flags were resolved. Open <Link className="text-teal-700 underline" href="/review/CP-1032">CP-1032</Link> and switch between v1 and v2.</li>
        <li><b>Make the record a by-product.</b> Every action lands in an exportable <Link className="text-teal-700 underline" href="/audit">audit log</Link>, and the <Link className="text-teal-700 underline" href="/">dashboard</Link> shows cycle time, SLA breaches and the most common first-draft mistakes.</li>
      </ol>

      <H>Try it in two minutes</H>
      <ol className="list-decimal space-y-1 pl-5">
        <li>Use “Viewing as” (top right) to switch between a marketer, a compliance analyst, counsel and the compliance lead.</li>
        <li>As <b>Jordan Lee</b>, open the queue, select the fast-track items and approve them in one click.</li>
        <li>As <b>Sam Okafor</b>, open CP-1036, insert the flags as feedback and request changes.</li>
        <li>As <b>Diego Alvarez</b>, open CP-1036 again, edit the copy until the flags clear, and resubmit.</li>
      </ol>

      <H>Assumptions</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>A team of about 3 reviewers handles roughly 60 to 80 assets a week; most are text-led (email, SMS, search, social, affiliate listings).</li>
        <li>A human reviewer always makes the decision. Automation prepares, routes and records.</li>
        <li>Rules are a starting set written from public regulation (Reg Z, UDAAP, ECOA, FCRA, CAN-SPAM, TCPA, FTC Endorsement Guides). ClearPath counsel would own and tune them.</li>
        <li>All data in the demo is invented, including the dashboard numbers. In production the first job is to measure today’s cycle time as the baseline.</li>
      </ul>

      <H>What I left out on purpose</H>
      <ul className="list-disc space-y-1 pl-5">
        <li>Real auth and a database. The demo stores data in your browser so it needs no setup; “Reset demo” restores it.</li>
        <li>Image and video review, live affiliate-page monitoring, and Slack / email notifications. These are next on the roadmap in the repo’s PRODUCT.md.</li>
      </ul>
    </div>
  );
}
