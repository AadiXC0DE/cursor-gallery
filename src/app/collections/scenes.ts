import * as set from "@/components/site/arrange";
import type { Actor } from "@/components/site/scene";
import { COLLECTIONS, type Collection } from "@/content/collections";

/** How each collection behaves. Ghosts scatter, planets go round. */
const SCENES: Record<string, (arts: string[]) => Actor[]> = {
  portfolio: (arts) => set.lineup(arts),
  haunted: (arts) => set.crowd(arts),
  "under-water": (arts) => set.lanes(arts),
  "toy-box": (arts) => set.steps(arts),
  eighties: (arts) => set.wall(arts, { cols: 6, size: 22, does: "hop" }),
  lunch: (arts) => set.ring(arts),
  quest: (arts) => set.giant(arts),
  space: (arts) => set.orbit([arts[3] ?? arts[0], ...arts]),
  slow: (arts) => set.fan(arts),
  workshop: (arts) => set.wall(arts, { cols: 7, size: 19 }),
};

export const sceneFor = ({ id, cursors }: Collection) =>
  SCENES[id]?.(cursors) ??
  set.arrange(
    cursors,
    COLLECTIONS.findIndex((item) => item.id === id)
  );
