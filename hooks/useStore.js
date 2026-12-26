"use client";

import { useContext } from "react";
import { StoreContext } from "@/components/providers/StoreProvider";

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}
