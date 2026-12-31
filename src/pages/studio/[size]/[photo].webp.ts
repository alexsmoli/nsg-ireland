import type { APIRoute } from "astro";
import sharp from "sharp";
import { getStudioPhotos } from "../../../studio/photos";

const SIZES = { full: 3600, thumb: 480 };

/** Copies of the website photos for the Instagram studio: large to export, small to pick */
export const getStaticPaths = async () =>
  (await getStudioPhotos()).flatMap(({ id, file }) =>
    Object.entries(SIZES).map(([size, edge]) => ({
      params: { size, photo: id },
      props: { file, edge },
    }))
  );

export const GET: APIRoute = async ({ props }) =>
  new Response(
    await sharp(props.file as string)
      .rotate()
      .resize({
        width: props.edge,
        height: props.edge,
        fit: "inside",
        withoutEnlargement: true,
      })
      .webp({ quality: props.edge > 1000 ? 88 : 78 })
      .toBuffer(),
    { headers: { "Content-Type": "image/webp" } }
  );
