import type { Game } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { save } from "@/lib/download";

const W = 1200;
const H = 630;

const load = async (art: string) => {
  const image = new Image();
  image.src = `/art/${art}.svg`;
  await image.decode();
  return image;
};

/** Breaks a sentence into lines that fit. */
function wrap(context: CanvasRenderingContext2D, text: string, width: number) {
  const lines = [""];
  for (const word of text.split(" ")) {
    const line = `${lines.at(-1)} ${word}`.trim();
    if (context.measureText(line).width > width && lines.at(-1))
      lines.push(word);
    else lines[lines.length - 1] = line;
  }
  return lines;
}

/** Where the drawings stand: x, y, size, turn. Big, and off the edge. */
const SPOTS = [
  [905, 330, 430, 6],
  [1105, 120, 250, -14],
  [1090, 540, 270, 12],
  [690, 545, 190, -10],
];

/** Draws the result as a picture and hands it over as a PNG. */
export async function savePicture({
  game,
  score,
  line,
  art,
  address,
}: {
  game: Game;
  score: string;
  line: string;
  art: string[];
  address: string;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const context = canvas.getContext("2d")!;
  context.fillStyle = GROUNDS[game.ground];
  context.fillRect(0, 0, W, H);

  const drawings = await Promise.allSettled(
    SPOTS.map((_, i) => load(art[i % art.length]))
  );
  drawings.forEach((result, i) => {
    if (result.status === "rejected") return;
    const [x, y, size, turn] = SPOTS[i];
    context.save();
    context.translate(x, y);
    context.rotate((turn * Math.PI) / 180);
    context.drawImage(result.value, -size / 2, -size / 2, size, size);
    context.restore();
  });

  const family = getComputedStyle(document.body).fontFamily;
  context.fillStyle = DARK_GROUNDS.includes(game.ground) ? "#fff" : "#000";
  const title = (text: string, size: number, y: number, room: number) => {
    context.font = `italic 900 ${size}px ${family}`;
    context.letterSpacing = `${-size * 0.05}px`;
    const wide = context.measureText(text).width;
    if (wide > room) {
      const smaller = Math.floor((size * room) / wide);
      context.font = `italic 900 ${smaller}px ${family}`;
      context.letterSpacing = `${-smaller * 0.05}px`;
    }
    context.fillText(text, 52, y);
  };
  title(game.name.toUpperCase(), 72, 112, 600);
  title(score, 210, 330, 600);
  context.letterSpacing = "0px";
  context.font = `700 32px ${family}`;
  wrap(context, line, 540).forEach((text, i) =>
    context.fillText(text, 56, 402 + i * 42)
  );
  context.font = `700 24px ${family}`;
  context.fillText(address, 56, H - 48);

  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/png")
  );
  if (!blob) throw new Error("The browser would not make a picture");
  save(
    `cursor-gallery-${game.id}.png`,
    new Uint8Array(await blob.arrayBuffer()),
    "image/png"
  );
}
