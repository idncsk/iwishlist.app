import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { ImageResponse } from "next/og";

export const OG_SIZE = { width: 1200, height: 630 };

let fonts: Promise<{ name: string; data: Buffer; weight: 400 | 600; style: "normal" }[]> | undefined;

function loadFonts() {
  const dir = path.join(process.cwd(), "assets/fonts");
  fonts ??= Promise.all([
    readFile(path.join(dir, "Geist-Regular.ttf")).then((data) => ({ name: "Geist", data, weight: 400 as const, style: "normal" as const })),
    readFile(path.join(dir, "Geist-SemiBold.ttf")).then((data) => ({ name: "Geist", data, weight: 600 as const, style: "normal" as const })),
  ]);
  return fonts;
}

const TONES = ["#fde68a", "#bae6fd", "#fecdd3", "#ddd6fe", "#a7f3d0"];

/**
 * Share preview card (PRD SHARE-5). Callers decide what is safe to show:
 * `items` is omitted for protected/private lists (SHARE-6).
 */
export async function renderListCard(opts: {
  siteName: string;
  eyebrow: string;
  title: string;
  subtitle?: string | null;
  footer?: string | null;
  items?: string[];
}) {
  const items = (opts.items ?? []).slice(0, 4);
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          background: "#faf8f5",
          fontFamily: "Geist",
          color: "#1c1917",
          padding: 64,
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", flex: 1, justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 600 }}>
            <div
              style={{
                width: 48,
                height: 48,
                borderRadius: 12,
                background: "#1c1917",
                color: "#faf8f5",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#faf8f5" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <rect x="3" y="8" width="18" height="4" rx="1" />
                <path d="M12 8v13" />
                <path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7" />
                <path d="M7.5 8a2.5 2.5 0 0 1 0-5A4.8 8 0 0 1 12 8a4.8 8 0 0 1 4.5-5 2.5 2.5 0 0 1 0 5" />
              </svg>
            </div>
            {opts.siteName}
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16, maxWidth: items.length ? 640 : 1000 }}>
            <div style={{ fontSize: 30, color: "#78716c" }}>{opts.eyebrow}</div>
            <div
              style={{
                fontSize: opts.title.length > 40 ? 60 : 76,
                fontWeight: 600,
                lineHeight: 1.05,
                letterSpacing: -2,
                display: "flex",
              }}
            >
              {opts.title}
            </div>
            {opts.subtitle && <div style={{ fontSize: 32, color: "#57534e" }}>{opts.subtitle}</div>}
          </div>
          <div style={{ fontSize: 26, color: "#78716c", display: "flex" }}>{opts.footer ?? ""}</div>
        </div>
        {items.length > 0 && (
          <div style={{ display: "flex", flexDirection: "column", justifyContent: "center", gap: 16, width: 420 }}>
            {items.map((title, i) => (
              <div
                key={i}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 16,
                  background: "#ffffff",
                  border: "2px solid #e7e5e4",
                  borderRadius: 20,
                  padding: "18px 22px",
                  fontSize: 26,
                }}
              >
                <div style={{ width: 36, height: 36, borderRadius: 10, background: TONES[i % TONES.length], flexShrink: 0 }} />
                <div style={{ display: "flex", overflow: "hidden", whiteSpace: "nowrap", textOverflow: "ellipsis", maxWidth: 320 }}>
                  {title}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    ),
    { ...OG_SIZE, fonts: await loadFonts(), headers: { "cache-control": "public, max-age=300" } },
  );
}
