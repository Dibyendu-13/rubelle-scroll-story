import type { Metadata } from "next";
import Offline from "@/views/Offline";

export const metadata: Metadata = { title: "Offline", robots: { index: false } };

export default function Page() {
  return <Offline />;
}
