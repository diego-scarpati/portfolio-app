import { DurableObject } from "cloudflare:workers";
import { cleanBrief, notification, validId } from "../src/lib/leads/brief.mjs";
import { Inbox } from "./inbox.mjs";
import { draftReply } from "./openai.mjs";

export class LeadInbox extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    const owner = env.CONTACT_EMAIL || "diegoscarpati13@gmail.com";
    const send = async (key, email) => {
      const response = await fetch("https://api.resend.com/emails", {
        method: "POST",
        redirect: "manual",
        signal: AbortSignal.timeout(10000),
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          "Content-Type": "application/json",
          "Idempotency-Key": key,
        },
        body: JSON.stringify(email),
      });
      if (!response.ok) throw new Error(`resend_http_${response.status}`);
    };
    const notify = (id, brief) =>
      send(`brief/${id}`, { ...notification(brief, owner), reply_to: brief.email });
    const visitor = {
      enabled: Boolean(env.LEAD_REPLY_FROM && env.OPENAI_API_KEY),
      generate: (brief) => draftReply(brief, env),
      send: (kind, id, brief, draft) =>
        send(`visitor-${kind}/${id}`, {
          from: env.LEAD_REPLY_FROM,
          to: brief.email,
          reply_to: owner,
          headers: { "Auto-Submitted": "auto-generated" },
          subject: kind === "receipt" ? "I received your project brief" : draft.subject,
          text:
            kind === "receipt"
              ? `Hi ${brief.name.split(/\s/u)[0]},\n\nThanks for thinking of me for your project. I’ve received your brief and look forward to reading it. I’ll get back to you personally within 24 hours.\n\nAll the best,\nDiego`
              : draft.body,
        }),
    };
    this.inbox = new Inbox(ctx.storage, notify, undefined, Date.now, visitor);
  }

  async fetch(request) {
    if (request.method === "GET") {
      const before =
        Number(new URL(request.url).searchParams.get("before")) ||
        Number.MAX_SAFE_INTEGER;
      return Response.json(this.inbox.list(before), {
        headers: { "Cache-Control": "no-store" },
      });
    }
    const { id, data } = await request.json();
    const brief = cleanBrief(data);
    if (!validId(id) || !brief || data.honeypot)
      return new Response(null, { status: 400 });
    return new Response(null, { status: await this.inbox.enqueue(id, brief) });
  }

  alarm() {
    return this.inbox.alarm();
  }
}

const worker = {
  async fetch(request, env) {
    if (
      new URL(request.url).pathname !== "/inbox" ||
      !["GET", "POST"].includes(request.method)
    )
      return new Response(null, { status: 404 });
    const key = request.method === "GET" ? env.READ_KEY : env.INGEST_KEY;
    if (!key || request.headers.get("Authorization") !== `Bearer ${key}`)
      return new Response(null, { status: 401 });
    return env.INBOX.getByName("portfolio").fetch(request);
  },
};

export default worker;
