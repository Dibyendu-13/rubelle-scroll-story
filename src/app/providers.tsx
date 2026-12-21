"use client";

import type { ReactNode } from "react";
import { BagProvider } from "@/ui/bag";

export function Providers({ children }: { children: ReactNode }) {
  return <BagProvider>{children}</BagProvider>;
}
