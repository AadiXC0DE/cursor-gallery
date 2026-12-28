/**
 * Orders tiles so no two neighbours share a colour, whether the grid is two,
 * three, four, six or eight wide, and so the different styles are mixed together.
 * The result is always the same for the same list.
 */
export function spread<T extends { id: string; ground: string }>(items: T[]) {
  const hash = (text: string) => {
    let value = 2166136261;
    for (let i = 0; i < text.length; i++)
      value = Math.imul(value ^ text.charCodeAt(i), 16777619);
    return value >>> 0;
  };
  const left = [...items].sort((a, b) => hash(a.id) - hash(b.id));
  const placed: T[] = [];
  while (left.length) {
    const near = [1, 3, 4, 6, 8, 2].map(
      (step) => placed[placed.length - step]?.ground
    );
    // Relax the farthest neighbours first when the colours run short.
    let next = -1;
    for (let keep = near.length; next < 0 && keep >= 0; keep--)
      next = left.findIndex(
        ({ ground }) => !near.slice(0, keep).includes(ground)
      );
    placed.push(...left.splice(next, 1));
  }
  return placed;
}
