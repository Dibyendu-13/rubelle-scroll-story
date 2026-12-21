"use client";

import Link from "next/link";
import { PageLayout } from "@/ui/PageLayout";

export default function NotFound() {
  return (
    <PageLayout title="Page not found">
      <section className="pg-hero pg-dark">
        <div className="pg-wrap">
          <p className="pg-kicker">404</p>
          <h1 className="serif pg-h1">NOTHING POURED HERE</h1>
          <p className="pg-lead">This page doesn't exist. The address may be mistyped.</p>
          <div className="pg-actions">
            <Link href="/" className="pill">
              Back to the story
            </Link>
          </div>
        </div>
      </section>
    </PageLayout>
  );
}
