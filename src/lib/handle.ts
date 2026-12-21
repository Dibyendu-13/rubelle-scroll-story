import "server-only";
import { NextResponse } from "next/server";
import { DbNotConfigured } from "./mongo";
import type { Result } from "./validate";

/**
 * Shared POST handling: size limit, JSON parse, honeypot, validation, save, and errors the visitor can act on.
 * `save` returns the fields to send back on success.
 */
export async function handlePost<T>(
  req: Request,
  check: (b: Record<string, unknown>) => Result<T>,
  save: (value: T) => Promise<Record<string, unknown>>,
) {
  try {
    const text = await req.text();
    if (text.length > 20_000) return NextResponse.json({ error: "That's too much to send in one go." }, { status: 413 });
    let body: Record<string, unknown>;
    try {
      body = JSON.parse(text) as Record<string, unknown>;
    } catch {
      return NextResponse.json({ error: "Something went wrong sending the form. Reload the page and try again." }, { status: 400 });
    }
    // Hidden field that people never see; bots fill it in. Pretend success, save nothing.
    if (typeof body.company === "string" && body.company !== "") return NextResponse.json({ ok: true });

    const r = check(body);
    if (!r.ok) return NextResponse.json({ error: r.error }, { status: 422 });
    const extra = await save(r.value);
    return NextResponse.json({ ok: true, ...extra }, { status: 201 });
  } catch (err) {
    if (err instanceof DbNotConfigured) {
      console.error("[rubelle] MONGODB_URL is missing; set it in .env (local) or Netlify environment variables.");
      return NextResponse.json({ error: "We can't take this right now: the site isn't connected to its database yet." }, { status: 503 });
    }
    console.error("[rubelle] save failed:", err);
    return NextResponse.json({ error: "We couldn't save that just now. Try again in a minute." }, { status: 500 });
  }
}
