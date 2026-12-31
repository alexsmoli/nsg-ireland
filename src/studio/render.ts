/**
 * Draws the Instagram templates of the NSG brand guide on a canvas. Everything is laid
 * out on a 1080 px wide artboard, so the preview and the exported PNG are identical.
 */
export type Format = "post" | "story";
export type TemplateId =
  | "place"
  | "guide"
  | "question"
  | "tip"
  | "invite"
  | "date";
export type SchemeId =
  | "night"
  | "night700"
  | "forest"
  | "aurora"
  | "star"
  | "mist";
export type AccentId = "aurora" | "star" | "white" | "night" | "forest";
export type Position = "top" | "middle" | "bottom";

export type Content = {
  label: string;
  headline: string;
  body: string;
  date: string;
  cta: string;
  url: string;
  name: string;
  location: string;
  languages: string;
  scheme: SchemeId;
  /** Empty: the colour the brand guide uses on this background */
  accent: AccentId | "";
  position: Position;
  shade: number;
  logo: boolean;
  /** Which part of the photo stays visible, in percent */
  x: number;
  y: number;
  zoom: number;
};

export type Photo = { source: CanvasImageSource; width: number; height: number };
export type Box = { x: number; y: number; w: number; h: number };
export type Result = {
  warnings: string[];
  /** Where the photo sits, for dragging */
  photo?: Box;
  /** Free space for Instagram's link sticker (stories) */
  sticker?: Box;
};

export const WIDTH = 1080;
export const HEIGHT: Record<Format, number> = { post: 1350, story: 1920 };
/** Instagram covers these parts of a story with its own buttons */
export const SAFE = { top: 250, bottom: 340 };

const NIGHT = "#07111A";
const NIGHT_700 = "#132B35";
const AURORA = "#6EE7A8";
const STAR = "#F4C76B";
const FOREST = "#0D5A3B";
const MIST = "#E2E8EC";
const WHITE = "#FFFFFF";

type Scheme = {
  bg: string;
  text: string;
  accent: string;
  body: string;
  label: string;
  logo: string;
  cta: string;
  spark: string;
  art: string;
};

const SCHEMES: Record<SchemeId, Scheme> = {
  night: {
    bg: NIGHT,
    text: WHITE,
    accent: AURORA,
    body: MIST,
    label: AURORA,
    logo: AURORA,
    cta: STAR,
    spark: STAR,
    art: "#2A4A56",
  },
  night700: {
    bg: NIGHT_700,
    text: WHITE,
    accent: AURORA,
    body: MIST,
    label: AURORA,
    logo: AURORA,
    cta: STAR,
    spark: STAR,
    art: "#3D5F6C",
  },
  forest: {
    bg: FOREST,
    text: WHITE,
    accent: AURORA,
    body: MIST,
    label: AURORA,
    logo: AURORA,
    cta: STAR,
    spark: STAR,
    art: "#2F8560",
  },
  aurora: {
    bg: AURORA,
    text: NIGHT,
    accent: NIGHT,
    body: NIGHT,
    label: NIGHT,
    logo: NIGHT,
    cta: NIGHT,
    spark: FOREST,
    art: "#3FB87C",
  },
  star: {
    bg: STAR,
    text: NIGHT,
    accent: NIGHT,
    body: NIGHT,
    label: NIGHT,
    logo: NIGHT,
    cta: NIGHT,
    spark: FOREST,
    art: "#C4973F",
  },
  mist: {
    bg: MIST,
    text: NIGHT,
    accent: FOREST,
    body: NIGHT_700,
    label: FOREST,
    logo: NIGHT,
    cta: FOREST,
    spark: FOREST,
    art: "#A9BAC2",
  },
};

export const SCHEME_NAMES: Record<SchemeId, [string, string]> = {
  night: ["Night", NIGHT],
  night700: ["Night 700", NIGHT_700],
  forest: ["Forest", FOREST],
  aurora: ["Aurora", AURORA],
  star: ["Star", STAR],
  mist: ["Mist", MIST],
};

