// The Worker Cloudflare runs: OpenNext's, plus an https redirect and browser
// caching for resized pictures. OpenNext sends /_next/image without a Cache-Control header and
// ignores `images.minimumCacheTTL`, so they would be fetched again every visit.
import openNext from "./.open-next/worker.js";

const worker = {
  async fetch(request, env, ctx) {
    // Only the real domain: `npm run preview` is plain http on localhost.
    const url = new URL(request.url);
    if (url.protocol === "http:" && url.hostname === "bywilliaml.com") {
      url.protocol = "https:";
      return Response.redirect(url.href, 301);
    }

    const response = await openNext.fetch(request, env, ctx);
    if (
      response.status !== 200 ||
      response.headers.has("Cache-Control") ||
      url.pathname !== "/_next/image"
    ) {
      return response;
    }
    const cached = new Response(response.body, response);
    cached.headers.set("Cache-Control", "public, max-age=604800, stale-while-revalidate=2592000");
    return cached;
  },
};

export default worker;
