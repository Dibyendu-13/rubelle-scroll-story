import { useNavigate, useSearchParams } from "react-router";
import { FLAVOURS, SHOP, formatPrice } from "../catalog";
import { Swatch } from "../ui/Swatch";
import { useBag } from "../ui/bag";
import { PageLayout } from "../ui/PageLayout";
import { Tabs } from "../ui/Tabs";

export default function Shop() {
  const [params, setParams] = useSearchParams();
  const active = SHOP.some((t) => t.id === params.get("tab")) ? params.get("tab")! : SHOP[0]!.id;
  const bag = useBag();
  const navigate = useNavigate();

  const requestOrder = () => {
    const lines = bag.lines.map((l) => `${l.qty} × ${l.item.name} (${formatPrice(l.item.price * l.qty)})`);
    navigate("/contact", {
      state: { topic: "order", message: `I'd like to order:\n${lines.join("\n")}\n\nTotal: ${formatPrice(bag.total)}` },
    });
  };

  return (
    <PageLayout title="Shop">
      <section className="pg-hero pg-dark pg-shop-hero">
        <div className="pg-wrap pg-shop-head">
          <div>
            <h1 className="serif pg-h1">SHOP</h1>
            <p className="pg-lead">Slices, whole cakes and gift boxes. Order by 6 pm for same-day pickup or delivery.</p>
          </div>
          <ul className="pg-shelf" aria-label="Flavours">
            {FLAVOURS.map((f) => (
              <li key={f.id}>
                <Swatch colors={f.swatch} size={84} />
                <span>{f.name}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>
      <section className="pg-cream">
        <div className="pg-wrap pg-shop">
          <div>
            <Tabs tabs={SHOP} active={active} label="Shop categories" onChange={(id) => setParams({ tab: id }, { replace: true })}>
              {(tab) => (
                <ul className="pg-products">
                  {tab.items.map((it) => {
                    const qty = bag.lines.find((l) => l.item.id === it.id)?.qty ?? 0;
                    return (
                      <li key={it.id} className="pg-product">
                        <div>
                          <h3 className="serif">{it.name}</h3>
                          <p>{it.desc}</p>
                        </div>
                        <div className="pg-product-buy">
                          <span className="pg-price">{formatPrice(it.price)}</span>
                          {qty > 0 ? (
                            <div className="pg-qty" role="group" aria-label={`${it.name} quantity`}>
                              <button type="button" onClick={() => bag.remove(it.id)} aria-label={`Remove one ${it.name}`}>
                                −
                              </button>
                              <span aria-live="polite">{qty}</span>
                              <button type="button" onClick={() => bag.add(it.id)} aria-label={`Add one ${it.name}`}>
                                +
                              </button>
                            </div>
                          ) : (
                            <button type="button" className="pill pill-dark" onClick={() => bag.add(it.id)}>
                              Add to bag
                            </button>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Tabs>
          </div>

          <aside id="bag" className="pg-bag" aria-labelledby="bag-h">
            <h2 id="bag-h" className="serif">
              Your bag
            </h2>
            {bag.lines.length === 0 ? (
              <p className="pg-muted">Nothing here yet. Add a shortcake to start an order.</p>
            ) : (
              <>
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
                <button type="button" className="pill pill-dark pg-wide" onClick={requestOrder}>
                  Request this order
                </button>
                <button type="button" className="pg-link pg-clear" onClick={bag.clear}>
                  Empty the bag
                </button>
              </>
            )}
          </aside>
        </div>
      </section>
    </PageLayout>
  );
}
