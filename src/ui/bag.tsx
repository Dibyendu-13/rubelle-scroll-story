"use client";

import { createContext, useContext, useEffect, useMemo, useReducer, useRef, type ReactNode } from "react";
import { SHOP, type Item } from "@/catalog";

type Lines = Record<string, number>;
type Action = { type: "add" | "remove"; id: string } | { type: "clear" } | { type: "load"; lines: Lines };

const KEY = "rubelle-bag";
const allItems = new Map<string, Item>(SHOP.flatMap((t) => t.items).map((i) => [i.id, i]));

function reducer(state: Lines, a: Action): Lines {
  if (a.type === "clear") return {};
  if (a.type === "load") return a.lines;
  const n = (state[a.id] ?? 0) + (a.type === "add" ? 1 : -1);
  const next = { ...state };
  if (n <= 0) delete next[a.id];
  else next[a.id] = n;
  return next;
}

function load(): Lines {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as Lines) : {};
    return Object.fromEntries(Object.entries(parsed).filter(([id, n]) => allItems.has(id) && n > 0));
  } catch {
    return {};
  }
}

interface Bag {
  lines: { item: Item; qty: number }[];
  count: number;
  total: number;
  add: (id: string) => void;
  remove: (id: string) => void;
  clear: () => void;
}

const BagContext = createContext<Bag | null>(null);

/** The shopping bag, kept in this browser (localStorage). */
export function BagProvider({ children }: { children: ReactNode }) {
  // Starts empty so the server and first browser render match; the saved bag loads right after.
  const [state, dispatch] = useReducer(reducer, {});
  const loaded = useRef(false);
  useEffect(() => {
    dispatch({ type: "load", lines: load() });
  }, []);
  useEffect(() => {
    if (!loaded.current) {
      loaded.current = true;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* storage unavailable: the bag still works for this visit */
    }
  }, [state]);
  const value = useMemo<Bag>(() => {
    const lines = Object.entries(state).map(([id, qty]) => ({ item: allItems.get(id)!, qty }));
    return {
      lines,
      count: lines.reduce((n, l) => n + l.qty, 0),
      total: lines.reduce((n, l) => n + l.qty * l.item.price, 0),
      add: (id) => dispatch({ type: "add", id }),
      remove: (id) => dispatch({ type: "remove", id }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [state]);
  return <BagContext.Provider value={value}>{children}</BagContext.Provider>;
}

export function useBag(): Bag {
  const b = useContext(BagContext);
  if (!b) throw new Error("useBag must be used inside <BagProvider>");
  return b;
}