export const ACCENT_NAMES: Record<AccentId, [string, string]> = {
  aurora: ["Aurora", AURORA],
  star: ["Star", STAR],
  white: ["White", WHITE],
  night: ["Night", NIGHT],
  forest: ["Forest", FOREST],
};

/** Only colours that are easy to read on the background */
export const accentsFor = (template: TemplateId, scheme: SchemeId): AccentId[] =>
  template === "place" || SCHEMES[scheme].text === WHITE
    ? ["aurora", "star", "white"]
    : ["night", "forest"];

/** The accent in use: the chosen one, or the default of the background */
export const accentOf = (template: TemplateId, c: Content): AccentId => {
  const allowed = accentsFor(template, c.scheme);
  if (c.accent && allowed.includes(c.accent)) return c.accent;
  const color =
    template === "place"
      ? AURORA
      : template === "date"
        ? SCHEMES[c.scheme].cta
        : SCHEMES[c.scheme].accent;
  return allowed.find(id => ACCENT_NAMES[id][1] === color) ?? allowed[0];
};

/** Where the text may go. The other layouts have a fixed order. */
export const POSITIONS: Partial<Record<TemplateId, Position[]>> = {
  place: ["top", "middle", "bottom"],
  question: ["top", "middle", "bottom"],
  tip: ["top", "bottom"],
  invite: ["top", "middle", "bottom"],
};

const HEADLINE = '700 1px Outfit, "Arial Black", sans-serif';
const TEXT = "400 1px Inter, Arial, sans-serif";
const STRONG = "600 1px Inter, Arial, sans-serif";
export const FONTS = [HEADLINE, TEXT, STRONG];

const LEFT = 74;
const MAX_WIDTH = WIDTH - 2 * LEFT;

type Shape = { path: Path2D; stroke: boolean };
let logoShapes: Shape[] = [];

/** Reads the outlined brand logo, so it stays sharp at any export size */
export const setLogo = (svg: string) => {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  logoShapes = [...doc.querySelectorAll("path, circle")].map(el => {
    const path = new Path2D(el.getAttribute("d") ?? undefined);
    if (el.tagName === "circle") {
      const [cx, cy, r] = ["cx", "cy", "r"].map(a => Number(el.getAttribute(a)));
      path.arc(cx, cy, r, 0, Math.PI * 2);
    }
    return { path, stroke: el.hasAttribute("stroke") };
  });
};

type Ctx = CanvasRenderingContext2D;

const setFont = (ctx: Ctx, font: string, size: number) => {
  ctx.font = font.replace("1px", `${size}px`);
};

const widthOf = (ctx: Ctx, text: string, spacing: number) =>
  ctx.measureText(text).width +
  Math.max(0, Array.from(text).length - 1) * spacing;

/** Letter by letter, because not every browser knows letter-spacing on a canvas */
const drawText = (
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  color: string,
  spacing = 0
) => {
  ctx.fillStyle = color;
  if (!spacing) {
    ctx.fillText(text, x, y);
    return;
  }
  let before = "";
  Array.from(text).forEach((char, i) => {
    const pair = ctx.measureText(before + char).width;
    ctx.fillText(char, x + pair - ctx.measureText(char).width + i * spacing, y);
    before += char;
  });
};

const wrap = (ctx: Ctx, text: string, width: number, spacing: number) =>
  text
    .trim()
    .split("\n")
    .flatMap(paragraph => {
      const lines: string[] = [];
      let line = "";
      paragraph
        .trim()
        .split(/\s+/)
        .forEach(word => {
          const next = line ? `${line} ${word}` : word;
          if (line && widthOf(ctx, next, spacing) > width) {
            lines.push(line);
            line = word;
          } else line = next;
        });
      return [...lines, line];
    });

