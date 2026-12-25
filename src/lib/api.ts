/** The request got no answer, so we can't tell whether the server saw it. */
export class NoAnswerError extends Error {}

/** POST JSON to one of the site's API routes. Throws with a message fit to show the visitor. */
export async function postJson<T = Record<string, unknown>>(url: string, body: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new NoAnswerError("You seem to be offline. Check your connection and try again.");
  }
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) throw new Error(data.error ?? "Something went wrong. Try again in a minute.");
  return data;
}
