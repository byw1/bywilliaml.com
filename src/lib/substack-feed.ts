export const SUBSTACK = 'https://bywilliaml.substack.com'

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' }

function decode(text: string) {
  return text.replace(/&(?:#x([0-9a-f]{1,6})|#(\d{1,7})|([a-z]+));/gi, (all, hex, dec, name) => {
    if (name) return ENTITIES[name.toLowerCase()] ?? all
    const code = hex ? parseInt(hex, 16) : Number(dec)
    return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : all
  })
}

/** The text inside an item's first <name> element, CDATA or not. */
function field(item: string, name: string) {
  const raw = item.match(new RegExp(`<${name}>([\\s\\S]*?)</${name}>`))?.[1].trim()
  if (!raw) return ''
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  // Substack puts entities inside its CDATA too.
  return decode(cdata ? cdata[1] : raw).trim()
}

/** The newest post in Substack's RSS, or null if the feed isn't what we expect. */
export function newestPost(rss: string) {
  const item = rss.match(/<item>([\s\S]*?)<\/item>/)?.[1]
  if (!item) return null
  const title = field(item, 'title')
  const url = field(item, 'link')
  // The link goes straight onto the homepage, so only ever accept his own posts.
  if (!title || !url.startsWith(`${SUBSTACK}/p/`)) return null
  return { title: title.slice(0, 200), url }
}
