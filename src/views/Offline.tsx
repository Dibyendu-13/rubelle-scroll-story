"use client";

import Link from "next/link";
import { PageLayout } from "@/ui/PageLayout";

/** Shown by the service worker when a page that isn't saved is opened without a connection. */
export default function Offline() {
  return (
    <PageLayout title="Offline">
      <section className="pg-cream pg-checkout">
        <div className="pg-wrap">
          <div className="pg-receipt">
            <h1 className="serif pg-h2">You're offline</h1>
            <p>This page isn't saved on your device. The menu and the shop still open, and your bag is kept.</p>
            <div className="pg-actions">
              <Link href="/shop" className="pill pill-dark">
                Go to the shop
              </Link>
              <Link href="/menu" className="pill pill-quiet-dark">
                See the menu
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
