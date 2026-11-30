import { suggest } from "./reply.mjs";

export const delay = 7 * 60_000;
const lease = 60_000;
const maxAttempts = 5;
const mailWindow = 23 * 3600_000;
const terminalReasons = new Set([
  "notification_window_expired",
  "visitor_mail_window_expired",
  "reply_requires_review",
  "automation_unconfigured",
]);

// All mutations between awaits run on the single inbox object's SQLite connection.
export class Inbox {
  constructor(storage, notify, generate = suggest, clock = Date.now, visitor = null) {
    this.storage = storage;
    this.sql = storage.sql;
    this.notify = notify;
    this.generate = generate;
    this.now = clock;
    this.visitor = visitor;
    this.sql.exec(`CREATE TABLE IF NOT EXISTS leads (
      id TEXT PRIMARY KEY, brief TEXT NOT NULL, queued INTEGER NOT NULL,
      subject TEXT, body TEXT)`);
    this.sql.exec(`CREATE TABLE IF NOT EXISTS jobs (
      id TEXT, kind TEXT, status TEXT, next INTEGER, started INTEGER, finished INTEGER,
      attempts INTEGER DEFAULT 0, reason TEXT, PRIMARY KEY(id, kind))`);
    this.sql.exec(
      "CREATE INDEX IF NOT EXISTS wake ON jobs(next) WHERE next IS NOT NULL"
    );
    this.sql.exec("CREATE INDEX IF NOT EXISTS leads_queued ON leads(queued)");
  }

  async enqueue(id, brief) {
    const serialized = JSON.stringify(brief);
    const [prior] = this.sql.exec("SELECT brief FROM leads WHERE id=?", id);
    if (prior) {
      await this.schedule();
      return prior.brief === serialized ? 200 : 409;
    }
    const now = this.now();
    this.storage.transactionSync(() => {
      this.sql.exec(
        "INSERT INTO leads(id, brief, queued) VALUES(?,?,?)",
        id,
        serialized,
        now
      );
      for (const kind of ["notification", "reply"]) {
        this.sql.exec(
          "INSERT INTO jobs(id,kind,status,next) VALUES(?,?,'queued',?)",
          id,
          kind,
          now + (kind === "reply" ? delay : 0)
        );
      }
      if (this.visitor?.enabled) {
        const [recent] = this.sql.exec(
          `SELECT COUNT(*) AS total,
            COUNT(CASE WHEN lower(json_extract(l.brief,'$.email'))=? THEN 1 END) AS recipient
          FROM leads l JOIN jobs j ON l.id=j.id AND j.kind='receipt'
          WHERE l.queued>? AND j.status!='skipped'`,
          brief.email.toLowerCase(),
          now - 3600_000
        );
        const limited = recent.total >= 30 || recent.recipient >= 2;
        this.sql.exec(
          "INSERT INTO jobs(id,kind,status,next,reason) VALUES(?,'receipt',?,?,?)",
          id,
          limited ? "skipped" : "queued",
          limited ? null : now,
          limited ? "visitor_rate_limited" : null
        );
      }
    });
    await this.storage.setAlarm(now);
    return 201;
  }

  list(before) {
    return [
      ...this.sql.exec(
        `SELECT l.rowid AS cursor,l.id,l.brief,l.queued,l.subject,l.body,
      r.status,r.started,r.finished,r.attempts,r.reason,r.next,
      n.status AS mailStatus,n.reason AS mailReason,
      a.status AS receiptStatus,a.reason AS receiptReason,
      d.status AS deliveryStatus,d.reason AS deliveryReason FROM leads l
      JOIN jobs r ON r.id=l.id AND r.kind='reply'
      JOIN jobs n ON n.id=l.id AND n.kind='notification'
      LEFT JOIN jobs a ON a.id=l.id AND a.kind='receipt'
      LEFT JOIN jobs d ON d.id=l.id AND d.kind='delivery'
      WHERE l.rowid < ? ORDER BY l.rowid DESC LIMIT 25`,
        before
      ),
    ].map((row) => ({
      ...row,
      brief: JSON.parse(row.brief),
      due: row.queued + delay,
    }));
  }

  async schedule() {
    const [row] = this.sql.exec(
      "SELECT MIN(next) AS next FROM jobs WHERE next IS NOT NULL"
    );
    if (row.next !== null) await this.storage.setAlarm(row.next);
  }

  async alarm() {
    const now = this.now();
    const [job] = this.sql.exec(
      `SELECT j.*,l.brief,l.queued,l.subject,l.body,
        (SELECT a.status FROM jobs a WHERE a.id=j.id AND a.kind='receipt') AS receiptStatus
      FROM jobs j JOIN leads l USING(id)
      WHERE next<=? ORDER BY next LIMIT 1`,
      now
    );
    if (!job) return this.schedule();
    const { id, kind } = job;
    const autoReply =
      kind === "reply" && job.receiptStatus && job.receiptStatus !== "skipped";
    const attempt = job.attempts + 1;
    this.sql.exec(
      `UPDATE jobs SET status='processing',started=COALESCE(started,?),
      attempts=?,next=? WHERE id=? AND kind=?`,
      now,
      attempt,
      now + lease,
      id,
      kind
    );
    await this.schedule(); // Persist a wake-up before crossing the network.
    try {
      if (attempt > maxAttempts) throw new Error("interrupted");
      const brief = JSON.parse(job.brief);
      let reply;
      if (kind === "notification") {
        if (now - job.queued >= mailWindow)
          throw new Error("notification_window_expired");
        await this.notify(id, brief);
      } else if (kind === "reply" && !autoReply) {
        reply = await this.generate(brief);
      } else {
        if (!this.visitor?.enabled) throw new Error("automation_unconfigured");
        if (now - job.queued >= mailWindow)
          throw new Error("visitor_mail_window_expired");
        if (autoReply) reply = await this.visitor.generate(brief);
        else await this.visitor.send(kind, id, brief, job);
      }
      this.storage.transactionSync(() => {
        if (reply)
          this.sql.exec(
            "UPDATE leads SET subject=?,body=? WHERE id=?",
            reply.subject,
            reply.body,
            id
          );
        if (autoReply)
          this.sql.exec(
            "INSERT INTO jobs(id,kind,status,next) VALUES(?,'delivery','queued',?)",
            id,
            this.now()
          );
        this.sql.exec(
          "UPDATE jobs SET status='ready',finished=?,next=NULL,reason=NULL WHERE id=? AND kind=?",
          this.now(),
          id,
          kind
        );
      });
    } catch (error) {
      const message = error?.message;
      const reason =
        terminalReasons.has(message) ||
        /^(?:(?:resend_http_|openai_http_)[1-5]\d\d|interrupted)$/.test(message)
          ? message
          : kind === "notification"
            ? "notification_delivery_unconfirmed"
            : kind === "reply"
              ? autoReply
                ? "reply_generation_failed"
                : "reply_formatting_failed"
              : "visitor_delivery_unconfirmed";
      const failed =
        attempt >= maxAttempts ||
        terminalReasons.has(reason) ||
        /^openai_http_4(?!08$|09$|29$)\d\d$/.test(reason);
      this.sql.exec(
        "UPDATE jobs SET status=?,reason=?,next=?,finished=? WHERE id=? AND kind=?",
        failed ? "failed" : "retrying",
        reason,
        failed ? null : this.now() + 30_000 * 2 ** (attempt - 1),
        failed ? this.now() : null,
        id,
        kind
      );
    }
    await this.schedule();
  }
}
