/* eslint @typescript-eslint/no-require-imports: "off" -- Resolve the temporary emulator install via CommonJS NODE_PATH. */
// Local smoke fixture. Every outbound Worker request terminates in this process.
const { Miniflare } = require("miniflare");
const { resolve } = require("node:path");
const assert = require("node:assert/strict");
const { randomUUID } = require("node:crypto");

(async () => {
  let notifications = 0;
  const mf = new Miniflare({
    host: "127.0.0.1",
    port: 8794,
    modules: true,
    modulesRoot: resolve("."),
    scriptPath: resolve("lead-review/worker.mjs"),
    compatibilityDate: "2026-06-01",
    durableObjects: { INBOX: { className: "LeadInbox", useSQLite: true } },
    bindings: {
      INGEST_KEY: "test-ingest",
      READ_KEY: "test-read",
      RESEND_API_KEY: "stub",
      CONTACT_EMAIL: "owner@example.invalid",
    },
    outboundService: async (request) => {
      assert.equal(request.url, "https://api.resend.com/emails");
      const item = await request.json();
      assert.equal(item.to, "owner@example.invalid");
      assert.equal(item.from, "Portfolio Contact <onboarding@resend.dev>");
      assert.match(item.subject, /^New project brief from/);
      assert.match(request.headers.get("Idempotency-Key"), /^brief\//);
      notifications++;
      return Response.json({ id: "stub-notification" });
    },
  });
  try {
    await mf.ready;
    const id = randomUUID();
    const data = {
      name: "Avery Example",
      email: "avery@example.invalid",
      company: "Aster Studio",
      service: "Web App",
      budget: "$1,000–$3,000",
      message: "Our ceramics classes need a waitlist when a session fills up.",
    };
    const post = () =>
      mf.dispatchFetch("http://localhost/inbox", {
        method: "POST",
        headers: { Authorization: "Bearer test-ingest" },
        body: JSON.stringify({ id, data }),
      });
    assert.equal((await post()).status, 201);
    assert.equal((await post()).status, 200);
    const list = async () =>
      (
        await mf.dispatchFetch("http://localhost/inbox", {
          headers: { Authorization: "Bearer test-read" },
        })
      ).json();
    let [item] = await list();
    assert.equal(item.due - item.queued, 420000);
    assert.equal(item.status, "queued");
    for (
      let poll = 0;
      poll < 20 && ["queued", "processing"].includes(item.mailStatus);
      poll++
    ) {
      await new Promise((done) => setTimeout(done, 100));
      [item] = await list();
    }
    assert.equal(item.mailStatus, "ready");
    console.log("Queued. Waiting for the real seven-minute alarm on loopback.");
    while (Date.now() < item.due + 30000 && item.status !== "ready") {
      await new Promise((done) => setTimeout(done, 1000));
      [item] = await list();
    }
    assert.equal(item.status, "ready");
    assert.ok(item.started >= item.due);
    assert.equal((await list()).length, 1);
    assert.equal(notifications, 1);
    console.log(
      "Ready after",
      item.started - item.queued,
      "ms; one review and one stub notification."
    );
    if (process.argv.includes("--preview"))
      await new Promise((done) => process.once("SIGINT", done));
  } finally {
    await mf.dispose();
  }
})().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
