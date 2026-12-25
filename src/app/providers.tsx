"use client";

import type { ReactNode } from "react";
import { RegisterServiceWorker } from "@/pwa/RegisterServiceWorker";
import { BagProvider } from "@/ui/bag";

export function Providers({ children }: { children: ReactNode }) {
  return (
    <BagProvider>
      <RegisterServiceWorker />
      {children}
    </BagProvider>
  );
}
