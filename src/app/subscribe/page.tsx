import type { Metadata } from "next";
import { Suspense } from "react";
import Subscribe from "@/views/Subscribe";

export const metadata: Metadata = { title: "Subscribe" };

export default function Page() {
  return (
    <Suspense>
      <Subscribe />
    </Suspense>
  );
}
