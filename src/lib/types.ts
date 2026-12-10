/**
 * Data types for the whole app. Everything here is plain JSON so it can be
 * saved to localStorage as is. See docs/data-model.md for field-by-field notes.
 */

export type Product = "personal_loan" | "credit_card" | "mortgage_prequal" | "brand";
export type Channel =
  | "email"
  | "sms"
  | "social"
  | "display"
  | "search"
  | "landing_page"
  | "affiliate"
  | "direct_mail"
  | "video_audio";

export type Status = "submitted" | "in_review" | "changes_requested" | "approved" | "rejected";
export type Severity = "high" | "medium" | "low";
export type RiskTier = "High" | "Medium" | "Low";
export type Role = "marketer" | "reviewer" | "lead";

export interface User {
  id: string;
  name: string;
  title: string;
  role: Role;
}

export interface Flag {
  ruleId: string;
  severity: Severity;
  title: string;
  regulation: string;
  excerpt?: string;
  guidance: string;
  /** Exact text in the copy that tripped the rule, used to pin the finding to the phrase. */
  match?: string;
  /** Suggested rewording for the matched text. An empty replacement removes it. */
  fix?: { label: string; replace: string };
  /** Approved library entries that resolve this flag when inserted. */
  libraryIds?: string[];
}

export interface AIIssue {
  severity: Severity;
  issue: string;
  regulation: string;
  suggestion: string;
}

export interface AIResult {
  summary: string;
  issues: AIIssue[];
  suggestedRewrite: string;
  model: string;
  at: string;
}

export interface Version {
  n: number;
  headline: string;
  body: string;
  disclosures: string;
  landingUrl: string;
  submittedAt: string;
  flags: Flag[];
  ai?: AIResult;
}

/** A reviewer's proposed wording change, like a suggested change on a pull request. */
export interface Suggestion {
  id: string;
  authorId: string;
  at: string;
  /** Version the suggestion was written against. */
  version: number;
  field: "headline" | "body" | "disclosures";
  /** Exact text to replace, and what to replace it with (empty removes it). */
  from: string;
  to: string;
  /** Rule that proposed the wording, when the reviewer accepted a rule's fix. */
  ruleId?: string;
  status: "open" | "applied" | "dismissed";
}

export interface Comment {
  id: string;
  authorId: string;
  at: string;
  text: string;
  version: number;
  /** Users tagged with @Name in the text. */
  mentions?: string[];
}

export interface Submission {
  id: string;
  title: string;
  product: Product;
  channel: Channel;
  affiliate?: string;
  submitterId: string;
  assigneeId?: string;
  launchDate: string;
  createdAt: string;
  status: Status;
  decidedAt?: string;
  versions: Version[];
  comments: Comment[];
  libraryIds: string[];
  /** Set when the submission was created from an email in the shared inbox. */
  source?: EmailSource;
  /** Replies to the original sender, one per decision. Sending is simulated in the demo. */
  /** Wording changes proposed by reviewers. The submitter applies them; reviewers never edit copy directly. */
  suggestions?: Suggestion[];
  /** Additional reviewers beyond the primary assignee. */
  coReviewers?: string[];
  replies?: EmailReply[];
  /** Internal notifications (tagged in a comment, assigned as reviewer). Sending is simulated in the demo. */
  notices?: EmailNotice[];
}

export interface EmailNotice {
  at: string;
  kind: "mention" | "assigned" | "removed" | "comment";
  toId: string;
  to: string;
  subject: string;
  body: string;
}

export interface EmailReply {
  at: string;
  to: string;
  toName: string;
  fromName: string;
  subject: string;
  body: string;
  decision: "approved" | "rejected" | "changes_requested";
}

/** A phrase rule added by compliance in the app. Fires when any phrase appears in the headline or body. */
export interface CustomRule {
  id: string;
  title: string;
  severity: Severity;
  phrases: string[];
  guidance: string;
  regulation: string;
  createdBy: string;
  createdAt: string;
}

export interface EmailSource {
  emailId: string;
  fromName: string;
  from: string;
  subject: string;
  /** How the fields were extracted from the email. */
  extractedBy: "rules" | "ai";
  /** The original message, kept with the submission. */
  body?: string;
  receivedAt?: string;
  company?: string;
  /** Things the extractor was unsure about. */
  notes?: string[];
}

export interface AuditEvent {
  id: string;
  at: string;
  actorId: string;
  submissionId: string;
  action: string;
  detail: string;
}

export interface LibraryItem {
  id: string;
  kind: "disclosure" | "claim";
  products: Product[];
  /** If set, only offered for these channels. */
  channels?: Channel[];
  label: string;
  text: string;
  approvedBy: string;
  approvedAt: string;
  expires: string;
}

export const PRODUCT_LABEL: Record<Product, string> = {
  personal_loan: "Personal Loan",
  credit_card: "Credit Card",
  mortgage_prequal: "Mortgage Prequal",
  brand: "Brand / Multi-product",
};

export const CHANNEL_LABEL: Record<Channel, string> = {
  email: "Email",
  sms: "SMS",
  social: "Organic / Paid Social",
  display: "Display Ad",
  search: "Paid Search",
  landing_page: "Landing Page",
  affiliate: "Affiliate Partner",
  direct_mail: "Direct Mail",
  video_audio: "Video / Audio",
};

export const STATUS_LABEL: Record<Status, string> = {
  submitted: "Awaiting review",
  in_review: "In review",
  changes_requested: "Changes requested",
  approved: "Approved",
  rejected: "Rejected",
};
