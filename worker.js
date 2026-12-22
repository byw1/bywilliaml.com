// The Worker Cloudflare runs: OpenNext's, plus browser caching for resized
// pictures. OpenNext sends /_next/image without a Cache-Control header and
// ignores `images.minimumCacheTTL`, so they would be fetched again every visit.
import openNext from "./.open-next/worker.js";

const worker = {
  async fetch(request, env, ctx) {
    const response = await openNext.fetch(request, env, ctx);
    if (
      response.status !== 200 ||
      response.headers.has("Cache-Control") ||
      new URL(request.url).pathname !== "/_next/image"
    ) {
      return response;
    }
    const cached = new Response(response.body, response);
    cached.headers.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=2592000");
    return cached;
  },
};

export default worker;
