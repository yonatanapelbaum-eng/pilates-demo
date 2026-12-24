"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

/**
 * Brings in sheet changes without a reload: on arrival and whenever the visitor
 * returns to the tab. The first request wakes the background refresh, the later ones collect it.
 */
export default function LiveRefresh() {
  const router = useRouter();
  useEffect(() => {
    let timers: number[] = [];
    const run = () => {
      if (document.visibilityState !== "visible") return;
      timers.forEach(clearTimeout);
      timers = [0, 5_000, 12_000].map((ms) => window.setTimeout(() => router.refresh(), ms));
    };
    timers = [window.setTimeout(() => router.refresh(), 5_000)];
    document.addEventListener("visibilitychange", run);
    return () => {
      timers.forEach(clearTimeout);
      document.removeEventListener("visibilitychange", run);
    };
  }, [router]);
  return null;
}
