"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { formatPrice } from "@/catalog";
import { NoAnswerError, postJson } from "@/lib/api";
import { checkOrder } from "@/lib/validate";
import { useOnline } from "@/pwa/useOnline";
import { useBag } from "@/ui/bag";
import { PageLayout } from "@/ui/PageLayout";

interface Placed {
  orderNo: string;
  total: number;
  name: string;
  email: string;
  fulfilment: "pickup" | "delivery";
}

export default function Checkout() {
  const bag = useBag();
  const online = useOnline();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [fulfilment, setFulfilment] = useState<"pickup" | "delivery">("pickup");
  const [address, setAddress] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [placed, setPlaced] = useState<Placed | null>(null);

  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!navigator.onLine) return; // the offline notice is already showing; nothing is sent
    const items = bag.lines.map((l) => ({ id: l.item.id, qty: l.qty }));
    const fields = { name, email, phone, fulfilment, address, note, items };
    const r = checkOrder(fields);
    if (!r.ok) return setError(r.error);
    setError("");
    setSending(true);
    try {
      const res = await postJson<{ orderNo: string; total: number }>("/api/orders", {
        ...fields,
        company: new FormData(e.currentTarget).get("company"),
      });
      setPlaced({ orderNo: res.orderNo, total: res.total, name, email, fulfilment });
      bag.clear();
      window.scrollTo({ top: 0 });
    } catch (err) {
      setError(
        err instanceof NoAnswerError
          ? "The connection dropped, so we can't confirm your order. Your bag is still here. Check your connection and try again."
          : (err as Error).message,
      );
    } finally {
      setSending(false);
    }
  };

  return (
    <PageLayout title="Checkout">
      <section className="pg-cream pg-checkout">
        <div className="pg-wrap">
          {placed ? (
            <div className="pg-receipt" role="status">
              <p className="pg-receipt-k">Order placed</p>
              <h1 className="serif pg-receipt-no">{placed.orderNo}</h1>
              <p>
                Thanks, {placed.name}. Your order for {formatPrice(placed.total)} is with the kitchen. We'll call to confirm{" "}
                {placed.fulfilment === "delivery" ? "the delivery time" : "a pickup time"} and send details to {placed.email}.
              </p>
              <p className="pg-muted">Payment is taken on {placed.fulfilment === "delivery" ? "delivery" : "pickup"}.</p>
              <div className="pg-actions">
                <Link href="/shop" className="pill pill-dark">
                  Back to the shop
                </Link>
                <Link href="/" className="pill pill-quiet-dark">
                  Back to the story
                </Link>
              </div>
            </div>
          ) : bag.lines.length === 0 ? (
            <div className="pg-receipt">
              <h1 className="serif pg-h2">Your bag is empty</h1>
              <p>Add a shortcake or a gift box, then come back here to place the order.</p>
              <div className="pg-actions">
                <Link href="/shop" className="pill pill-dark">
                  Go to the shop
                </Link>
              </div>
            </div>
          ) : (
            <div className="pg-checkout-grid">
              <div className="pg-form-card">
                <h1 className="serif pg-checkout-h">Checkout</h1>
                <form onSubmit={submit} noValidate>
                  <input className="pg-honey" name="company" tabIndex={-1} autoComplete="off" aria-hidden="true" />
                  <label>
                    Name
                    <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" />
                  </label>
                  <div className="pg-two">
                    <label>
                      Email
                      <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
                    </label>
                    <label>
                      Mobile
                      <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} autoComplete="tel" inputMode="tel" placeholder="98765 43210" />
                    </label>
                  </div>
                  <fieldset className="pg-choice">
                    <legend>How do you want it?</legend>
                    <label>
                      <input type="radio" name="fulfilment" checked={fulfilment === "pickup"} onChange={() => setFulfilment("pickup")} />
                      Pick up from the kitchen
                    </label>
                    <label>
                      <input type="radio" name="fulfilment" checked={fulfilment === "delivery"} onChange={() => setFulfilment("delivery")} />
                      Deliver to me
                    </label>
                  </fieldset>
                  {fulfilment === "delivery" ? (
                    <label>
                      Delivery address
                      <textarea rows={3} value={address} onChange={(e) => setAddress(e.target.value)} autoComplete="street-address" />
                    </label>
                  ) : null}
                  <label>
                    Note for the kitchen <span className="pg-muted">(optional)</span>
                    <textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder="A message for the card, an eggless request…" />
                  </label>
                  {error ? (
                    <p className="pg-error" role="alert">
                      {error}
                    </p>
                  ) : null}
                  <div role="status">
                    {online || sending ? null : (
                      <p className="pg-offline">
                        <strong>You're offline. No order has been placed.</strong> Your bag is saved on this device. Reconnect,
                        then place the order.
                      </p>
                    )}
                  </div>
                  <button type="submit" className="pill pill-dark pg-wide" disabled={sending || !online}>
                    {sending ? "Placing order…" : online ? `Place order · ${formatPrice(bag.total)}` : "Reconnect to place the order"}
                  </button>
                  <p className="pg-muted pg-small">You pay on pickup or delivery. Nothing is charged online.</p>
                </form>
              </div>
              <aside className="pg-bag pg-summary" aria-labelledby="sum-h">
                <h2 id="sum-h" className="serif">
                  Your order
                </h2>
                <ul>
                  {bag.lines.map((l) => (
                    <li key={l.item.id}>
                      <span>
                        {l.qty} × {l.item.name}
                      </span>
                      <span>{formatPrice(l.qty * l.item.price)}</span>
                    </li>
                  ))}
                </ul>
                <p className="pg-bag-total">
                  <span>Total</span>
                  <span>{formatPrice(bag.total)}</span>
                </p>
                <Link href="/shop#bag" className="pg-link">
                  Change the order
                </Link>
              </aside>
            </div>
          )}
        </div>
      </section>
    </PageLayout>
  );
}
