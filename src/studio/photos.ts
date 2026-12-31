import { existsSync } from "node:fs";
import { join } from "node:path";
import { getCollection } from "astro:content";
import sharp from "sharp";
import { photos } from "../cms";
import { withBase } from "@utils/withBase";

/** Every photo the website already uses, ready for the Instagram studio */
export const getStudioPhotos = async () => {
  const guides = (await getCollection("guides")).sort(
    (a, b) => a.data.order - b.data.order
  );
  const list = [
    ...(["hero", "reserve"] as const).map(id => ({
      id,
      label: photos[id].credit.title || photos[id].alt.trim(),
      image: photos[id].image,
      credit: photos[id].credit.author,
      focus: { x: photos[id].focusX, y: photos[id].focusY } as
        | { x: number; y: number }
        | undefined,
    })),
    ...guides.map(({ slug, data }) => ({
      id: `guide-${slug}`,
      label: data.name,
      image: data.photo ?? "",
      credit: "",
      focus: undefined,
    })),
  ];
  return list
    .map(photo => ({ ...photo, file: join(process.cwd(), "public", photo.image) }))
    .filter(photo => photo.image && existsSync(photo.file));
};

/** Portraits come without a focus point, so look for the most striking part (the face) */
const findFocus = async (file: string) => {
  const upright = await sharp(file)
    .rotate()
    .resize({ width: 540 })
    .toBuffer({ resolveWithObject: true });
  const spare = upright.info.height - 400;
  if (spare <= 0) return { x: 50, y: 50 };
  const { info } = await sharp(upright.data)
    .resize(540, 400, { fit: "cover", position: sharp.strategy.attention })
    .toBuffer({ resolveWithObject: true });
  return {
    x: 50,
    y: Math.round((-(info.cropOffsetTop ?? -spare / 2) / spare) * 100),
  };
};

export const getStudioPhotoData = async () =>
  Promise.all(
    (await getStudioPhotos()).map(async ({ id, label, credit, focus, file }) => ({
      id,
      label,
      credit,
      focus: focus ?? (await findFocus(file)),
      full: withBase(`/studio/full/${id}.webp`),
      thumb: withBase(`/studio/thumb/${id}.webp`),
    }))
  );
