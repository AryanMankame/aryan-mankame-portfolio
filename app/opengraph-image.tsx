import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";
import { profile } from "@/content/profile";

export const dynamic = "force-static";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = `${profile.name} — ${profile.title} at ${profile.employer}. Systems City portfolio rendered in Blender.`;

/** Blender render of Systems City (blender/render_og.py) + name/title overlay. */
export default async function OpenGraphImage() {
  const bg = await readFile(path.join(process.cwd(), "public/og-city.jpg"));
  const src = `data:image/jpeg;base64,${bg.toString("base64")}`;
  return new ImageResponse(
    (
      <div style={{ display: "flex", width: "100%", height: "100%", position: "relative", background: "#0b1120" }}>
        <img src={src} width={1200} height={630} alt="" style={{ position: "absolute", top: 0, left: 0 }} />
        <div style={{ position: "absolute", top: 0, left: 0, width: 1200, height: 630, display: "flex", background: "linear-gradient(90deg, rgba(11,17,32,0.94) 0%, rgba(11,17,32,0.7) 42%, rgba(11,17,32,0) 78%)" }} />
        <div style={{ position: "absolute", left: 72, top: 0, height: 630, width: 700, display: "flex", flexDirection: "column", justifyContent: "center", color: "#eef1f6" }}>
          <div style={{ display: "flex", alignItems: "center", fontSize: 26, color: "#8f9bb3" }}>
            <div style={{ width: 12, height: 12, borderRadius: 12, background: "#14b8a6", marginRight: 14 }} />
            {profile.title} · {profile.employer}
          </div>
          <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: -5, lineHeight: 0.95, marginTop: 22 }}>Aryan</div>
          <div style={{ fontSize: 104, fontWeight: 700, letterSpacing: -5, lineHeight: 0.95, color: "#8592b0" }}>Mankame</div>
          <div style={{ fontSize: 28, lineHeight: 1.4, color: "#c3ccdd", marginTop: 30, maxWidth: 620 }}>{profile.oneLiner}</div>
        </div>
      </div>
    ),
    size,
  );
}
