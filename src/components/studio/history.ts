import { useCallback, useReducer } from "react";
import { START, type Design } from "./build";

interface State {
  past: Design[];
  now: Design;
  future: Design[];
  /** What changed last and when, so one drag of a slider is one step. */
  key: string;
  time: number;
}

type Action =
  | { type: "set"; next: Partial<Design>; time: number }
  | { type: "load"; design: Design }
  | { type: "undo" }
  | { type: "redo" };

function reduce(state: State, action: Action): State {
  const { past, now, future } = state;
  switch (action.type) {
    case "set": {
      const keys = Object.keys(action.next);
      const key = keys.join();
      // A new design changes many things at once and is always its own step.
      const same =
        keys.length < 3 && key === state.key && action.time - state.time < 700;
      return {
        past: same ? past : [...past.slice(-99), now],
        now: { ...now, ...action.next },
        future: [],
        key,
        time: action.time,
      };
    }
    case "load":
      return { past: [], now: action.design, future: [], key: "", time: 0 };
    case "undo":
      return past.length
        ? {
            past: past.slice(0, -1),
            now: past[past.length - 1],
            future: [now, ...future],
            key: "",
            time: 0,
          }
        : state;
    case "redo":
      return future.length
        ? {
            past: [...past, now],
            now: future[0],
            future: future.slice(1),
            key: "",
            time: 0,
          }
        : state;
  }
}

export function useDesign() {
  const [state, dispatch] = useReducer(reduce, {
    past: [],
    now: START,
    future: [],
    key: "",
    time: 0,
  });
  return {
    design: state.now,
    canUndo: state.past.length > 0,
    canRedo: state.future.length > 0,
    change: useCallback(
      (next: Partial<Design>) =>
        dispatch({ type: "set", next, time: Date.now() }),
      []
    ),
    load: useCallback(
      (design: Design) => dispatch({ type: "load", design }),
      []
    ),
    undo: useCallback(() => dispatch({ type: "undo" }), []),
    redo: useCallback(() => dispatch({ type: "redo" }), []),
  };
}
