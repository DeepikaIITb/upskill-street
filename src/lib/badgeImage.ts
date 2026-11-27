"use client";

/**
 * Draws a poster-style badge card (1080 x 1350, Instagram/WhatsApp friendly) on a canvas.
 * Always uses the light poster palette, whatever mode the app is in.
 */

const C = {
  bg: "#E8DCC4",
  ink: "#2F3E4C",
  muted: "#4F5D6B",
  coral: "#E8704F",
  coralInk: "#C2532F",
  sig: "#7E2A14",
  band: "#A7B8CB",
};
const SERIF = '"Source Serif 4 Variable", Georgia, serif';
const SANS = '"Inter Variable", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, monospace';

export type BadgeSpec = { day: number; lead: string; accent: string; label: string; line: string };

function spaced(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, spacing: number) {
  let cx = x;
  for (const ch of text) {
    ctx.fillText(ch, cx, y);
    cx += ctx.measureText(ch).width + spacing;
  }
  return cx;
}

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, maxW: number, lh: number) {
  const words = text.split(" ");
  let line = "";
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, y);
      line = w;
      y += lh;
    } else line = test;
  }
  ctx.fillText(line, x, y);
  return y;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = rej;
    img.src = src;
  });
}

export async function drawBadge(spec: BadgeSpec, name: string): Promise<HTMLCanvasElement> {
  await Promise.all([
    document.fonts.load(`italic 700 120px ${SERIF}`),
    document.fonts.load(`700 52px ${SERIF}`),
    document.fonts.load(`400 40px ${SANS}`),
    document.fonts.load(`700 30px ${MONO}`),
  ]).catch(() => {});
  const fizz = await loadImage("/fizz.png");

  const W = 1080, H = 1350;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;

  // paper + dot grid
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = "rgba(47,62,76,0.09)";
  for (let y = 22; y < H; y += 44) for (let x = 22; x < W; x += 44) {
    ctx.beginPath();
    ctx.arc(x, y, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // inset frame
  ctx.strokeStyle = "rgba(47,62,76,0.3)";
  ctx.lineWidth = 2;
  ctx.strokeRect(30, 30, W - 60, H - 60);

  // logo
  ctx.textBaseline = "alphabetic";
  ctx.fillStyle = C.coral;
  ctx.save();
  ctx.translate(104, 112);
  ctx.rotate(Math.PI / 4);
  ctx.fillRect(-12, -12, 24, 24);
  ctx.restore();
  ctx.fillStyle = C.ink;
  ctx.font = `700 32px ${MONO}`;
  spaced(ctx, "UPSKILL STREET", 136, 124, 7);

  // stamp badge, top right
  ctx.save();
  ctx.translate(892, 230);
  ctx.rotate((-8 * Math.PI) / 180);
  ctx.fillStyle = "rgba(47,62,76,0.16)";
  ctx.beginPath();
  ctx.arc(8, 10, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = C.coral;
  ctx.beginPath();
  ctx.arc(0, 0, 128, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.85)";
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(0, 0, 112, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.textAlign = "center";
  ctx.fillStyle = "#fff";
  ctx.font = `700 112px ${MONO}`;
  ctx.fillText(String(spec.day), 0, 28);
  ctx.fillStyle = C.ink;
  ctx.font = `700 24px ${MONO}`;
  ctx.fillText(spec.label, 0, 72);
  ctx.restore();
  ctx.textAlign = "left";

  // headline
  ctx.fillStyle = C.ink;
  ctx.font = `italic 700 128px ${SERIF}`;
  ctx.fillText(spec.lead, 88, 520);
  ctx.fillStyle = C.coralInk;
  ctx.fillText(spec.accent, 88, 650);

  // sub line
  ctx.fillStyle = C.muted;
  ctx.font = `400 42px ${SANS}`;
  const who = name ? `${name} did` : "I did";
  wrap(ctx, `${who} ${spec.day} days of AI at Work, 3 minutes at a time.`, 90, 740, 560, 60);

  // Fizz, tucked behind the band like the poster
  const fw = 400, fh = (fizz.height / fizz.width) * fw;
  ctx.drawImage(fizz, W - fw - 50, 1120 - fh + 40, fw, fh);

  // quote band
  ctx.save();
  ctx.translate(W / 2, 1150);
  ctx.rotate((-2 * Math.PI) / 180);
  ctx.fillStyle = C.band;
  ctx.fillRect(-W / 2 - 60, -95, W + 120, 210);
  ctx.fillStyle = C.ink;
  ctx.font = `700 46px ${SERIF}`;
  const endY = wrap(ctx, spec.line, -W / 2 + 90, -22, 880, 58);
  ctx.fillStyle = C.sig;
  ctx.font = `700 28px ${MONO}`;
  ctx.fillText("— Fizz", -W / 2 + 90, endY + 52);
  ctx.restore();

  // footer
  ctx.fillStyle = C.muted;
  ctx.font = `700 24px ${MONO}`;
  spaced(ctx, "AI AT WORK IN 14 DAYS", 90, H - 64, 5);

  return cv;
}

export async function shareBadge(spec: BadgeSpec, name: string): Promise<"shared" | "downloaded" | "cancelled"> {
  const cv = await drawBadge(spec, name);
  const blob = await new Promise<Blob>((res) => cv.toBlob((b) => res(b!), "image/png"));
  const file = new File([blob], `upskill-street-day-${spec.day}.png`, { type: "image/png" });
  const text = spec.day === 14 ? "14 days of AI at Work on Upskill Street. Done!" : "Week one of AI at Work on Upskill Street. Done!";

  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], text });
      return "shared";
    } catch {
      return "cancelled";
    }
  }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
  return "downloaded";
}
