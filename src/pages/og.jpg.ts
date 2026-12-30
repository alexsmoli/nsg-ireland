import { existsSync } from "node:fs";
import { join } from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";
import { photos } from "../cms";
import logo from "../assets/logo-outlined.svg?raw";

const WIDTH = 1200;
const HEIGHT = 630;
const LOGO_HEIGHT = 380;

/** The hero photo, cropped around its focus point like on the website. */
const background = async () => {
  const { image, focusX, focusY } = photos.hero;
  const file = join(process.cwd(), "public", image);
  if (!image || !existsSync(file)) {
    return sharp({
      create: {
        width: WIDTH,
        height: HEIGHT,
        channels: 3,
        background: "#07111a",
      },
    })
      .png()
      .toBuffer();
  }
  const { data, info } = await sharp(file)
    .rotate()
    .resize({ width: WIDTH, height: HEIGHT, fit: "outside" })
    .toBuffer({ resolveWithObject: true });
  const offset = (free: number, focus: number) =>
    Math.round((free * Math.min(100, Math.max(0, focus))) / 100);
  return sharp(data)
    .extract({
      left: offset(info.width - WIDTH, focusX),
      top: offset(info.height - HEIGHT, focusY),
      width: WIDTH,
      height: HEIGHT,
    })
    .toBuffer();
};

// Darkens the middle, so the logo stays readable on a bright photo too
const shade = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${HEIGHT}">
  <radialGradient id="g"><stop offset="0" stop-color="#04080d" stop-opacity=".62"/><stop offset="1" stop-color="#04080d" stop-opacity=".12"/></radialGradient>
  <rect width="100%" height="100%" fill="url(#g)"/>
</svg>`;

/** Preview image for WhatsApp, Facebook, LinkedIn etc. The logo sits in the middle, so square crops keep it. */
export const GET: APIRoute = async () => {
  const mark = await sharp(Buffer.from(logo), { density: 200 })
    .resize({ height: LOGO_HEIGHT })
    .png()
    .toBuffer();
  const image = await sharp(await background())
    .composite([{ input: Buffer.from(shade) }, { input: mark }])
    .jpeg({ quality: 85 })
    .toBuffer();
  return new Response(image, { headers: { "Content-Type": "image/jpeg" } });
};