/** Evens out the lines, so no single word is left over at the end */
const balance = (
  ctx: Ctx,
  text: string,
  width: number,
  spacing: number
): string[] => {
  let best = wrap(ctx, text, width, spacing);
  for (let w = width - 12; w > width * 0.55; w -= 12) {
    const next = wrap(ctx, text, w, spacing);
    if (next.length > best.length) break;
    if (next.some(line => widthOf(ctx, line, spacing) > width)) break;
    best = next;
  }
  return best;
};

type Block = { lines: string[]; size: number; tooLong: boolean };

/** Largest headline that keeps to two lines (or to the breaks that were typed) */
const fitHeadline = (
  ctx: Ctx,
  text: string,
  max: number,
  width = MAX_WIDTH,
  allowed = 2
): Block => {
  const limit = Math.max(allowed, text.trim().split("\n").length);
  let size = max;
  let lines: string[] = [];
  for (; size >= 76; size -= 3) {
    setFont(ctx, HEADLINE, size);
    lines = wrap(ctx, text, width, -size * 0.02);
    const fits = lines.every(l => widthOf(ctx, l, -size * 0.02) <= width);
    if (fits && lines.length <= limit) {
      lines = balance(ctx, text, width, -size * 0.02);
      return { lines, size, tooLong: lines.length > 3 };
    }
  }
  return { lines, size: size + 3, tooLong: true };
};

/** The brand guide starts social copy at 40 px, so text never gets smaller */
const fitBody = (
  ctx: Ctx,
  text: string,
  max: number,
  height: number,
  width = MAX_WIDTH - 6
): Block => {
  if (!text.trim()) return { lines: [], size: max, tooLong: false };
  let lines: string[] = [];
  for (let size = max; size >= 40; size -= 1) {
    setFont(ctx, TEXT, size);
    lines = wrap(ctx, text, width, 0);
    if ((lines.length - 1) * size * 1.34 <= height) {
      return { lines: balance(ctx, text, width, 0), size, tooLong: false };
    }
  }
  return { lines, size: 40, tooLong: true };
};

/** Returns the baseline of the last line */
const drawHeadline = (
  ctx: Ctx,
  block: Block,
  y: number,
  text: string,
  accent: string
) => {
  setFont(ctx, HEADLINE, block.size);
  const pitch = block.size * 0.96;
  block.lines.forEach((line, i) => {
    const last = block.lines.length > 1 && i === block.lines.length - 1;
    const color = last ? accent : text;
    drawText(ctx, line, LEFT - 4, y + i * pitch, color, -block.size * 0.02);
  });
  return y + (block.lines.length - 1) * pitch;
};

const drawBody = (ctx: Ctx, block: Block, y: number, color: string) => {
  setFont(ctx, TEXT, block.size);
  const pitch = block.size * 1.34;
  block.lines.forEach((line, i) =>
    drawText(ctx, line, LEFT + 3, y + i * pitch, color)
  );
  return y + Math.max(0, block.lines.length - 1) * pitch;
};

const sparkle = (ctx: Ctx, x: number, y: number, r: number, color: string) => {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, y - r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.quadraticCurveTo(x, y, x, y + r);
  ctx.quadraticCurveTo(x, y, x - r, y);
  ctx.quadraticCurveTo(x, y, x, y - r);
  ctx.fill();
};

/** Small capitals with a star, e.g. "✦ ROSSBEIGH BEACH" */
const drawLabel = (
  ctx: Ctx,
  text: string,
  y: number,
  color: string,
  width: number,
  max = 30
) => {
  const label = text.trim().toUpperCase();
  if (!label) return;
  let size = max;
  setFont(ctx, STRONG, size);
  while (size > 20 && widthOf(ctx, label, size * 0.105) > width - 46) {
    size -= 1;
    setFont(ctx, STRONG, size);
  }
  sparkle(ctx, LEFT + 15, y - size * 0.35, size * 0.56, color);
  drawText(ctx, label, LEFT + 46, y, color, size * 0.105);
};

