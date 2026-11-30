export function reviewBackend(
  read: boolean,
  options: RequestInit,
  before?: string
) {
  const endpoint = process.env.LEAD_REVIEW_URL;
  const key = read
    ? process.env.LEAD_REVIEW_READ_KEY
    : process.env.LEAD_REVIEW_INGEST_KEY;
  if (!endpoint || !key) throw new Error("Review configuration missing");
  const url = new URL("/inbox", endpoint);
  if (
    url.protocol !== "https:" &&
    !(process.env.NODE_ENV !== "production" && url.hostname === "127.0.0.1")
  )
    throw new Error("Review transport unavailable");
  if (before) url.searchParams.set("before", before);
  return fetch(url, {
    ...options,
    headers: {
      Authorization: `Bearer ${key}`,
      "Content-Type": "application/json",
    },
    cache: "no-store",
    redirect: "error",
    signal: AbortSignal.timeout(15000),
  });
}
