import settings from "../data/settings.json";

export type InstagramPost = {
  id: string;
  permalink: string;
  caption: string;
  alt: string;
  date: Date;
  image: ArrayBuffer;
};

type FeedPost = {
  id: string;
  timestamp: string;
  permalink: string;
  caption?: string;
  prunedCaption?: string;
  altText?: string;
  sizes?: Record<string, { mediaUrl?: string } | undefined>;
};

const load = async (): Promise<InstagramPost[]> => {
  const url = settings.socials.instagramFeed?.trim();
  if (!url) return [];
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(15000) });
    if (!res.ok) throw new Error(`feed answered ${res.status}`);
    const { posts = [] } = (await res.json()) as { posts?: FeedPost[] };
    const latest = [...posts]
      .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
      .slice(0, 3);
    const loaded = await Promise.all(
      latest.map(async post => {
        const src = post.sizes?.medium?.mediaUrl;
        if (!src) return null;
        const img = await fetch(src, { signal: AbortSignal.timeout(15000) });
        if (!img.ok) return null;
        const caption = (post.prunedCaption ?? post.caption ?? "").trim();
        return {
          id: post.id,
          permalink: post.permalink,
          caption,
          alt: post.altText || caption.slice(0, 120) || "Instagram post",
          date: new Date(post.timestamp),
          image: await img.arrayBuffer(),
        };
      })
    );
    return loaded.filter((p): p is InstagramPost => p !== null);
  } catch (error) {
    // A feed outage must never stop the site from being published
    console.warn("[instagram] feed skipped:", error);
    return [];
  }
};

let cached: Promise<InstagramPost[]> | undefined;

/**
 * The last three posts from the Behold JSON feed, fetched once per build.
 * Images are copied into the site, so visitors never contact Instagram or Behold.
 */
export const getInstagramPosts = () => (cached ??= load());