const drawLogo = (ctx: Ctx, x: number, y: number, width: number, color: string) => {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(width / 365, width / 365);
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  ctx.lineWidth = 3.5;
  ctx.lineCap = "round";
  logoShapes.forEach(({ path, stroke }) =>
    stroke ? ctx.stroke(path) : ctx.fill(path)
  );
  ctx.restore();
};

/** The Plough from the logo, as a large drawing */
const drawPlough = (ctx: Ctx, x: number, y: number, k: number, s: Scheme) => {
  const stars = [
    [0, 0],
    [42, 18],
    [77, 48],
    [139, 60],
    [126, 98],
    [79, 86],
  ].map(([a, b]) => [x + a * k, y + b * k]);
  ctx.strokeStyle = s.art;
  ctx.lineWidth = 5;
  ctx.lineJoin = "round";
  ctx.beginPath();
  [...stars, stars[2]].forEach(([a, b], i) =>
    i ? ctx.lineTo(a, b) : ctx.moveTo(a, b)
  );
  ctx.stroke();
  stars.forEach(([a, b], i) =>
    sparkle(ctx, a, b, [44, 36, 40, 50, 38, 42][i], s.accent)
  );
};

const drawPhoto = (ctx: Ctx, photo: Photo | null, box: Box, c: Content) => {
  ctx.save();
  ctx.beginPath();
  ctx.rect(box.x, box.y, box.w, box.h);
  ctx.clip();
  ctx.fillStyle = "#24424E";
  ctx.fillRect(box.x, box.y, box.w, box.h);
  if (photo) {
    const k =
      Math.max(box.w / photo.width, box.h / photo.height) * (c.zoom / 100);
    const w = photo.width * k;
    const h = photo.height * k;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(
      photo.source,
      box.x + ((box.w - w) * c.x) / 100,
      box.y + ((box.h - h) * c.y) / 100,
      w,
      h
    );
  }
  ctx.restore();
};

