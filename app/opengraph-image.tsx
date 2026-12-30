import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";

export const alt = "DunyaTalk: free live voice rooms for language practice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const png = async (name: string) => `data:image/png;base64,${(await readFile(join(process.cwd(), "public/brand", name))).toString("base64")}`;

export default async function Image() {
  const [mark, name] = await Promise.all([png("logo-mark.png"), png("logo-name-white.png")]);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0e1430", color: "#f1f3fc" }}>
        <div style={{ display: "flex", position: "relative", width: 425, height: 72 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={mark} alt="" width={425} height={72} style={{ position: "absolute", left: 0, top: 0 }} />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={name} alt="" width={425} height={72} style={{ position: "absolute", left: 0, top: 0 }} />
        </div>
        <div style={{ display: "flex", fontSize: 88, lineHeight: 1.05, letterSpacing: -3 }}>Practice speaking with the whole world.</div>
        <div style={{ display: "flex", fontSize: 34, color: "#a3acd0" }}>Free live voice rooms, in your browser</div>
      </div>
    ),
    size,
  );
}
