import { useCallback, useReducer } from "react";
import { MAX_FRAMES, type Drawing } from "./model";

interface Step {
  drawing: Drawing;
  at: number;
}
interface State {
  past: Step[];
  now: Step;
  future: Step[];
  tag?: string;
  time?: number;
}
type Action =
  | {
      type: "change";
      drawing: Drawing;
      at?: number;
      tag?: string;
      /** Set by `useHistory`. */
      time?: number;
    }
  | { type: "load"; drawing: Drawing }
  | { type: "look"; at: number }
  | { type: "undo" | "redo" };

const within = (at: number, { frames }: Drawing) =>
  Math.min(Math.max(0, at), Math.min(MAX_FRAMES, frames.length) - 1);

function reduce(state: State, action: Action): State {
  const { past, now, future } = state;
  switch (action.type) {
    case "change": {
      const { drawing, tag, time = 0 } = action;
      const next = { drawing, at: within(action.at ?? now.at, drawing) };
      // Dragging a slider is one step to undo, not fifty.
      const same =
        tag !== undefined &&
        tag === state.tag &&
        time - (state.time ?? 0) < 700;
      return {
        past: same ? past : [...past.slice(-80), now],
        now: next,
        future: [],
        tag,
        time,
      };
    }
    case "load":
      return { past: [], now: { drawing: action.drawing, at: 0 }, future: [] };
    case "look":
      return {
        ...state,
        tag: undefined,
        now: { ...now, at: within(action.at, now.drawing) },
      };
    case "undo":
      if (!past.length) return state;
      return {
        past: past.slice(0, -1),
        now: past[past.length - 1],
        future: [now, ...future],
      };
    case "redo":
      if (!future.length) return state;
      return {
        past: [...past, now],
        now: future[0],
        future: future.slice(1),
      };
  }
}

export function useHistory(start: () => Drawing) {
  const [state, dispatch] = useReducer(reduce, null, () => ({
    past: [],
    now: { drawing: start(), at: 0 },
    future: [],
  }));
  const act = useCallback(
    (action: Action) =>
      dispatch(
        action.type === "change" ? { ...action, time: Date.now() } : action
      ),
    []
  );
  return [state, act] as const;
}
