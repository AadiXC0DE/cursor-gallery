import fs from "fs";
import path from "path";
import { ImageResponse } from "next/og";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { svgFile } from "@/lib/art/render";
import type { Art } from "@/lib/art/types";

export const OG_SIZE = { width: 1200, height: 630 };

const font = (file: string) =>
  fs.readFileSync(path.join(process.cwd(), "src", "assets", "fonts", file));

/** Share image: big drawings on a ground, with the name across the bottom. */
export function ogImage({
  title,
  line,
  ground,
  art,
}: {
  title: string;
  line: string;
  ground: Ground;
  art: Art[];
}) {
  const ink = DARK_GROUNDS.includes(ground) ? "#fff" : "#000";
  const size = art.length === 1 ? 330 : art.length < 4 ? 270 : 220;
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        background: GROUNDS[ground],
        color: ink,
        padding: "44px 60px 50px",
      }}
    >
      <div
        style={{
          display: "flex",
          flexGrow: 1,
          alignItems: "center",
          justifyContent: art.length === 1 ? "center" : "space-between",
        }}
      >
        {art.map((item) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={item.id}
            alt=""
            width={size}
            height={size}
            src={`data:image/svg+xml;base64,${Buffer.from(svgFile(item, { size })).toString("base64")}`}
          />
        ))}
      </div>
      <div
        style={{
          fontFamily: "Black",
          fontSize: title.length > 26 ? 66 : title.length > 14 ? 88 : 116,
          lineHeight: 0.95,
          letterSpacing: "-0.05em",
          textTransform: "uppercase",
        }}
      >
        {title}
      </div>
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          marginTop: 18,
          fontFamily: "Medium",
          fontSize: 28,
        }}
      >
        <span>{line}</span>
        <span>Cursor Gallery</span>
      </div>
    </div>,
    {
      ...OG_SIZE,
      fonts: [
        { name: "Black", data: font("noto-sans-black-italic.ttf") },
        { name: "Medium", data: font("noto-sans-medium.ttf") },
      ],
    }
  );
}
