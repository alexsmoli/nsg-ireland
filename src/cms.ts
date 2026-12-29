import contactData from "./data/contact.json";
import faqData from "./data/faq.json";
import guidesPageData from "./data/guides-page.json";
import homeData from "./data/home.json";
import mediaData from "./data/media.json";
import membershipData from "./data/membership.json";
import photosData from "./data/photos.json";
import reserveData from "./data/reserve.json";
import settingsData from "./data/settings.json";

/**
 * Pages CMS removes empty fields (and whole groups of them) when an editor saves.
 * The shapes below put them back as empty values, so a cleared field can never break
 * the build. A list is described by one sample item. New CMS fields belong here too.
 */
const fill = <T>(shape: T, data: unknown): T => {
  if (Array.isArray(shape)) {
    return (Array.isArray(data) ? data : []).map(item =>
      fill(shape[0], item)
    ) as T;
  }
  if (typeof shape === "object" && shape !== null) {
    const source = (data ?? {}) as Record<string, unknown>;
    return Object.fromEntries(
      Object.entries(shape).map(([key, value]) => [
        key,
        fill(value, source[key]),
      ])
    ) as T;
  }
  return (data ?? shape) as T;
};

const hero = { title: "", intro: "" };
const entry = { title: "", text: "" };
const row = { label: "", value: "" };
const photo = {
  image: "",
  alt: "",
  focusX: 50,
  focusY: 50,
  credit: { title: "", author: "", page: "", license: "", licenseUrl: "" },
};

export const settings = fill(
  {
    contact: { email: "", phone: "", region: "" },
    socials: { facebook: "", instagram: "", instagramFeed: "" },
    footer: { tagline: "", bottomLine: "" },
    notFound: { text: "", button: "" },
  },
  settingsData
);

export const home = fill(
  {
    hero: { title: "", subtitle: "", primaryButton: "", secondaryButton: "" },
    intro: entry,
    experiences: [entry],
    guides: { title: "", intro: "", button: "", mapTitle: "" },
    reserve: { title: "", body: "", button: "", facts: [row] },
    instagram: { title: "", button: "" },
    cta: { title: "", text: "", primaryButton: "", secondaryButton: "" },
  },
  homeData
);

export const faq = fill(
  { title: "", items: [{ question: "", answer: "" }] },
  faqData
);

export const photos = fill({ hero: photo, reserve: photo }, photosData);

export const guidesPage = fill(
  {
    seoDescription: "",
    hero,
    map: { title: "", hint: "" },
    filterLabel: "",
    filterAll: "",
  },
  guidesPageData
);

export const reserve = fill(
  {
    seoDescription: "",
    hero,
    places: [
      {
        title: "",
        intro: "",
        website: "",
        body: "",
        atAGlance: { title: "", items: [row] },
        highlights: { title: "", items: [entry] },
      },
    ],
    tips: { title: "", items: [entry] },
    primaryButton: "",
    secondaryButton: "",
  },
  reserveData
);

export const media = fill(
  {
    seoDescription: "",
    hero,
    items: [{ title: "", description: "", file: "", preview: "" }],
    button: "",
    emptyText: "",
    emptyButton: "",
  },
  mediaData
);

export const membership = fill(
  {
    seoDescription: "",
    hero,
    benefitsTitle: "",
    benefits: [""],
    box: { badge: "", title: "", text: "", button: "" },
  },
  membershipData
);

export const contact = fill(
  {
    seoDescription: "",
    hero,
    bookingTile: row,
    form: { title: "", subjects: [""], button: "", note: "" },
  },
  contactData
);
