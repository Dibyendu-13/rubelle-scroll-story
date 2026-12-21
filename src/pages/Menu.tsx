import { useSearchParams } from "react-router";
import { MENU, formatPrice } from "../catalog";
import { PageLayout } from "../ui/PageLayout";
import { Tabs } from "../ui/Tabs";

export default function Menu() {
  const [params, setParams] = useSearchParams();
  const active = MENU.some((t) => t.id === params.get("tab")) ? params.get("tab")! : MENU[0]!.id;
  return (
    <PageLayout title="Menu">
      <section className="pg-cream pg-menu-page">
        <div className="pg-wrap pg-menu-card">
          <header className="pg-menu-head">
            <p className="serif pg-menu-house">Rubelle</p>
            <h1 className="serif pg-menu-title">The Menu</h1>
            <p className="pg-menu-hours">Served daily, 11 am to 11 pm. Prices include taxes.</p>
          </header>
          <Tabs tabs={MENU} active={active} label="Menu sections" onChange={(id) => setParams({ tab: id }, { replace: true })}>
            {(tab) => (
              <ul className="pg-menu">
                {tab.items.map((it) => (
                  <li key={it.id}>
                    <div className="pg-menu-line">
                      <h3 className="serif">{it.name}</h3>
                      <span className="pg-dots" aria-hidden="true" />
                      <span className="pg-price">
                        {formatPrice(it.price)}
                        {it.unit ? <small> / {it.unit}</small> : null}
                      </span>
                    </div>
                    <p>{it.desc}</p>
                  </li>
                ))}
              </ul>
            )}
          </Tabs>
        </div>
      </section>
    </PageLayout>
  );
}
