import { mainColors, PATTERNS, type Arts, type Design } from "./build";
import { Choice, Color, Range, Section, Toggle } from "./fields";
import { MOTIONS, type MotionKind } from "./motion";
import { PALETTES } from "./surprise";

const MOTION_LIST = Object.entries(MOTIONS).map(([id, { name }]) => ({
  id: id as MotionKind,
  name,
}));
const PATTERN_NAMES = {
  solid: "Solid",
  split: "Split",
  stripes: "Stripes",
  dots: "Dots",
};

export function Inspector({
  design,
  arts,
  change,
}: {
  design: Design;
  arts: Arts;
  change: (next: Partial<Design>) => void;
}) {
  const { source, extra, swaps } = design;
  const moved =
    design.turn !== 0 || design.x !== 0 || design.y !== 0 || design.scale !== 1;
  const own =
    source.kind === "art" && arts[source.id] ? mainColors(arts[source.id]) : [];
  const swapped = (from: string) =>
    swaps.find(([old]) => old === from)?.[1] ?? from;
  const swap = (from: string, to: string) =>
    change({
      swaps: own.map((old) => [old, old === from ? to : swapped(old)]),
    });

  return (
    <div className="min-h-0 min-w-0 overflow-y-auto overscroll-contain">
      <Section title="Movement">
        <Choice
          label="Movement"
          options={MOTION_LIST}
          value={design.motion}
          onChange={(motion) => change({ motion })}
        />
        {design.motion !== "none" && (
          <Range
            label="Speed"
            unit="×"
            min={0.25}
            max={3}
            step={0.25}
            value={design.speed}
            onChange={(speed) => change({ speed })}
          />
        )}
      </Section>

      {source.kind !== "image" && (
        <Section title="Colour">
          <div className="grid grid-cols-6 sm:grid-cols-8">
            {PALETTES.map(({ name, ground, fill, second, line, edge }) => (
              <button
                key={name}
                type="button"
                title={name}
                aria-label={`${name} colours`}
                onClick={() =>
                  change({
                    ground,
                    fill,
                    second,
                    line,
                    edge,
                    shade: line,
                    swaps: own.map((from, i) => [
                      from,
                      i === 0 ? fill : i === 1 ? second : swapped(from),
                    ]),
                  })
                }
                className="grid h-11 grid-rows-[2fr_1fr_1fr] transition-transform hover:-translate-y-1"
              >
                {[fill, second, ground].map((color) => (
                  <span key={color} style={{ background: color }} />
                ))}
              </button>
            ))}
          </div>
          {source.kind === "art" ? (
            <div className="flex flex-wrap gap-3">
              {own.map((from, i) => (
                <input
                  key={from}
                  type="color"
                  aria-label={`Colour ${i + 1} of the drawing`}
                  value={swapped(from)}
                  onChange={(event) => swap(from, event.target.value)}
                  className="swatch"
                />
              ))}
              {swaps.length > 0 && (
                <button
                  type="button"
                  className="link min-h-11 text-sm"
                  onClick={() => change({ swaps: [], pattern: "solid" })}
                >
                  As drawn
                </button>
              )}
            </div>
          ) : (
            <Color
              label="Fill"
              value={design.fill}
              onChange={(fill) => change({ fill })}
            />
          )}
          <Choice
            label="Pattern"
            options={PATTERNS.map((id) => ({ id, name: PATTERN_NAMES[id] }))}
            value={design.pattern}
            onChange={(pattern) =>
              change({
                pattern,
                // A pattern replaces the drawing's first colour.
                ...(source.kind === "art" && own[0]
                  ? {
                      fill: swapped(own[0]),
                      swaps: own.map((old) => [old, swapped(old)]),
                    }
                  : {}),
              })
            }
          />
          {design.pattern !== "solid" && (
            <Color
              label="Second colour"
              value={design.second}
              onChange={(second) => change({ second })}
            />
          )}
        </Section>
      )}

      <Section title="Outlines">
        <div className="flex gap-6">
          <Color
            label="Inner"
            value={design.line}
            onChange={(line) => change({ line })}
          />
          <Color
            label="Sticker"
            value={design.edge}
            onChange={(edge) => change({ edge })}
          />
        </div>
        <Range
          label="Inner"
          min={0}
          max={4}
          step={0.25}
          value={design.width}
          onChange={(width) => change({ width })}
        />
        <Range
          label="Sticker"
          min={0}
          max={4}
          step={0.25}
          value={design.edgeWidth}
          onChange={(edgeWidth) => change({ edgeWidth })}
        />
      </Section>

      <Section title="Shadow">
        <div className="flex items-center justify-between">
          <Toggle
            label="Hard shadow"
            checked={design.shadow}
            onChange={(shadow) => change({ shadow })}
          />
          {design.shadow && (
            <Color
              label="Colour"
              value={design.shade}
              onChange={(shade) => change({ shade })}
            />
          )}
        </div>
        {design.shadow && (
          <>
            <Range
              label="Across"
              min={-5}
              max={5}
              step={0.25}
              value={design.shadeX}
              onChange={(shadeX) => change({ shadeX })}
            />
            <Range
              label="Down"
              min={-5}
              max={5}
              step={0.25}
              value={design.shadeY}
              onChange={(shadeY) => change({ shadeY })}
            />
          </>
        )}
      </Section>

      <Section title="Placing">
        <Range
          label="Pixels"
          unit="px"
          min={16}
          max={64}
          value={design.size}
          onChange={(size) => change({ size })}
        />
        {design.size > 32 && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Over 32, Chrome swaps your cursor for the normal one near the edges
            of the page.
          </p>
        )}
        <Range
          label="Turn"
          unit="°"
          min={-180}
          max={180}
          value={design.turn}
          onChange={(turn) => change({ turn })}
        />
        <Range
          label="Scale"
          unit="×"
          min={0.3}
          max={2}
          step={0.05}
          value={design.scale}
          onChange={(scale) => change({ scale })}
        />
        <div className="flex items-center justify-between">
          <Toggle
            label="Flip"
            checked={design.flip}
            onChange={(flip) => change({ flip })}
          />
          {moved && (
            <button
              type="button"
              className="link min-h-11 text-sm"
              onClick={() =>
                change({ turn: 0, scale: 1, x: 0, y: 0, flip: false })
              }
            >
              Straighten up
            </button>
          )}
        </div>
      </Section>

      {extra && (
        <Section title="The one on top">
          {extra.source.kind !== "art" && (
            <Color
              label="Colour"
              value={extra.color}
              onChange={(color) => change({ extra: { ...extra, color } })}
            />
          )}
          <Range
            label="Size"
            min={6}
            max={24}
            value={extra.size}
            onChange={(size) => change({ extra: { ...extra, size } })}
          />
          <Range
            label="Across"
            min={0}
            max={32}
            step={0.5}
            value={extra.x}
            onChange={(x) => change({ extra: { ...extra, x } })}
          />
          <Range
            label="Down"
            min={0}
            max={32}
            step={0.5}
            value={extra.y}
            onChange={(y) => change({ extra: { ...extra, y } })}
          />
          <button
            type="button"
            className="link self-start text-sm"
            onClick={() => change({ extra: null })}
          >
            Take it off
          </button>
        </Section>
      )}
    </div>
  );
}
