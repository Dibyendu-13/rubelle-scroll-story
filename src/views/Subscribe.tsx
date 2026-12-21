"use client";

import { useState, type FormEvent } from "react";
import { postJson } from "@/lib/api";
import { checkSubscription } from "@/lib/validate";
import { useTabParam } from "@/ui/useTabParam";
import { FLAVOURS, PLANS } from "@/catalog";
import { Swatch } from "@/ui/Swatch";

import { PageLayout } from "@/ui/PageLayout";
import { Tabs } from "@/ui/Tabs";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export default function Subscribe() {
  const [active, setActive] = useTabParam("plan", PLANS.map((p) => p.id));
  const plan = PLANS.find((p) => p.id === active)!;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fields = { name, email, plan: plan.id };
    const r = checkSubscription(fields);
    if (!r.ok) return setError(r.error);
    setError("");
    setSending(true);
    try {
      await postJson("/api/subscriptions", { ...fields, company: new FormData(e.currentTarget).get("company") });
      setDone(`${plan.label} plan for ${email}`);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setSending(false);
    }
  };

  return (
    <PageLayout title="Subscribe">
      <section className="pg-hero pg-dark pg-sub-hero">
        <div className="pg-wrap pg-sub-head">
          <div>
            <h1 className="serif pg-h1">A YEAR OF FLAVOURS</h1>
            <p className="pg-lead">Subscribe and a box of the month's flavour arrives at your door. Here's what the year looks like.</p>
          </div>
          <ol className="pg-year" aria-label="Flavour of each month">
            {MONTHS.map((m, i) => {
              const f = FLAVOURS[i % FLAVOURS.length]!;
              return (
                <li key={m}>
                  <Swatch colors={f.swatch} size={44} />
                  <span className="pg-year-m">{m}</span>
                  <span className="pg-year-f">{f.name}</span>
                </li>
              );
            })}
          </ol>
        </div>
      </section>
      <section className="pg-cream">
        <div className="pg-wrap pg-split">
          <Tabs tabs={PLANS} active={active} label="Plans" onChange={setActive}>
            {(p) => (
              <div className="pg-plan">
                <p className="serif pg-plan-price">{p.price}</p>
                <p>{p.summary}</p>
                <ul>
                  {p.includes.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </div>
            )}
          </Tabs>

          <div className="pg-form-card">
            {done ? (
              <div role="status">
                <h2 className="serif">You're subscribed.</h2>
                <p>{done}. Your first box goes out on the first Friday of next month.</p>
                <button type="button" className="pg-link" onClick={() => setDone(null)}>
                  Subscribe someone else
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h2 className="serif">Start the {plan.label.toLowerCase()} plan</h2>
                <input className="pg-honey" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                <label>
                  Name
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </label>
                <label>
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </label>
                {error ? (
                  <p className="pg-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="pill pill-dark pg-wide" disabled={sending}>
                  {sending ? "Subscribing…" : `Subscribe for ${plan.price}`}
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
