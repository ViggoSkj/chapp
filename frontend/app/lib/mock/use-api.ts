"use client";

import { useEffect, useState } from "react";

type State<T> = { data: T | undefined; error: Error | undefined; loading: boolean };

/** Loads one mock-API call when the component mounts (or when `key` changes). */
export function useApi<T>(load: () => Promise<T>, key: unknown = null): State<T> {
  const [state, setState] = useState<State<T>>({ data: undefined, error: undefined, loading: true });

  useEffect(() => {
    let live = true;
    load().then(
      data => { if (live) setState({ data, error: undefined, loading: false }); },
      (error: unknown) => { if (live) setState({ data: undefined, error: error instanceof Error ? error : new Error(String(error)), loading: false }); },
    );
    return () => { live = false; };
    // `load` is usually an inline arrow; `key` is the real dependency.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return state;
}
