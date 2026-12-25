// Fixed event names only. Never include queries, model selections or usage.
export function trackAction(action: "share" | "csv" | "sponsor") {
  void fetch("/events/" + action, {
    method: "POST",
    credentials: "omit",
    referrerPolicy: "no-referrer",
    keepalive: true,
  }).catch(() => undefined);
}
