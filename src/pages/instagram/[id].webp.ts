import type { APIRoute } from "astro";
import { getInstagramPosts, type InstagramPost } from "@utils/instagram";

export async function getStaticPaths() {
  return (await getInstagramPosts()).map(post => ({
    params: { id: post.id },
    props: { post },
  }));
}

export const GET: APIRoute = ({ props }) =>
  new Response((props.post as InstagramPost).image, {
    headers: { "Content-Type": "image/webp" },
  });
