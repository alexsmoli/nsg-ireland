import { withBase } from "@utils/withBase";
import { photos } from "./cms";

const resolve = (name: keyof typeof photos) => ({
  // Resized copy of the uploaded photo, see src/pages/photos/[name].webp.ts
  src: withBase(`/photos/${name}.webp`),
  alt: photos[name].alt.trim(),
  /** CSS object-position: the part that stays visible when the photo is cropped */
  position: `${photos[name].focusX}% ${photos[name].focusY}%`,
});

/** Edited in Pages CMS → "Photos" (src/data/photos.json) */
export const PHOTOS = {
  hero: resolve("hero"),
  reserve: resolve("reserve"),
};

/** Photos without a photographer need no credit line */
export const PHOTO_CREDITS = [photos.hero, photos.reserve]
  .map(photo => photo.credit)
  .filter(credit => credit.author);
