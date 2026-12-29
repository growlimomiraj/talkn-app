import { ImageResponse } from "next/og";

export const alt = "DunyaTalk: free live voice rooms for language practice";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function Image() {
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", padding: 80, background: "#0e1430", color: "#f1f3fc" }}>
        <div style={{ display: "flex", fontSize: 44, fontWeight: 700 }}>DunyaTalk</div>
        <div style={{ display: "flex", fontSize: 88, lineHeight: 1.05, letterSpacing: -3 }}>Practice speaking with the whole world.</div>
        <div style={{ display: "flex", alignItems: "center", gap: 24, fontSize: 34, color: "#a3acd0" }}>
          <div style={{ display: "flex", width: 44, height: 44, borderRadius: 22, background: "#7f95ff", border: "8px solid #f5a31f" }} />
          Free live voice rooms, in your browser
        </div>
      </div>
    ),
    size,
  );
}
