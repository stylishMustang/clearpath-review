import Link from "next/link";
import { PageHeader } from "@/components/bits";

import { Card, CardContent } from "@/components/ui/card";

const H = ({ children }: { children: React.ReactNode }) => <h2 className="mt-10 mb-3 px-1 text-[26px] font-medium">{children}</h2>;
const Box = ({ children }: { children: React.ReactNode }) => <Card><CardContent>{children}</CardContent></Card>;

export default function About() {
  return (
    <div className="text-base leading-relaxed [&_a]:underline [&_a]:decoration-plum/40 [&_a]:underline-offset-2 [&_a:hover]:decoration-plum">
      <PageHeader eyebrow="Take-home project" title="About this build" sub="A 24-hour take-home: increase the throughput of ClearPath Financial’s marketing compliance team, whose review process runs on Excel and email." />
      <div className="max-w-3xl">
      <H>The problem, as I read it</H>
      <Box><p>Reviewers are the scarce resource. In an Excel + email process their time goes to work that isn’t judgement: chasing missing context, re-reading whole assets after small edits, re-typing the same feedback, re-approving disclosures they approved last month, and updating a tracker. Throughput goes up when the tool removes that work and sends each reviewer the right item at the right time.</p></Box>

      <H>Five levers, and where to see each one</H>
      <Box><ol className="list-decimal space-y-2.5 pl-5 marker:font-medium marker:text-ink-amber">
        <li><b>Catch issues before review.</b> An {`18-rule`} pre-screen runs as the marketer types and cites the regulation behind each flag. Try <Link href="/submit">New submission</Link> → “Load a risky example”.</li>
        <li><b>Stop re-reviewing approved language.</b> The <Link href="/library">approved library</Link> holds pre-cleared disclosures that marketers insert with one click.</li>
        <li><b>Spend review time by risk.</b> Each asset gets a risk tier and SLA. High risk routes to counsel; clean low-risk assets are fast-tracked and can be approved in bulk from the <Link href="/queue">queue</Link>.</li>
        <li><b>Make re-review a diff.</b> Resubmissions show only what changed and which flags were resolved. Open <Link href="/review/CP-1032">CP-1032</Link> and switch between v1 and v2.</li>
        <li><b>Make the record a by-product.</b> Every action lands in an exportable <Link href="/audit">audit log</Link>, and the <Link href="/">dashboard</Link> shows cycle time, SLA breaches and the most common first-draft mistakes.</li>
      </ol></Box>

      <H>Meeting people where they already work</H>
      <Box><p>Marketers and outside affiliates will keep emailing for a while. The <Link href="/inbox">Inbox</Link> turns each email into a submission: it extracts the product, channel, partner, launch date and copy, a person confirms them, and the item is pre-screened and routed like any other. Nobody retypes a tracker row, and nobody has to change how they send requests on day one. The mailbox here is simulated with sample emails, and you can paste your own.</p></Box>

      <H>Submitted content is untrusted input</H>
      <Box><p>Copy and email come from outside the compliance team, some of it from outside the company, and it reaches automated checks. So it is handled as data and never as instructions. A rule flags wording aimed at a review system and routes the asset to counsel; open the DealHarbor email in the Inbox to see it. The AI steps cannot approve, clear a flag or route anything, so the worst a manipulated input can do is produce a wrong suggestion that a reviewer still has to accept.</p></Box>

      <H>Try it in two minutes</H>
      <Box><ol className="list-decimal space-y-1.5 pl-5 marker:font-medium marker:text-ink-amber">
        <li>Use the “Viewing as” menu (bottom of the sidebar, or the avatar on a phone) to switch between a marketer, a compliance analyst, counsel and the compliance lead.</li>
        <li>Open the <Link href="/inbox">Inbox</Link>, pick an email and import it as a submission.</li>
        <li>As <b>Jordan Lee</b>, open the queue, select the fast-track items and approve them in one click.</li>
        <li>As <b>Sam Okafor</b>, open CP-1036, insert the flags as feedback and request changes.</li>
        <li>As <b>Diego Alvarez</b>, open CP-1036 again, edit the copy until the flags clear, and resubmit.</li>
      </ol></Box>

      <H>Assumptions</H>
      <Box><ul className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">
        <li>A team of about 3 reviewers handles roughly 60 to 80 assets a week; most are text-led (email, SMS, search, social, affiliate listings).</li>
        <li>A human reviewer always makes the decision. Automation prepares, routes and records.</li>
        <li>Rules are a starting set written from public regulation (Reg Z, UDAAP, ECOA, FCRA, CAN-SPAM, TCPA, FTC Endorsement Guides). ClearPath counsel would own and tune them.</li>
        <li>All data in the demo is invented, including the dashboard numbers. In production the first job is to measure today’s cycle time as the baseline.</li>
      </ul></Box>

      <H>What I left out on purpose</H>
      <Box><ul className="list-disc space-y-1.5 pl-5 marker:text-muted-foreground">
        <li>Real auth and a database. The demo stores data in your browser so it needs no setup; “Reset demo” restores it.</li>
        <li>A live mailbox connection, image and video review, live affiliate-page monitoring, and Slack / email notifications. These are next on the roadmap in the repo’s PRODUCT.md.</li>
      </ul></Box>
      </div>
    </div>
  );
}
