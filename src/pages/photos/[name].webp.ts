import { existsSync } from "node:fs";
import { join } from "node:path";
import type { APIRoute } from "astro";
import sharp from "sharp";
import { photos } from "../../cms";

/** Shrinks the photos uploaded in Pages CMS, whatever their size or format. */
export const getStaticPaths = () =>
  Object.entries(photos)
    .map(([name, { image }]) => ({
      params: { name },
      props: { file: join(process.cwd(), "public", image) },
      image,
    }))
    .filter(({ image, props }) => image && existsSync(props.file));

export const GET: APIRoute = async ({ props }) =>
  new Response(
    await sharp(props.file as string)
      .rotate()
      .resize({ width: 1920, withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer(),
    { headers: { "Content-Type": "image/webp" } }
  );
