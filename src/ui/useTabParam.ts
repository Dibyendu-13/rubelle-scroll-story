"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback } from "react";

/** The active tab, kept in the address (?key=id) so a tab can be linked to. Unknown ids fall back to the first. */
export function useTabParam(key: string, ids: readonly string[]): [string, (id: string) => void] {
  const params = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const asked = params.get(key);
  const active = asked && ids.includes(asked) ? asked : ids[0]!;
  const set = useCallback(
    (id: string) => router.replace(`${pathname}?${key}=${encodeURIComponent(id)}`, { scroll: false }),
    [router, pathname, key],
  );
  return [active, set];
}
