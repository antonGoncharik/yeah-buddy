import { useCallback, useRef } from "react";

/** Latest callback, with an identity that survives parent renders. */
export function useStableHandler<Args extends unknown[], Result>(
  fn: (...args: Args) => Result,
): (...args: Args) => Result {
  const ref = useRef(fn);
  ref.current = fn;
  return useCallback((...args: Args) => ref.current(...args), []);
}

/** Same as useStableHandler, but stays undefined while fn is undefined. */
export function useStableOptional<Args extends unknown[], Result>(
  fn: ((...args: Args) => Result) | undefined,
): ((...args: Args) => Result) | undefined {
  const ref = useRef(fn);
  ref.current = fn;
  const stable = useCallback((...args: Args) => {
    const current = ref.current;
    if (!current) {
      return undefined as Result;
    }
    return current(...args);
  }, []);
  return fn ? stable : undefined;
}
