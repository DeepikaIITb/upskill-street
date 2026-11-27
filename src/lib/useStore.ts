"use client";

import { useEffect, useState } from "react";
import { flushQueue, getStatus, load, type Status } from "./progress";

type Snapshot = { store: ReturnType<typeof load>; status: Status };

/** Reads local progress after mount (localStorage isn't available on the server). */
export function useStore(): Snapshot | null {
  const [snap, setSnap] = useState<Snapshot | null>(null);
  useEffect(() => {
    const read = () => {
      const store = load();
      setSnap({ store, status: getStatus(store) });
    };
    read();
    void flushQueue();
    window.addEventListener("us:change", read);
    window.addEventListener("online", flushQueue);
    window.addEventListener("focus", read);
    // re-check once a minute so 7 am unlocks show up without a reload
    const t = setInterval(read, 60_000);
    return () => {
      window.removeEventListener("us:change", read);
      window.removeEventListener("online", flushQueue);
      window.removeEventListener("focus", read);
      clearInterval(t);
    };
  }, []);
  return snap;
}
