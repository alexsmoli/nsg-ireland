import { withBase } from "@utils/withBase";
import data from "./data/photos.json";

type Photo = (typeof data)["hero"];

const resolve = ({ image, alt, focusX, focusY }: Photo) => ({
  src: withBase(image),
  alt,
  /** CSS object-position: the part that stays visible when the photo is cropped */
  position: `${focusX ?? 50}% ${focusY ?? 50}%`,
});

/** Edited in Pages CMS → "Photos" (src/data/photos.json) */
export const PHOTOS = {
  hero: resolve(data.hero),
  reserve: resolve(data.reserve),
};

/** Photos without a photographer need no credit line */
export const PHOTO_CREDITS = [data.hero, data.reserve]
  .map(photo => photo.credit)
  .filter(credit => credit?.author);
