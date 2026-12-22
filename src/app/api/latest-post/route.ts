import { SUBSTACK, newestPost } from '@/lib/substack-feed'

export const dynamic = 'force-dynamic'

/** Cloudflare's own cache. Next's data cache is read-only on this host, and `next dev` has neither. */
const edge = () => (globalThis as { caches?: { default?: Cache } }).caches?.default

/** The newest Substack post as `{ title, url }`, or null when Substack can't be read. */
export async function GET(request: Request) {
  const cache = edge()
  const key = new URL('/api/latest-post', request.url).href
  const hit = await cache?.match(key).catch(() => undefined)
  // Copied, because Next adds headers and a cached response won't take them.
  if (hit) return new Response(hit.body, { headers: new Headers(hit.headers) })

  let post: ReturnType<typeof newestPost> = null
  try {
    const feed = await fetch(`${SUBSTACK}/feed`, { cache: 'no-store', signal: AbortSignal.timeout(4000) })
    if (feed.ok) post = newestPost(await feed.text())
    else console.error('latest-post: Substack answered', feed.status)
  } catch (error) {
    console.error('latest-post: Substack is unreachable', error)
  }

  // A new post shows up within about 20 minutes; a failure is retried after one.
  const response = Response.json(post, {
    headers: { 'Cache-Control': post ? 'public, max-age=300, s-maxage=900' : 'public, max-age=60' },
  })
  await cache?.put(key, response.clone()).catch(() => {})
  return response
}