export const render = (
  canvas: HTMLCanvasElement,
  template: TemplateId,
  format: Format,
  c: Content,
  photo: Photo | null,
  scale: number
): Result => {
  const W = WIDTH;
  const H = HEIGHT[format];
  const story = format === "story";
  canvas.width = Math.round(W * scale);
  canvas.height = Math.round(H * scale);
  const ctx = canvas.getContext("2d") as Ctx;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  ctx.textBaseline = "alphabetic";

  const accent = ACCENT_NAMES[accentOf(template, c)][1];
  const s = { ...SCHEMES[c.scheme], accent };
  const chosen = Boolean(c.accent) && accentOf(template, c) === c.accent;
  /** A single line is only coloured when a colour was picked on purpose */
  const firstColor = (block: Block, color: string) =>
    chosen && block.lines.length === 1 ? accent : color;
  /** Moves a block of text down inside the free space */
  const shift = (from: number, to: number, min: number, max: number) => {
    const free = Math.max(0, max - to);
    if (c.position === "bottom") return free;
    if (c.position !== "middle") return 0;
    return Math.min(free, Math.max(0, (min + max) / 2 - (from + to) / 2));
  };
  const result: Result = { warnings: [] };
  const top = story ? SAFE.top : 72;
  const bottom = story ? H - SAFE.bottom : H - 90;
  const labelY = top + 57;
  const logoRight = W - LEFT - 144;
  const check = (headline: Block | null, body?: Block) => {
    if (headline?.tooLong) {
      result.warnings.push("Shorten the headline. Two lines work best.");
    }
    if (body?.tooLong) {
      result.warnings.push("The text is too long for this layout. Please shorten it.");
    }
  };

  ctx.fillStyle = s.bg;
  ctx.fillRect(0, 0, W, H);

  if (template === "place") {
    result.photo = { x: 0, y: 0, w: W, h: H };
    drawPhoto(ctx, photo, result.photo, c);
    if (c.shade) {
      ctx.fillStyle = `rgba(7, 17, 26, ${c.shade / 100})`;
      ctx.fillRect(0, 0, W, H);
    }
    if (c.logo) drawLogo(ctx, LEFT, top + 2, 152, AURORA);
    const headline = fitHeadline(ctx, c.headline, story ? 160 : 149);
    const placeY = story ? 1538 : 1247;
    const first = story ? 687 : 442;
    const dy = shift(
      first - headline.size * 0.72,
      first + (headline.lines.length - 1) * headline.size * 0.96,
      top,
      c.label.trim() ? placeY - 110 : placeY
    );
    drawHeadline(ctx, headline, first + dy, firstColor(headline, WHITE), accent);
    drawLabel(ctx, c.label, placeY, WHITE, MAX_WIDTH, 32);
    check(headline);
  }

  if (template === "guide") {
    // Laid out from the bottom up, so a long name takes space from the photo
    const end = story ? 1556 : 1247;
    const name = fitHeadline(ctx, c.name, 139, MAX_WIDTH, 1);
    const long = name.size < 100 ? fitHeadline(ctx, c.name, 124) : name;
    const nameY = end - 153 - (long.lines.length - 1) * long.size * 0.96;
    const tag = nameY - long.size * 0.72 - 69;
    result.photo = { x: 0, y: 0, w: W, h: Math.round(tag - 110) };
    drawPhoto(ctx, photo, result.photo, c);
    drawLabel(ctx, c.label, tag, chosen ? accent : s.label, MAX_WIDTH);
    drawHeadline(ctx, long, nameY, s.text, s.text);
    const width = c.logo ? 760 : MAX_WIDTH;
    const line = (text: string, y: number, font: string, max: number, color: string) => {
      let size = max;
      setFont(ctx, font, size);
      while (size > 28 && widthOf(ctx, text, 0) > width) setFont(ctx, font, --size);
      drawText(ctx, text, LEFT + 3, y, color);
    };
    line(c.location, end - 67, STRONG, 43, s.text);
    line(c.languages, end, TEXT, 40, s.body);
    if (c.logo) drawLogo(ctx, logoRight, end - 137, 142, s.logo);
    check(long.lines.length > 2 ? { ...long, tooLong: true } : null);
  }

  if (template === "question") {
    drawLabel(ctx, c.label, labelY, s.label, c.logo ? 740 : MAX_WIDTH);
    if (c.logo) drawLogo(ctx, logoRight, top, 144, s.logo);
    const headline = fitHeadline(ctx, c.headline, 147);
    const first = story ? 640 : 460;
    const last = first + (headline.lines.length - 1) * headline.size * 0.96;
    const lineY = last + 130;
    const from = lineY + 132;
    let body = fitBody(ctx, c.body, 61, bottom - 150 - from);
    const room = c.position === "top" && body.size > 46 && !body.tooLong;
    if (!room) body = fitBody(ctx, c.body, 61, bottom - from);
    const bodyEnd = from + Math.max(0, body.lines.length - 1) * body.size * 1.34;
    const dy = shift(first - headline.size * 0.72, bodyEnd, top + 134, bottom);
    drawHeadline(ctx, headline, first + dy, firstColor(headline, s.text), s.accent);
    ctx.fillStyle = s.text;
    ctx.fillRect(LEFT + 3, lineY + dy, MAX_WIDTH - 6, 2);
    const end = drawBody(ctx, body, from + dy, s.body);
    const sparkY = story ? Math.min(end + 190, bottom - 60) : 1218;
    if (room) sparkle(ctx, LEFT + 50, sparkY, 53, s.spark);
    check(headline, body);
  }

  if (template === "tip") {
    const headline = fitHeadline(ctx, c.headline, story ? 164 : 140);
    const first = top + 278;
    const last = first + (headline.lines.length - 1) * headline.size * 0.96;
    const from = last + (story ? 121 : 106);
    const body = fitBody(ctx, c.body, 47, (story ? 1180 : 780) - from);
    const end = body.lines.length
      ? from + (body.lines.length - 1) * body.size * 1.34
      : last;
    // Text above the photo, or the same block below it
    const below = c.position === "bottom";
    const dy = below ? Math.max(0, bottom - 13 - end) : 0;
    const y = Math.round(end + (story ? 95 : 80));
    result.photo = below
      ? { x: 0, y: 0, w: W, h: Math.round(top + dy - 76) }
      : { x: 0, y, w: W, h: H - y };
    drawPhoto(ctx, photo, result.photo, c);
    drawLabel(ctx, c.label, labelY + dy, s.label, c.logo ? 740 : MAX_WIDTH);
    if (c.logo) drawLogo(ctx, logoRight, top + dy, 144, s.logo);
    drawHeadline(ctx, headline, first + dy, firstColor(headline, s.text), s.accent);
    drawBody(ctx, body, from + dy, s.body);
    check(headline, body);
  }

  if (template === "invite") {
    if (c.logo) drawLogo(ctx, LEFT, top + 5, story ? 165 : 152, s.logo);
    const headline = fitHeadline(ctx, c.headline, 151);
    const first = story ? 703 : 470;
    const last = first + (headline.lines.length - 1) * headline.size * 0.96;
    const from = last + (story ? 160 : 140);
    // Below the text: the link sticker (story) or the call to action (post)
    const max = story ? 1290 : 1010;
    const body = fitBody(ctx, c.body, 59, max - from);
    const bodyEnd = from + Math.max(0, body.lines.length - 1) * body.size * 1.34;
    const dy = shift(first - headline.size * 0.72, bodyEnd, top + 145, max);
    drawHeadline(ctx, headline, first + dy, firstColor(headline, s.text), s.accent);
    const end = drawBody(ctx, body, from + dy, s.body);
    if (story) {
      const y = Math.min(end + 80, bottom - 150);
      result.sticker = { x: LEFT, y, w: 620, h: 145 };
      sparkle(ctx, 942, 1487, 68, s.spark);
      sparkle(ctx, 833, 1547, 24, s.spark);
    } else {
      const width = 700;
      let size = 64;
      setFont(ctx, HEADLINE, size);
      while (size > 40 && widthOf(ctx, c.cta, -1) > width) {
        setFont(ctx, HEADLINE, --size);
      }
      drawText(ctx, c.cta, LEFT + 1, 1180, s.cta, -1);
      size = 40;
      setFont(ctx, STRONG, size);
      while (size > 28 && widthOf(ctx, c.url, 0) > width) {
        setFont(ctx, STRONG, --size);
      }
      drawText(ctx, c.url, LEFT + 3, 1247, s.text);
      sparkle(ctx, 942, 1172, 68, s.spark);
      sparkle(ctx, 833, 1232, 24, s.spark);
    }
    check(headline, body);
  }

  if (template === "date") {
    drawLabel(ctx, c.label, labelY, s.label, c.logo ? 740 : MAX_WIDTH);
    if (c.logo) drawLogo(ctx, logoRight, top, 144, s.logo);
    // Text sits at the bottom, the Plough fills the space above
    const body = fitBody(ctx, c.body, 47, story ? 260 : 200);
    const headline = fitHeadline(ctx, c.headline, 104);
    const date = fitHeadline(ctx, c.date, 190, MAX_WIDTH, 1);
    const end = bottom - (story ? 24 : 13);
    const bodyY = end - Math.max(0, body.lines.length - 1) * body.size * 1.34;
    const headEnd = body.lines.length ? bodyY - 100 : end;
    const headY = headEnd - (headline.lines.length - 1) * headline.size * 0.96;
    const dateY = headY - headline.size * 0.72 - 62;
    const artTop = top + 190;
    const space = dateY - date.size * 0.72 - 70 - artTop;
    const k = Math.min(5.6, space / 98);
    if (k > 2) {
      drawPlough(ctx, (W - 139 * k) / 2, artTop + (space - 98 * k) / 2, k, s);
    }
    drawHeadline(ctx, date, dateY, accent, accent);
    drawHeadline(ctx, headline, headY, s.text, s.text);
    drawBody(ctx, body, bodyY, s.body);
    check(headline, body);
  }

  return result;
};
