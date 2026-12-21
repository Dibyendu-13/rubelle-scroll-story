"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FLAVOURS } from "@/catalog";
import { loadCutout } from "@/engine/cutout";
import { PageLayout } from "@/ui/PageLayout";
import { Swatch } from "@/ui/Swatch";

const STEPS = [
  { title: "Pick", text: "Strawberries are picked ripe, the same morning, and hulled by hand." },
  { title: "Melt", text: "They warm for hours on a low flame until they collapse into a glossy ruby coulis." },
  { title: "Pour", text: "The coulis is poured warm over whipped cream, so it sinks in without melting it." },
  { title: "Layer", text: "Cream, coulis and a tender vanilla sponge are stacked and set for a slow finish." },
];

export default function Story() {
  const [berry, setBerry] = useState<string | null>(null);
  useEffect(() => {
    loadCutout().then(setBerry, () => {});
  }, []);

  return (
    <PageLayout title="Our story">
      <section className="pg-hero pg-dark">
        <div className="pg-wrap pg-hero-grid">
          <div>
            <p className="pg-kicker">Our story</p>
            <h1 className="serif pg-h1">THE SLOW MELT</h1>
            <p className="pg-lead">
              Rubelle began with one idea: that a dessert is better when nothing about it is rushed. Every cake starts as
              fruit on a low flame and ends as a slice that tastes of the hours it took.
            </p>
            <div className="pg-actions">
              <Link href="/menu" className="pill">
                See the menu
              </Link>
              <Link href="/shop" className="pill pill-quiet">
                Order a shortcake
              </Link>
            </div>
          </div>
          <div className="pg-hero-art" aria-hidden="true">
            {berry ? <img src={berry} alt="" className="pg-berry" /> : null}
          </div>
        </div>
      </section>

      <section className="pg-cream" aria-labelledby="process-h">
        <div className="pg-wrap">
          <h2 id="process-h" className="serif pg-h2">
            Four slow steps
          </h2>
          <ol className="pg-steps">
            {STEPS.map((s, i) => (
              <li key={s.title}>
                <span className="serif pg-step-n">{String(i + 1).padStart(2, "0")}</span>
                <h3 className="pg-step-t">{s.title}</h3>
                <p>{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="pg-dark" aria-labelledby="flavours-h">
        <div className="pg-wrap">
          <h2 id="flavours-h" className="serif pg-h2">
            The five flavours
          </h2>
          <div className="pg-flavours">
            {FLAVOURS.map((f) => (
              <article key={f.id} id={f.id} className="pg-flavour">
                <Swatch colors={f.swatch} />
                <div>
                  <h3 className="serif pg-h3">{f.name}</h3>
                  <p>{f.story}</p>
                  <Link href="/menu?tab=cakes" className="pg-link">
                    Find it on the menu
                  </Link>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
