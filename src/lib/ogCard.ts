// Renders the homepage link preview as a "business card": a light card with
// name, role, employer, photo and URL, floating on the site's dark palette.
// Drawn with CanvasKit (already used by astro-og-canvas) so the card is
// rebuilt from profile data on every build.
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import type { CanvasKit, Canvas, FontMgr } from "canvaskit-wasm";

const require = createRequire(import.meta.url);
const W = 1200;
const H = 630;

export interface CardContent {
  name: string;
  roleLines: string[];
  org: string;
  url: string;
  location: string;
  photoPath: string;
}

let ckPromise: Promise<CanvasKit> | undefined;
function canvasKit(): Promise<CanvasKit> {
  ckPromise ??= import("canvaskit-wasm/full").then(({ default: init }) =>
    init({ locateFile: (file: string) => require.resolve(`canvaskit-wasm/bin/full/${file}`) }),
  );
  return ckPromise;
}

const toArrayBuffer = (buf: Buffer): ArrayBuffer =>
  buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) as ArrayBuffer;

const font = async (pkg: string, file: string) =>
  toArrayBuffer(await readFile(require.resolve(`@fontsource/${pkg}/files/${file}`)));

export async function renderBusinessCard(content: CardContent): Promise<Uint8Array> {
  const CK = await canvasKit();
  const [serif, mono, monoMedium, photo] = await Promise.all([
    font("instrument-serif", "instrument-serif-latin-400-normal.woff"),
    font("ibm-plex-mono", "ibm-plex-mono-latin-400-normal.woff"),
    font("ibm-plex-mono", "ibm-plex-mono-latin-500-normal.woff"),
    readFile(content.photoPath),
  ]);
  const fontMgr = CK.FontMgr.FromData(serif, mono, monoMedium);
  if (!fontMgr) throw new Error("ogCard: could not load fonts");

  const surface = CK.MakeSurface(W, H);
  if (!surface) throw new Error("ogCard: could not create surface");
  const c = surface.getCanvas();
  const rgb = (r: number, g: number, b: number, a = 1) => CK.Color(r, g, b, a);
  const paint = (color: Float32Array, blur = 0) => {
    const p = new CK.Paint();
    p.setAntiAlias(true);
    p.setColor(color);
    if (blur) p.setMaskFilter(CK.MaskFilter.MakeBlur(CK.BlurStyle.Normal, blur, false));
    return p;
  };

  // Backdrop: near-black with a soft indigo glow in the top-right.
  c.drawRect(CK.XYWHRect(0, 0, W, H), paint(rgb(18, 18, 24)));
  const glow = new CK.Paint();
  glow.setShader(
    CK.Shader.MakeRadialGradient(
      [1100, 80], 620,
      [rgb(67, 86, 218, 0.38), rgb(67, 86, 218, 0)],
      null, CK.TileMode.Clamp,
    ),
  );
  c.drawRect(CK.XYWHRect(0, 0, W, H), glow);

  // Card with drop shadow and an indigo stripe on its left edge.
  const card = CK.XYWHRect(90, 75, 1020, 480);
  const cardR = CK.RRectXY(card, 28, 28);
  c.drawRRect(CK.RRectXY(CK.XYWHRect(90, 93, 1020, 480), 28, 28), paint(rgb(0, 0, 0, 0.55), 28));
  c.drawRRect(cardR, paint(rgb(250, 249, 245)));
  c.save();
  c.clipRRect(cardR, CK.ClipOp.Intersect, true);
  c.drawRect(CK.XYWHRect(90, 75, 14, 480), paint(rgb(67, 86, 218)));
  c.restore();

  // Round photo with a hairline ring.
  const img = CK.MakeImageFromEncoded(new Uint8Array(photo));
  if (img) {
    const side = Math.min(img.width(), img.height());
    // Match the site's `.home-portrait` framing (object-position: center 20%).
    const src = CK.XYWHRect((img.width() - side) / 2, (img.height() - side) * 0.2, side, side);
    const dst = CK.XYWHRect(830, 145, 220, 220);
    c.save();
    c.clipRRect(CK.RRectXY(dst, 110, 110), CK.ClipOp.Intersect, true);
    c.drawImageRectOptions(img, src, dst, CK.FilterMode.Linear, CK.MipmapMode.Linear, paint(rgb(0, 0, 0)));
    c.restore();
    const ring = paint(rgb(226, 224, 216));
    ring.setStyle(CK.PaintStyle.Stroke);
    ring.setStrokeWidth(3);
    c.drawOval(CK.XYWHRect(826, 141, 228, 228), ring);
  }

  const x = 160;
  text(CK, c, fontMgr, content.name, x, 125, 640, "Instrument Serif", 92, rgb(20, 20, 31));
  text(CK, c, fontMgr, content.roleLines.join("\n"), x, 248, 640, "IBM Plex Mono", 25, rgb(66, 67, 84), 1.4);
  text(CK, c, fontMgr, content.org, x, 346, 640, "IBM Plex Mono", 20, rgb(120, 121, 138));

  // Footer: rule, URL and location.
  c.drawRect(CK.XYWHRect(x, 445, 890, 1), paint(rgb(226, 224, 216)));
  c.drawCircle(x + 6, 494, 6, paint(rgb(94, 116, 255)));
  text(CK, c, fontMgr, content.url, x + 24, 481, 500, "IBM Plex Mono", 25, rgb(20, 20, 31), 1, "Medium");
  text(CK, c, fontMgr, content.location, 650, 481, 400, "IBM Plex Mono", 25, rgb(110, 111, 128), 1, "Normal", "right");

  surface.flush();
  const png = surface.makeImageSnapshot().encodeToBytes();
  surface.delete();
  if (!png) throw new Error("ogCard: PNG encoding failed");
  return png;
}

function text(
  CK: CanvasKit, c: Canvas, fontMgr: FontMgr, value: string,
  x: number, y: number, width: number, family: string, size: number,
  color: Float32Array, lineHeight = 1, weight: "Normal" | "Medium" = "Normal",
  align: "left" | "right" = "left",
) {
  const style = new CK.ParagraphStyle({
    textAlign: align === "right" ? CK.TextAlign.Right : CK.TextAlign.Left,
    textStyle: {
      color,
      fontFamilies: [family],
      fontSize: size,
      fontStyle: { weight: CK.FontWeight[weight] },
      heightMultiplier: lineHeight,
    },
  });
  const builder = CK.ParagraphBuilder.Make(style, fontMgr);
  builder.addText(value);
  const p = builder.build();
  p.layout(width);
  c.drawParagraph(p, x, y);
  p.delete();
  builder.delete();
}
