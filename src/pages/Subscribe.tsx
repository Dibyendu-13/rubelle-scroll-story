import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router";
import { FLAVOURS, PLANS } from "../catalog";
import { Swatch } from "../ui/Swatch";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
import { sendNetlifyForm } from "../netlifyForm";
import { PageLayout } from "../ui/PageLayout";
import { Tabs } from "../ui/Tabs";

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Subscribe() {
  const [params, setParams] = useSearchParams();
  const active = PLANS.some((p) => p.id === params.get("plan")) ? params.get("plan")! : PLANS[0]!.id;
  const plan = PLANS.find((p) => p.id === active)!;
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [done, setDone] = useState<string | null>(null);

  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your name.");
    if (!emailOk(email)) return setError("Enter a valid email address, like name@example.com.");
    setError("");
    setSending(true);
    try {
      await sendNetlifyForm("subscribe", { name, email, plan: `${plan.label} (${plan.price})` });
      setDone(`${plan.label} plan for ${email}`);
    } catch {
      setError("Your signup didn't go through. Check your connection and try again.");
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
          <Tabs tabs={PLANS} active={active} label="Plans" onChange={(id) => setParams({ plan: id }, { replace: true })}>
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
