import { createHash } from "node:crypto";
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

/**
 * Preview image for shared links (src/pages/og.jpg.ts). The version changes with the
 * hero photo, because WhatsApp, Facebook etc. remember images by their address.
 */
export const OG_IMAGE = `og.jpg?v=${createHash("sha1").update(JSON.stringify(photos.hero)).digest("hex").slice(0, 8)}`;
