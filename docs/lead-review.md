# Reviewing project enquiries

Open `/private/lead-review` on the portfolio and sign in as `diego`. Each item shows the original brief, the reply text when ready, and the status of the owner notification, visitor receipt and tailored email.

## Data and providers

The Cloudflare Worker stores the brief, generated reply and job status in its SQLite-backed Durable Object. When visitor emails are enabled, the Worker sends the selected service and free-text project description to the OpenAI Responses API with `store: false`. The form’s recipient address stays in the Worker and Resend. Resend sends the owner notification and visitor emails. Replies to either visitor email go to the configured owner mailbox. Usage counts toward the respective Cloudflare, OpenAI and Resend accounts.

## Configuration

| Location | Setting | Purpose |
| --- | --- | --- |
| Worker | `INGEST_KEY` | Random secret accepted only for adding submissions |
| Worker | `READ_KEY` | Separate random secret for listing reviews |
| Worker | `RESEND_API_KEY`, `CONTACT_EMAIL` | Send-only Resend credential and Diego’s existing notification mailbox |
| Worker | `OPENAI_API_KEY` | OpenAI API project key for tailored replies |
| Worker | `OPENAI_MODEL` | Optional Responses API model override. Defaults to `gpt-4o-mini`. |
| Worker | `LEAD_REPLY_FROM` | Visitor email sender on a Resend-verified domain, for example `Diego Scarpati <contact@your-domain.example>` |
| Portfolio server | `LEAD_REVIEW_INGEST_KEY`, `LEAD_REVIEW_READ_KEY` | Matching server-only Worker credentials |
| Portfolio server | `LEAD_REVIEW_PASSWORD` | Long random password for Diego’s review page over HTTPS |
| Portfolio server | `LEAD_REVIEW_URL` | HTTPS Worker origin. Set once the Worker and private page credentials are ready. |

Store API keys in the Worker’s secret store. With both `OPENAI_API_KEY` and `LEAD_REPLY_FROM` configured, new submissions enter the visitor email workflow. With either setting unset, new submissions use the existing review-draft workflow. A submission already in the queue keeps its original workflow. With `LEAD_REVIEW_URL` unset on the portfolio server, the existing direct owner notification applies.

## Delivery and failures

The browser reuses the submission ID when it retries the same payload. The queue schedules the owner notification and visitor receipt immediately and starts drafting seven minutes after submission. Once the model output passes validation, the Worker saves the reply and queues its delivery in the same transaction. Cloud scheduling and provider retries can add latency.

A started job persists a recovery deadline before external work. Transient failures retry after 30, 60, 120 and 240 seconds. Each of the three emails has its own stable Resend idempotency key. Delivery retries reuse the saved subject and body, and email jobs expire within the provider’s 24-hour deduplication window. For a send with an unconfirmed result, check Resend before manually resending. [Resend idempotency](https://resend.com/docs/dashboard/emails/idempotency-keys)

If OpenAI generation fails or the reply needs review, the original brief stays available for personal follow-up. Visitor emails are limited to two submissions per recipient and 30 total per rolling hour. Submissions over those limits still generate a private review draft and an owner notification.

## Local checks

From the repo root, use Node 22.13+ for the SQLite tests.

```sh
node --test lead-review/test/inbox.test.mjs
npx tsc --noEmit
```

For the real seven-minute smoke test, install the local Cloudflare emulator in a temporary directory. All outbound Worker HTTP requests are intercepted by the test. The fixture asserts a single owner notification, duplicate handling, a real alarm and a single ready review. Add `--preview` to leave the synthetic inbox on loopback for inspection after completion.

```sh
npm install --prefix /tmp/portfolio-review-runtime miniflare@4.20260730.0
NODE_PATH=/tmp/portfolio-review-runtime/node_modules node lead-review/test/emulator.cjs --preview
```

In a second terminal, while the fixture is running:

```sh
LEAD_REVIEW_URL=http://127.0.0.1:8794 \
LEAD_REVIEW_PASSWORD=local-preview \
LEAD_REVIEW_INGEST_KEY=test-ingest \
LEAD_REVIEW_READ_KEY=test-read \
npm run dev -- --webpack --hostname 127.0.0.1 --port 4399
```

Open `http://127.0.0.1:4399/private/lead-review` and sign in with `diego` and `local-preview`. These are synthetic fixture credentials. Use Ctrl+C in both terminals when finished.
