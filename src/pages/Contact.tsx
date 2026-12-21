import { useState, type FormEvent } from "react";
import { useLocation } from "react-router";
import { sendNetlifyForm } from "../netlifyForm";
import { PageLayout } from "../ui/PageLayout";

const FAQ = [
  { q: "Do you deliver?", a: "Yes, within the city, every day from noon to 9 pm. Delivery is free on orders over ₹1,500." },
  { q: "How long do the cakes keep?", a: "Two days in the fridge. Keep the coulis jar separate and pour just before serving." },
  { q: "Can I order a custom cake?", a: "Yes, with three days' notice. Tell us the size, flavour and date in the form." },
  { q: "Are there eggless options?", a: "The shortcake and the dark chocolate pour can be made eggless on request." },
];

const emailOk = (v: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Contact() {
  const location = useLocation();
  const prefill = (location.state ?? {}) as { topic?: string; message?: string };
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [topic, setTopic] = useState(prefill.topic ?? "question");
  const [message, setMessage] = useState(prefill.message ?? "");
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const [sending, setSending] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError("Enter your name.");
    if (!emailOk(email)) return setError("Enter a valid email address, like name@example.com.");
    if (message.trim().length < 5) return setError("Write a message so we know how to help.");
    setError("");
    setSending(true);
    try {
      await sendNetlifyForm("contact", { name, email, topic, message });
      setSent(true);
    } catch {
      setError("Your message didn't send. Check your connection and try again, or email hello@rubelle.example.");
    } finally {
      setSending(false);
    }
  };

  return (
    <PageLayout title="Contact">
      <section className="pg-hero pg-contact-hero">
        <div className="pg-wrap pg-contact-head">
          <h1 className="serif pg-h1">Come by, or write to us.</h1>
          <dl className="pg-contact-list">
            <div>
              <dt>Email</dt>
              <dd className="serif">
                <a href="mailto:hello@rubelle.example">hello@rubelle.example</a>
              </dd>
            </div>
            <div>
              <dt>Kitchen</dt>
              <dd className="serif">Park Street, Kolkata</dd>
            </div>
            <div>
              <dt>Open</dt>
              <dd className="serif">Daily, 11 am – 11 pm</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd className="serif">Noon – 9 pm, across the city</dd>
            </div>
          </dl>
        </div>
      </section>
      <section className="pg-cream">
        <div className="pg-wrap pg-split">
          <div className="pg-form-card">
            {sent ? (
              <div role="status">
                <h2 className="serif">Message received.</h2>
                <p>Thanks, {name}. We reply within a day to {email}.</p>
                <button type="button" className="pg-link" onClick={() => setSent(false)}>
                  Send another message
                </button>
              </div>
            ) : (
              <form onSubmit={submit} noValidate>
                <h2 className="serif">Write to us</h2>
                <label>
                  Name
                  <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                </label>
                <label>
                  Email
                  <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                </label>
                <label>
                  Topic
                  <select value={topic} onChange={(e) => setTopic(e.target.value)}>
                    <option value="question">A question</option>
                    <option value="order">An order</option>
                    <option value="custom">A custom cake</option>
                    <option value="other">Something else</option>
                  </select>
                </label>
                <label>
                  Message
                  <textarea rows={6} value={message} onChange={(e) => setMessage(e.target.value)} />
                </label>
                {error ? (
                  <p className="pg-error" role="alert">
                    {error}
                  </p>
                ) : null}
                <button type="submit" className="pill pill-dark pg-wide" disabled={sending}>
                  {sending ? "Sending…" : "Send message"}
                </button>
              </form>
            )}
          </div>
          <div>
            <h2 className="serif pg-h3">Visit</h2>
            <p>
              Rubelle Dessert House
              <br />
              Open daily, 11 am to 11 pm
            </p>
            <h2 className="serif pg-h3 pg-gap">Questions people ask</h2>
            <div className="pg-faq">
              {FAQ.map((f) => (
                <details key={f.q}>
                  <summary>{f.q}</summary>
                  <p>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
