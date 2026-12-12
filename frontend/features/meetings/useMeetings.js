import { useEffect, useState, useReducer } from "react";
import { listMeetings } from "./service.mjs";

const REFRESH_MS = 15_000;

export function useMeetings(enabled, notify) {
  const [items, setItems] = useState([]);
  const [revision, refresh] = useReducer((value) => value + 1, 0);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    const { signal } = controller;
    let timer;

    // Schedule the next poll only once this one has settled.
    async function poll() {
      try {
        const meetings = await listMeetings(signal);
        if (!signal.aborted) setItems(meetings);
      } catch {
        if (!signal.aborted)
          notify("Cannot load meetings. Check the API connection.");
      }
      if (!signal.aborted) timer = setTimeout(poll, REFRESH_MS);
    }

    poll();
    return () => {
      controller.abort();
      clearTimeout(timer);
    };
  }, [enabled, notify, revision]);

  return { items, refresh };
}
