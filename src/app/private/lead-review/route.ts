import { createHash, timingSafeEqual } from "node:crypto";
import { reviewBackend } from "@/lib/leads/backend";

export const dynamic = "force-dynamic";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy":
    "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
  "X-Content-Type-Options": "nosniff",
};

const escape = (value: string) =>
  value.replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char]!
  );
const date = (value: number) =>
  new Date(value)
    .toISOString()
    .replace("T", " ")
    .replace(/\.\d{3}Z$/, " UTC");
type Review = {
  cursor: number;
  id: string;
  queued: number;
  due: number;
  started: number | null;
  finished: number | null;
  status: string;
  attempts: number;
  next: number | null;
  reason: string | null;
  mailStatus: string;
  mailReason: string | null;
  receiptStatus: string | null;
  receiptReason: string | null;
  deliveryStatus: string | null;
  deliveryReason: string | null;
  brief: {
    name: string;
    email: string;
    company: string;
    budget: string;
    service: string;
    message: string;
  };
  subject: string | null;
  body: string | null;
};

export async function GET(request: Request) {
  const password = process.env.LEAD_REVIEW_PASSWORD;
  if (!password) return new Response(null, { status: 404, headers });
  const expected =
    "Basic " + Buffer.from("diego:" + password).toString("base64");
  const hash = (s: string) => createHash("sha256").update(s).digest();
  if (
    !timingSafeEqual(
      hash(request.headers.get("Authorization") || ""),
      hash(expected)
    )
  )
    return new Response("Sign in to review project briefs.", {
      status: 401,
      headers: {
        ...headers,
        "WWW-Authenticate": 'Basic realm="Lead review", charset="UTF-8"',
      },
    });
  try {
    const before = new URL(request.url).searchParams.get("before");
    const result = await reviewBackend(
      true,
      {},
      before && /^\d{1,16}$/.test(before) ? before : undefined
    );
    if (!result.ok) throw new Error("Inbox unavailable");
    const rows: Review[] = await result.json();
    const cards = rows
      .map(
        (r) => `<article>
      <h2>${escape(r.brief.name)}${r.brief.company ? " · " + escape(r.brief.company) : ""}</h2>
      <p><strong>${r.status === "ready" ? "Ready for review" : escape(r.status)}</strong> · Notification: ${escape(r.mailStatus === "ready" ? "sent" : r.mailStatus)}</p>
      <p class="meta">Submission ${escape(r.id)}<br>Queued ${date(r.queued)} · Due ${date(r.due)}
      ${r.started ? "<br>Processing started " + date(r.started) : ""}${r.finished ? " · Finished " + date(r.finished) : ""}
      · Attempts ${r.attempts}${r.status === "retrying" && r.next ? " · Retry " + date(r.next) : ""}</p>
      ${r.reason ? "<p>Reply issue: " + escape(r.reason) + "</p>" : ""}
      ${r.mailReason ? "<p>Notification issue: " + escape(r.mailReason) + "</p>" : ""}
      ${r.receiptStatus ? "<p>Receipt: " + escape(r.receiptStatus === "ready" ? "sent" : r.receiptStatus) + (r.receiptReason ? " · " + escape(r.receiptReason) : "") + "</p>" : ""}
      ${r.deliveryStatus ? "<p>Tailored email: " + escape(r.deliveryStatus === "ready" ? "sent" : r.deliveryStatus) + (r.deliveryReason ? " · " + escape(r.deliveryReason) : "") + "</p>" : ""}
      <p>To: ${escape(r.brief.email)}</p>
      ${
        r.body && r.subject
          ? `<h3>Suggested subject</h3><p>${escape(r.subject)}</p>
        <h3>Suggested reply</h3><div class="body">${escape(r.body)}</div>`
          : ""
      }
      <details><summary>Original brief</summary><p>${escape([r.brief.service, r.brief.budget].filter(Boolean).join(" · "))}</p>
      <div class="body">${escape(r.brief.message)}</div></details></article>`
      )
      .join("");
    const older =
      rows.length === 25
        ? `<a href="?before=${Number(rows[24].cursor)}">Older submissions</a>`
        : "";
    return new Response(
      `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
      <title>Lead reply review</title><style>
      body{font:16px/1.5 system-ui,sans-serif;color:#20262c;background:#f5f5f1;margin:0}
      main{max-width:47rem;margin:auto;padding:2rem 1rem}article{background:white;border:1px solid #daddd7;border-radius:12px;padding:1.5rem;margin:1rem 0;overflow-wrap:anywhere}
      h2,h3{margin-bottom:.25rem}h3,.meta,details{font-size:.88rem}.meta{color:#495560}p{margin:.5rem 0 1rem}.body{white-space:pre-wrap}details{margin-top:1.5rem}a{color:#18523d}
      </style><main><h1>Lead reply review</h1><p>Project briefs and email status. <a href="/private/lead-review">Refresh inbox</a></p>
      ${cards || "<p>No submissions yet.</p>"}${older}</main></html>`,
      { headers: { ...headers, "Content-Type": "text/html; charset=utf-8" } }
    );
  } catch {
    return new Response(
      "The review inbox is unavailable. Refresh to try again.",
      { status: 503, headers }
    );
  }
}
