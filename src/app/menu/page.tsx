import type { Metadata } from "next";
import { Suspense } from "react";
import Menu from "@/views/Menu";

export const metadata: Metadata = { title: "Menu" };

export default function Page() {
  return (
    <Suspense>
      <Menu />
    </Suspense>
  );
}
